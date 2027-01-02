/**
 * Guards Wage Slip — Redis discovery + persistence.
 * Production sheets may already exist under an unknown key; we discover then remember.
 */

import { redisCommand } from '../pulse/store.js'

export const WAGE_REMEMBER_KEY = 'guards:wage:__key'
export const WAGE_META_KEY = 'guards:wage:meta'
export const WAGE_FAILS_KEY = 'guards:wage:fails'
export const WAGE_PINS_KEY = 'guards:wage:pins'
export const WAGE_LINKS_KEY = 'guards:wage:links'
export const WAGE_DEFAULT_SHEETS_KEY = 'guards:wage:sheets'
export const WAGE_UPLOAD_PART_PREFIX = 'guards:wage:parts:'

const SHEET_KEY_CANDIDATES = [
  'guards:wage:sheets',
  'guards:wage-sheets',
  'guards:wageslips',
  'guards:wage/sheets',
  'wage:sheets',
  'guards:wage',
]

export type WageRow = {
  empId: string
  name: string
  desg: string
  net: number
  phone: string
  email: string
  appId: string
  appName: string
  by: string
  bankAccount: string
  bankEnds: string
  sentAt: string
  openedAt: string
  downloads: number
  downloadAt: string
  ackAt: string
  ackVia: string
  via: string
  error: string
  waUrl: string
}

export type WageSheet = {
  id: string
  clientId: string
  branchId: string
  clientName: string
  unitName: string
  month: string
  monthLabel: string
  count: number
  net: number
  sent: number
  opened: number
  uploadedBy: string
  uploadedAt: string
  rows: WageRow[]
  /** Covering letter / client wages statement fields */
  letterEmail?: string
  letterAddressee?: string[]
  letterSentAt?: string
  letterSentTo?: string
  letterBy?: string
  letterAuto?: boolean
  letterError?: string
  letterRef?: string
  letterRelease?: string
}

export type WageMeta = {
  uploadKey: string
  uploadUrl: string
  qrSentAt: string
  qrSentTo: string
}

export type WageFail = {
  at: string
  how: 'pin' | 'emp' | 'verify' | 'other'
  mobile?: string
  empId?: string
  name?: string
  site?: string
  reason: string
  tries?: string[]
}

export type WagePin = {
  mobile: string
  pin: string
  expiresAt: number
  createdAt: string
  /** Wrong verify attempts for this PIN (lock after 5). */
  attempts?: number
}

export type WageLink = {
  phone: string
  email: string
  appId: string
  appName?: string
}

function storageOk() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim())
}

async function getRaw(key: string): Promise<unknown> {
  if (!storageOk()) return null
  const res = await redisCommand(['GET', key])
  const raw = res?.result
  if (raw == null) return null
  if (typeof raw !== 'string') return raw
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

async function setRaw(key: string, value: unknown, exSeconds?: number): Promise<boolean> {
  if (!storageOk()) return false
  const payload = typeof value === 'string' ? value : JSON.stringify(value)
  const cmd = exSeconds && exSeconds > 0 ? ['SET', key, payload, 'EX', exSeconds] : ['SET', key, payload]
  const res = await redisCommand(cmd)
  return res?.result === 'OK'
}

function looksLikeRow(x: unknown): boolean {
  if (!x || typeof x !== 'object') return false
  const o = x as Record<string, unknown>
  return Boolean(o.empId || o.name || o.EmpId || o.EMP_ID || o.net != null || o.Net != null)
}

function looksLikeSheet(x: unknown): boolean {
  if (!x || typeof x !== 'object') return false
  const o = x as Record<string, unknown>
  const hasMonth = Boolean(o.month || o.Month || o.monthLabel)
  const hasUnit = Boolean(o.unitName || o.unit || o.site || o.clientName)
  const rows = o.rows ?? o.employees ?? o.data
  const hasRows = Array.isArray(rows) && (rows.length === 0 || looksLikeRow(rows[0]))
  return (hasMonth && (hasUnit || hasRows)) || hasRows
}

function extractSheets(value: unknown): unknown[] | null {
  if (Array.isArray(value)) {
    if (!value.length) return value
    if (looksLikeSheet(value[0])) return value
    return null
  }
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>
    for (const k of ['sheets', 'list', 'items', 'data', 'wageSheets']) {
      if (Array.isArray(o[k]) && extractSheets(o[k])) return o[k] as unknown[]
    }
  }
  return null
}

export function monthLabel(m: string): string {
  const names = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]
  const p = String(m || '').split('-')
  const n = Number(p[1])
  return n >= 1 && n <= 12 ? `${names[n - 1]} ${p[0]}` : String(m || '')
}

/** Previous calendar month YYYY-MM in Asia/Kolkata. */
export function selfMonth(): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  })
  const parts = fmt.formatToParts(new Date())
  const y = Number(parts.find((p) => p.type === 'year')?.value || 0)
  const m = Number(parts.find((p) => p.type === 'month')?.value || 0)
  let py = y
  let pm = m - 1
  if (pm < 1) {
    pm = 12
    py -= 1
  }
  return `${py}-${String(pm).padStart(2, '0')}`
}

function bankEndsOf(account: string): string {
  const d = String(account || '').replace(/\D/g, '')
  return d.slice(-4)
}

export function normalizeWageRow(raw: Partial<WageRow> & Record<string, unknown>): WageRow {
  const bankAccount = String(raw.bankAccount ?? raw.bank ?? raw.account ?? '').trim()
  const bankEnds = String(raw.bankEnds || '').replace(/\D/g, '').slice(-4) || bankEndsOf(bankAccount)
  return {
    empId: String(raw.empId ?? raw.empID ?? raw.id ?? '').trim(),
    name: String(raw.name ?? '').trim(),
    desg: String(raw.desg ?? raw.designation ?? raw.post ?? '').trim(),
    net: Math.round((Number(raw.net) || 0) * 100) / 100,
    phone: String(raw.phone ?? raw.mobile ?? '').replace(/\D/g, '').slice(-10),
    email: String(raw.email ?? '').trim().toLowerCase(),
    appId: String(raw.appId ?? '').trim(),
    appName: String(raw.appName ?? '').trim(),
    by: String(raw.by ?? '').trim(),
    bankAccount,
    bankEnds,
    sentAt: String(raw.sentAt ?? ''),
    openedAt: String(raw.openedAt ?? ''),
    downloads: Math.max(0, Math.floor(Number(raw.downloads) || 0)),
    downloadAt: String(raw.downloadAt ?? ''),
    ackAt: String(raw.ackAt ?? ''),
    ackVia: String(raw.ackVia ?? ''),
    via: String(raw.via ?? ''),
    error: String(raw.error ?? ''),
    waUrl: String(raw.waUrl ?? ''),
  }
}

export function normalizeWageSheet(raw: Partial<WageSheet> & Record<string, unknown>): WageSheet {
  const rowsRaw = Array.isArray(raw.rows)
    ? raw.rows
    : Array.isArray(raw.employees)
      ? (raw.employees as unknown[])
      : []
  const rows = rowsRaw.map((r) => normalizeWageRow((r || {}) as Partial<WageRow> & Record<string, unknown>))
  const month = String(raw.month || '').slice(0, 7)
  const net = rows.reduce((s, r) => s + (Number(r.net) || 0), 0)
  const sent = rows.filter((r) => r.sentAt).length
  const opened = rows.filter((r) => r.openedAt || r.downloads).length
  return {
    id: String(raw.id || `ws_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`),
    clientId: String(raw.clientId || ''),
    branchId: String(raw.branchId || ''),
    clientName: String(raw.clientName || ''),
    unitName: String(raw.unitName || raw.unit || raw.site || ''),
    month,
    monthLabel: String(raw.monthLabel || monthLabel(month)),
    count: rows.length || Number(raw.count) || 0,
    net: Number(raw.net) || net,
    sent: Number(raw.sent) || sent,
    opened: Number(raw.opened) || opened,
    uploadedBy: String(raw.uploadedBy || ''),
    uploadedAt: String(raw.uploadedAt || new Date().toISOString()),
    rows,
    letterEmail: raw.letterEmail ? String(raw.letterEmail) : undefined,
    letterAddressee: Array.isArray(raw.letterAddressee)
      ? raw.letterAddressee.map(String)
      : undefined,
    letterSentAt: raw.letterSentAt ? String(raw.letterSentAt) : undefined,
    letterSentTo: raw.letterSentTo ? String(raw.letterSentTo) : undefined,
    letterBy: raw.letterBy ? String(raw.letterBy) : undefined,
    letterAuto: Boolean(raw.letterAuto),
    letterError: raw.letterError ? String(raw.letterError) : undefined,
    letterRef: raw.letterRef ? String(raw.letterRef) : undefined,
    letterRelease: raw.letterRelease ? String(raw.letterRelease) : undefined,
  }
}

function recomputeSheetStats(sheet: WageSheet): WageSheet {
  const net = sheet.rows.reduce((s, r) => s + (Number(r.net) || 0), 0)
  return {
    ...sheet,
    count: sheet.rows.length,
    net,
    sent: sheet.rows.filter((r) => r.sentAt).length,
    opened: sheet.rows.filter((r) => r.openedAt || r.downloads).length,
    monthLabel: sheet.monthLabel || monthLabel(sheet.month),
  }
}

/**
 * Resolve the Redis key that holds wage sheets.
 * Never runs KEYS on the public path — only remembered key, env override, and fixed candidates.
 * One-shot KEYS scan is opt-in via GUARDS_WAGE_ALLOW_KEY_SCAN=1 (admin/ops only).
 */
export async function discoverSheetsKey(opts?: { allowScan?: boolean }): Promise<string> {
  if (!storageOk()) return WAGE_DEFAULT_SHEETS_KEY

  const envKey = process.env.GUARDS_WAGE_SHEETS_KEY?.trim()
  if (envKey) {
    await setRaw(WAGE_REMEMBER_KEY, envKey)
    return envKey
  }

  const remembered = await getRaw(WAGE_REMEMBER_KEY)
  if (typeof remembered === 'string' && remembered.trim()) {
    const data = await getRaw(remembered.trim())
    if (extractSheets(data)) return remembered.trim()
  }

  for (const key of SHEET_KEY_CANDIDATES) {
    const data = await getRaw(key)
    if (extractSheets(data)) {
      await setRaw(WAGE_REMEMBER_KEY, key)
      return key
    }
  }

  if (opts?.allowScan && process.env.GUARDS_WAGE_ALLOW_KEY_SCAN?.trim() === '1') {
    const patterns = ['guards:*wage*', 'wage*']
    for (const pattern of patterns) {
      const res = await redisCommand(['KEYS', pattern])
      const keys = Array.isArray(res?.result) ? (res!.result as string[]) : []
      for (const key of keys) {
        if (!key || key === WAGE_REMEMBER_KEY || key === WAGE_META_KEY) continue
        if (key === WAGE_FAILS_KEY || key === WAGE_PINS_KEY || key === WAGE_LINKS_KEY) continue
        if (key.startsWith(WAGE_UPLOAD_PART_PREFIX)) continue
        const data = await getRaw(key)
        if (extractSheets(data)) {
          await setRaw(WAGE_REMEMBER_KEY, key)
          return key
        }
      }
    }
  }

  await setRaw(WAGE_REMEMBER_KEY, WAGE_DEFAULT_SHEETS_KEY)
  return WAGE_DEFAULT_SHEETS_KEY
}

export async function getSheets(): Promise<WageSheet[]> {
  const key = await discoverSheetsKey()
  const data = await getRaw(key)
  const list = extractSheets(data) || []
  return list.map((s) => normalizeWageSheet((s || {}) as Partial<WageSheet> & Record<string, unknown>))
}

export async function saveSheets(list: WageSheet[]): Promise<boolean> {
  const key = await discoverSheetsKey()
  const normalized = list.slice(0, 5000).map((s) => recomputeSheetStats(normalizeWageSheet(s)))
  const ok = await setRaw(key, normalized)
  if (ok) await setRaw(WAGE_REMEMBER_KEY, key)
  return ok
}

export async function getMeta(): Promise<WageMeta> {
  const raw = (await getRaw(WAGE_META_KEY)) as Partial<WageMeta> | null
  return {
    uploadKey: String(raw?.uploadKey || ''),
    uploadUrl: String(raw?.uploadUrl || ''),
    qrSentAt: String(raw?.qrSentAt || ''),
    qrSentTo: String(raw?.qrSentTo || ''),
  }
}

export async function saveMeta(meta: WageMeta): Promise<boolean> {
  return setRaw(WAGE_META_KEY, {
    uploadKey: String(meta.uploadKey || ''),
    uploadUrl: String(meta.uploadUrl || ''),
    qrSentAt: String(meta.qrSentAt || ''),
    qrSentTo: String(meta.qrSentTo || ''),
  })
}

export async function getFails(): Promise<WageFail[]> {
  const raw = await getRaw(WAGE_FAILS_KEY)
  return Array.isArray(raw) ? (raw as WageFail[]).slice(-5000) : []
}

export async function saveFails(list: WageFail[]): Promise<boolean> {
  return setRaw(WAGE_FAILS_KEY, list.slice(-5000))
}

export async function appendFail(fail: WageFail): Promise<void> {
  const list = await getFails()
  list.push(fail)
  if (list.length > 5000) list.splice(0, list.length - 5000)
  await saveFails(list)
}

/**
 * Atomic attempt counter (Redis INCR + EXPIRE). Survives IST/UTC day boundaries
 * and concurrent POSTs — used for Emp+bank, PIN probes, and public clients list.
 */
export async function bumpAttempt(
  kind: string,
  id: string,
  max: number,
  windowSec = 86_400,
): Promise<{ count: number; limited: boolean }> {
  const key = `guards:wage:attempt:${kind}:${String(id || '').toLowerCase()}`
  if (!storageOk() || !id) {
    const g = globalThis as unknown as { __wageAttempts?: Map<string, { n: number; exp: number }> }
    if (!g.__wageAttempts) g.__wageAttempts = new Map()
    const now = Date.now()
    const cur = g.__wageAttempts.get(key)
    if (!cur || cur.exp < now) {
      g.__wageAttempts.set(key, { n: 1, exp: now + windowSec * 1000 })
      return { count: 1, limited: 1 > max }
    }
    cur.n += 1
    return { count: cur.n, limited: cur.n > max }
  }
  const incr = await redisCommand(['INCR', key])
  const count = Number(incr?.result || 0)
  if (count === 1) await redisCommand(['EXPIRE', key, windowSec])
  return { count, limited: count > max }
}

/** At most one payroll fail-mail per key per window (seconds). */
export async function claimFailMailSlot(key: string, windowSec = 1800): Promise<boolean> {
  if (!storageOk() || !key) return false
  const res = await redisCommand(['SET', `guards:wage:failmail:${key}`, '1', 'NX', 'EX', windowSec])
  return res?.result === 'OK'
}

/** Cached public client list for my-wage-slip (avoids full sheet parse every hit). */
export async function getCachedClientList(
  month: string,
): Promise<{ n: string; b: string }[] | null> {
  const raw = await getRaw(`guards:wage:clientlist:${month}`)
  return Array.isArray(raw) ? (raw as { n: string; b: string }[]) : null
}

export async function setCachedClientList(month: string, list: { n: string; b: string }[]): Promise<void> {
  await setRaw(`guards:wage:clientlist:${month}`, list, 300)
}

export async function getPins(): Promise<Record<string, WagePin>> {
  const raw = await getRaw(WAGE_PINS_KEY)
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, WagePin>) : {}
}

export async function savePins(pins: Record<string, WagePin>): Promise<boolean> {
  return setRaw(WAGE_PINS_KEY, pins)
}

export async function getLinks(): Promise<Record<string, WageLink>> {
  const raw = await getRaw(WAGE_LINKS_KEY)
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, WageLink>) : {}
}

export async function saveLinks(links: Record<string, WageLink>): Promise<boolean> {
  return setRaw(WAGE_LINKS_KEY, links)
}

export async function saveUploadPart(uploadId: string, part: number, data: string): Promise<boolean> {
  const key = `${WAGE_UPLOAD_PART_PREFIX}${uploadId}:${part}`
  return setRaw(key, data, 60 * 60)
}

export async function loadUploadParts(uploadId: string, parts: number): Promise<string | null> {
  const chunks: string[] = []
  for (let i = 0; i < parts; i++) {
    const key = `${WAGE_UPLOAD_PART_PREFIX}${uploadId}:${i}`
    const raw = await getRaw(key)
    if (typeof raw !== 'string' || !raw) return null
    chunks.push(raw)
  }
  return chunks.join('')
}

export function phone10(raw: string): string {
  return String(raw || '').replace(/\D/g, '').slice(-10)
}

export function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function wageSlipHtml(opts: {
  name: string
  empId: string
  month: string
  monthLabel?: string
  site: string
  net: number
  desg?: string
  clientName?: string
}): string {
  const label = opts.monthLabel || monthLabel(opts.month)
  const net = Number(opts.net || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wage Slip — ${escapeHtml(opts.name)}</title>
<style>
body{margin:0;background:#0b1220;color:#e2e8f0;font-family:Georgia,"Times New Roman",serif;padding:24px}
.card{max-width:420px;margin:0 auto;background:linear-gradient(160deg,#111827,#0f172a 55%,#1e293b);border:1px solid #334155;border-radius:16px;padding:28px 24px;box-shadow:0 18px 40px rgba(0,0,0,.45)}
.brand{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#93c5fd;margin:0 0 6px}
h1{font-size:26px;margin:0 0 4px;color:#f8fafc}
.sub{color:#94a3b8;font-size:14px;margin:0 0 22px}
.row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #1e293b;font-size:15px}
.row b{color:#fde68a;font-weight:700}
.net{margin-top:18px;padding:14px 16px;border-radius:12px;background:rgba(34,197,94,.12);border:1px solid rgba(34,197,94,.35);text-align:center}
.net span{display:block;font-size:12px;color:#86efac;letter-spacing:.06em;text-transform:uppercase}
.net b{font-size:28px;color:#bbf7d0}
@media print{body{background:#fff;color:#0f172a}.card{box-shadow:none;border-color:#cbd5e1;background:#fff}.brand{color:#1e3a8a}h1{color:#0f172a}.row b{color:#92400e}.net{background:#ecfdf5;border-color:#86efac}.net b{color:#14532d}}
</style></head><body>
<div class="card">
<p class="brand">Agile Security Force</p>
<h1>Wage Slip</h1>
<p class="sub">${escapeHtml(label)}</p>
<div class="row"><span>Name</span><b>${escapeHtml(opts.name)}</b></div>
<div class="row"><span>Emp Id</span><b>${escapeHtml(opts.empId)}</b></div>
${opts.desg ? `<div class="row"><span>Designation</span><b>${escapeHtml(opts.desg)}</b></div>` : ''}
${opts.clientName ? `<div class="row"><span>Client</span><b>${escapeHtml(opts.clientName)}</b></div>` : ''}
<div class="row"><span>Site</span><b>${escapeHtml(opts.site)}</b></div>
<div class="net"><span>Net pay</span><b>₹ ${net}</b></div>
</div>
<script>setTimeout(function(){try{window.print()}catch(e){}},400)</script>
</body></html>`
}

export const SELF_URL = 'https://www.agilegroup-digital.co.in/my-wage-slip'
export const UPLOAD_URL_BASE = 'https://www.agilegroup-digital.co.in/payroll/wage'
export const PAYROLL_MAIL = 'payroll@agilegroup.co.in'
