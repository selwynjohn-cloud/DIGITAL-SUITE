/**
 * Guards Wage Slip — admin / HOD handlers (wsCall ops).
 */

import * as XLSX from 'xlsx'
import { Resend } from 'resend'
import { getBranches, getClients } from '../mis/store.js'
import { pinMailFrom, sendSuiteEmail } from '../suite-mail.js'
import { waSendText, whatsappChatId, whatsappConfigured } from '../pulse/whatsapp.js'
import { cellStr, normHeader, sheetRows } from '../mis/work360-excel.js'
import { branchDisplayName } from './store.js'
import {
  PAYROLL_MAIL,
  SELF_URL,
  UPLOAD_URL_BASE,
  getFails,
  getLinks,
  getMeta,
  getSheets,
  loadUploadParts,
  monthLabel,
  normalizeWageRow,
  normalizeWageSheet,
  phone10,
  saveFails,
  saveLinks,
  saveMeta,
  saveSheets,
  saveUploadPart,
  selfMonth,
  wageSlipHtml,
  type WageLink,
  type WageMeta,
  type WageRow,
  type WageSheet,
} from './wage-store.js'

export type WageUser = {
  isManagement: boolean
  branchId?: string | null
  email?: string
  name?: string
}

export type WageBody = Record<string, unknown>

const PAYROLL_WA = ['9121632381', '8978882333']
const FMD_MAIL = 'fmd@agilegroup.co.in'
const FMD_WA = ['8008310909']
const DIRECTOR_MAIL = 'director@agilegroup.co.in'

function ok<T extends Record<string, unknown>>(extra: T) {
  return { ok: true, ...extra }
}
function fail(error: string) {
  return { ok: false, error }
}

function randomToken() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 8)}`
}

function scopeBranch(user: WageUser, body: WageBody): string {
  if (user.isManagement) return String(body.branchId || '').trim()
  return String(user.branchId || body.branchId || '').trim()
}

function requireManagement(user: WageUser) {
  if (!user.isManagement) return fail('Management only.')
  return null
}

function assertSheetAccess(
  user: WageUser,
  sheet: { branchId?: string } | null | undefined,
  body: WageBody,
): ReturnType<typeof fail> | null {
  if (!sheet) return fail('Not found.')
  if (user.isManagement) return null
  const branchId = scopeBranch(user, body)
  if (!branchId) return fail('Branch not set. Sign in again.')
  // Fail closed: sheets with no branchId are management-only.
  if (!sheet.branchId || sheet.branchId !== branchId) {
    return fail('This Wage Slip is for another branch.')
  }
  return null
}

/** HOD may only see sheets that belong to their branch (empty branchId excluded). */
function sheetInHodScope(sheet: { branchId?: string }, branchId: string) {
  return Boolean(branchId && sheet.branchId && sheet.branchId === branchId)
}

function sheetSummary(s: WageSheet) {
  return {
    id: s.id,
    clientId: s.clientId,
    branchId: s.branchId,
    clientName: s.clientName,
    unitName: s.unitName,
    month: s.month,
    monthLabel: s.monthLabel || monthLabel(s.month),
    count: s.count,
    net: s.net,
    sent: s.sent,
    opened: s.opened,
    uploadedBy: s.uploadedBy,
    uploadedAt: s.uploadedAt,
  }
}

function uploadUrlFromKey(key: string) {
  return `${UPLOAD_URL_BASE}?k=${encodeURIComponent(key)}`
}

async function metaWithUrls(meta?: WageMeta, user?: WageUser) {
  const m = meta || (await getMeta())
  const uploadUrl = m.uploadKey ? m.uploadUrl || uploadUrlFromKey(m.uploadKey) : ''
  const canQr = Boolean(user?.isManagement)
  return {
    uploadUrl: canQr ? uploadUrl : '',
    // Never return the raw upload key to non-management callers.
    uploadKey: canQr ? m.uploadKey : '',
    qrSentAt: m.qrSentAt,
    qrSentTo: m.qrSentTo,
    selfUrl: SELF_URL,
    canQr,
  }
}

function pickCol(headers: string[], ...needles: RegExp[]): number {
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i]
    if (needles.some((re) => re.test(h))) return i
  }
  return -1
}

function parseMonthGuess(fileName: string, fallback: string, cells: string[]): string {
  if (/^\d{4}-\d{2}$/.test(fallback)) return fallback
  const blob = `${fileName} ${cells.join(' ')}`
  const iso = blob.match(/(20\d{2})[-_/ ](0?[1-9]|1[0-2])/)
  if (iso) return `${iso[1]}-${String(iso[2]).padStart(2, '0')}`
  const mon = blob.match(
    /(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[a-z]*[\s\-_/]*(20\d{2})/i,
  )
  if (mon) {
    const map: Record<string, string> = {
      jan: '01',
      feb: '02',
      mar: '03',
      apr: '04',
      may: '05',
      jun: '06',
      jul: '07',
      aug: '08',
      sep: '09',
      oct: '10',
      nov: '11',
      dec: '12',
    }
    const m = map[mon[1].slice(0, 3).toLowerCase()]
    if (m) return `${mon[2]}-${m}`
  }
  return selfMonth()
}

function unitFromFileName(name: string): string {
  return String(name || '')
    .replace(/\.(xlsx|xls|csv)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .slice(0, 120)
}

function decodeB64(b64: string): ArrayBuffer {
  const raw = String(b64 || '').replace(/^data:[^,]*,/, '').replace(/\s/g, '')
  const bin = Buffer.from(raw, 'base64')
  return bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)
}

async function parseWageUpload(opts: {
  b64?: string
  uploadId?: string
  parts?: number
  fileName: string
  monthHint: string
  clientId: string
  clientName: string
  branchId: string
  uploadedBy: string
  links: Record<string, WageLink>
}): Promise<{ sheet: WageSheet; matched: number } | { error: string }> {
  let b64 = opts.b64 || ''
  if (!b64 && opts.uploadId && opts.parts) {
    const joined = await loadUploadParts(opts.uploadId, opts.parts)
    if (!joined) return { error: 'Upload parts incomplete. Please try again.' }
    b64 = joined
  }
  if (!b64) return { error: 'No file data.' }

  let rows2d: unknown[][]
  try {
    rows2d = sheetRows(decodeB64(b64))
  } catch {
    return { error: 'Could not read the Excel file.' }
  }
  if (!rows2d.length) return { error: 'The Excel file is empty.' }

  let headerIdx = 0
  for (let i = 0; i < Math.min(rows2d.length, 12); i++) {
    const joined = (rows2d[i] || []).map((c) => normHeader(cellStr(c))).join('|')
    if (/empid|employeeid|empcode/.test(joined) && /name/.test(joined)) {
      headerIdx = i
      break
    }
  }
  const headerCells = (rows2d[headerIdx] || []).map((c) => normHeader(cellStr(c)))
  const iEmp = pickCol(headerCells, /^empid$/, /employeeid/, /empcode/, /employeecode/, /^emp$/, /biometric/)
  const iName = pickCol(headerCells, /^name$/, /employeename/, /staffname/, /guardname/)
  const iDesg = pickCol(headerCells, /designation/, /^desg$/, /^post$/, /rank/)
  const iNet = pickCol(headerCells, /^net$/, /netpay/, /netsalary/, /nett/, /takehome/)
  const iBank = pickCol(headerCells, /bankaccount/, /accountno/, /accountnumber/, /^bank$/, /acno/, /a\/c/)
  const iMob = pickCol(headerCells, /mobile/, /phone/, /whatsapp/, /contact/)

  if (iEmp < 0 || iName < 0) {
    return { error: 'Could not find Emp Id / Name columns. Use a Wage Slip Excel with Emp Id, Name, Designation, Net, Bank, Mobile.' }
  }

  const sample = rows2d.slice(0, 8).flatMap((r) => (r || []).map((c) => cellStr(c)))
  const month = parseMonthGuess(opts.fileName, opts.monthHint, sample)
  const unitName = unitFromFileName(opts.fileName) || opts.clientName || 'Unit'
  const rows: WageRow[] = []
  let matched = 0

  for (let r = headerIdx + 1; r < rows2d.length; r++) {
    const line = rows2d[r] || []
    const empId = cellStr(line[iEmp])
    const name = cellStr(line[iName])
    if (!empId && !name) continue
    if (!empId) continue
    const bankAccount = iBank >= 0 ? cellStr(line[iBank]) : ''
    const phone = iMob >= 0 ? phone10(cellStr(line[iMob])) : ''
    const link = opts.links[empId]
    const row = normalizeWageRow({
      empId,
      name,
      desg: iDesg >= 0 ? cellStr(line[iDesg]) : '',
      net: iNet >= 0 ? Number(String(cellStr(line[iNet])).replace(/[, ]/g, '')) || 0 : 0,
      bankAccount,
      phone: phone || (link ? phone10(link.phone) : ''),
      email: link?.email || '',
      appId: link?.appId || '',
      appName: link?.appName || '',
      by: link ? 'link' : phone ? 'sheet' : '',
    })
    if (row.phone || row.email || row.appId) matched += 1
    rows.push(row)
  }

  if (!rows.length) return { error: 'No employee rows found in the file.' }

  const sheet = normalizeWageSheet({
    id: `ws_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    clientId: opts.clientId,
    branchId: opts.branchId,
    clientName: opts.clientName,
    unitName,
    month,
    monthLabel: monthLabel(month),
    uploadedBy: opts.uploadedBy,
    uploadedAt: new Date().toISOString(),
    rows,
  })
  return { sheet, matched }
}

function letterStatus(sheet: WageSheet, allForClientMonth: WageSheet[], suggestion?: string) {
  const sites = allForClientMonth.map((s) => ({
    unit: s.unitName,
    count: s.count,
    sent: Boolean(s.letterSentAt || (s.id === sheet.id && sheet.letterSentAt)),
    corrected: false,
  }))
  return {
    clientName: sheet.clientName,
    monthLabel: sheet.monthLabel || monthLabel(sheet.month),
    to: sheet.letterEmail || '',
    suggestion: suggestion || '',
    emailFrom: sheet.letterEmail ? 'saved' : suggestion ? 'client master' : '',
    addressee: sheet.letterAddressee || [],
    sentAt: sheet.letterSentAt || '',
    sentTo: sheet.letterSentTo || '',
    auto: Boolean(sheet.letterAuto),
    by: sheet.letterBy || '',
    error: sheet.letterError || '',
    ref: sheet.letterRef || `WS/${sheet.month}/${sheet.clientId || 'X'}`,
    release: sheet.letterRelease || '',
    sites,
  }
}

async function opClients(user: WageUser, body: WageBody) {
  const branchId = scopeBranch(user, body)
  const clients = await getClients(branchId || undefined, { skipRepair: true })
  const list = clients
    .filter((c) => c.active !== false)
    .filter((c) => !branchId || c.branchId === branchId)
    .map((c) => ({ id: c.id, name: c.name, branchId: c.branchId }))
  const meta = await metaWithUrls(undefined, user)
  return ok({ clients: list, ...meta })
}

async function opSheets(user: WageUser, body: WageBody) {
  const clientId = String(body.clientId || '')
  const branchId = scopeBranch(user, body)
  let sheets = await getSheets()
  if (clientId) sheets = sheets.filter((s) => s.clientId === clientId)
  if (branchId) sheets = sheets.filter((s) => s.branchId === branchId)
  return ok({ sheets: sheets.map(sheetSummary) })
}

async function opSheet(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  if (!sheet) return fail('Wage Slip not found.')
  const deniedSheet = assertSheetAccess(user, sheet, body)
  if (deniedSheet) return deniedSheet
  const siblings = sheets.filter((s) => s.clientId === sheet.clientId && s.month === sheet.month)
  let suggestion = ''
  try {
    const clients = await getClients(sheet.branchId || undefined, { skipRepair: true })
    const c = clients.find((x) => x.id === sheet.clientId)
    suggestion = String(c?.clientEmail || '').trim()
  } catch {
    /* optional */
  }
  // Only links for Emp Ids on this sheet (never org-wide phone book).
  const links = await getLinks()
  const sheetEmpIds = new Set(sheet.rows.map((r) => r.empId).filter(Boolean))
  const people = Object.entries(links)
    .filter(([id]) => sheetEmpIds.has(id))
    .slice(0, 500)
    .map(([id, l]) => ({
      id,
      name: l.appName || id,
      phone: l.phone,
      post: '',
      loc: '',
    }))
  return ok({
    sheet: sheetSummary(sheet),
    rows: sheet.rows,
    people,
    letter: letterStatus(sheet, siblings, suggestion),
  })
}

async function opDash(user: WageUser, body: WageBody) {
  const month = String(body.month || selfMonth()).slice(0, 7)
  const branchFilter = scopeBranch(user, body)
  const branches = await getBranches(true)
  const clients = await getClients(branchFilter || undefined, { skipRepair: true })
  const sheets = (await getSheets()).filter((s) => s.month === month)
  const branchIds = branchFilter
    ? [branchFilter]
    : [...new Set(clients.map((c) => c.branchId).filter(Boolean))]

  const branchBlocks = branchIds.map((bid) => {
    const bClients = clients.filter((c) => c.branchId === bid && c.active !== false)
    const bSheets = sheets.filter((s) => s.branchId === bid)
    const byClient = new Map<string, typeof bSheets>()
    for (const s of bSheets) {
      const list = byClient.get(s.clientId) || []
      list.push(s)
      byClient.set(s.clientId, list)
    }
    const clientRows = bClients.map((c) => {
      const list = byClient.get(c.id) || []
      const rows = list.flatMap((s) => s.rows)
      return {
        clientId: c.id,
        clientName: c.name,
        units: list.length,
        employees: rows.length,
        net: rows.reduce((n, r) => n + (r.net || 0), 0),
        sent: rows.filter((r) => r.sentAt).length,
        opened: rows.filter((r) => r.openedAt || r.downloads).length,
        acked: rows.filter((r) => r.ackAt).length,
        noMobile: rows.filter((r) => !r.phone && !r.email).length,
      }
    })
    const uploaded = clientRows.filter((c) => c.units > 0)
    const allRows = bSheets.flatMap((s) => s.rows)
    const pending = bClients.filter((c) => !byClient.has(c.id)).map((c) => c.name)
    return {
      branch: branchDisplayName(bid, branches),
      branchId: bid,
      clientsTotal: bClients.length,
      clientsUploaded: uploaded.length,
      employees: allRows.length,
      net: allRows.reduce((n, r) => n + (r.net || 0), 0),
      sent: allRows.filter((r) => r.sentAt).length,
      opened: allRows.filter((r) => r.openedAt || r.downloads).length,
      acked: allRows.filter((r) => r.ackAt).length,
      noMobile: allRows.filter((r) => !r.phone && !r.email).length,
      clients: clientRows.filter((c) => c.units > 0),
      pending,
    }
  })

  const allRows = sheets.filter((s) => !branchFilter || s.branchId === branchFilter).flatMap((s) => s.rows)
  const uploadedClients = new Set(
    sheets.filter((s) => !branchFilter || s.branchId === branchFilter).map((s) => s.clientId),
  )
  return ok({
    month,
    monthLabel: monthLabel(month),
    totals: {
      branches: branchBlocks.filter((b) => b.clientsUploaded > 0).length,
      branchesTotal: branchBlocks.length,
      clientsUploaded: uploadedClients.size,
      clientsTotal: clients.filter((c) => c.active !== false).length,
      employees: allRows.length,
      net: allRows.reduce((n, r) => n + (r.net || 0), 0),
      sent: allRows.filter((r) => r.sentAt).length,
      opened: allRows.filter((r) => r.openedAt || r.downloads).length,
      acked: allRows.filter((r) => r.ackAt).length,
      noMobile: allRows.filter((r) => !r.phone && !r.email).length,
    },
    branches: branchBlocks,
  })
}

async function opUploadPart(user: WageUser, body: WageBody) {
  // Authenticated upload chunk — require a signed-in Guards user (HOD or management).
  if (!user.isManagement && !String(user.branchId || '').trim() && !String(user.email || '').trim()) {
    return fail('Please sign in.')
  }
  const uploadId = String(body.uploadId || '')
  const part = Number(body.part)
  const parts = Number(body.parts)
  const data = String(body.data || '')
  if (!uploadId || !data || !Number.isFinite(part) || part < 0 || parts < 1) {
    return fail('Invalid upload part.')
  }
  const saved = await saveUploadPart(uploadId, part, data)
  if (!saved) return fail('Could not save upload part.')
  return ok({ part, parts })
}

async function opUpload(user: WageUser, body: WageBody) {
  const isPayroll = Boolean(body.payroll)
  if (isPayroll) {
    const denied = requireManagement(user)
    if (denied) return denied
  }

  const clientId = String(body.clientId || '')
  const fileName = String(body.fileName || 'wage.xlsx')
  const monthHint = String(body.month || '')
  const branchId = scopeBranch(user, body)

  if (!user.isManagement) {
    if (!branchId) return fail('Branch not set. Sign in again.')
    if (!clientId) return fail('Select the client before uploading.')
  }

  let clientName = String(body.clientName || '')
  let resolvedBranch = branchId
  try {
    const clients = await getClients(user.isManagement ? undefined : branchId || undefined, {
      skipRepair: true,
    })
    const c = clientId ? clients.find((x) => x.id === clientId) : undefined
    if (clientId && !c && !user.isManagement) {
      return fail('Client not found in your branch.')
    }
    if (c) {
      if (!user.isManagement && c.branchId && c.branchId !== branchId) {
        return fail('Client not found in your branch.')
      }
      clientName = c.name
      resolvedBranch = c.branchId || resolvedBranch
    }
  } catch {
    if (!user.isManagement) return fail('Could not verify client for this branch.')
  }

  if (!user.isManagement && !resolvedBranch) {
    return fail('Branch not set. Sign in again.')
  }

  const links = await getLinks()
  const parsed = await parseWageUpload({
    b64: body.b64 ? String(body.b64) : undefined,
    uploadId: body.uploadId ? String(body.uploadId) : undefined,
    parts: body.parts ? Number(body.parts) : undefined,
    fileName,
    monthHint,
    clientId,
    clientName: clientName || unitFromFileName(fileName),
    branchId: resolvedBranch || String(user.branchId || ''),
    uploadedBy: String(user.name || user.email || 'upload'),
    links,
  })
  if ('error' in parsed) return fail(parsed.error)
  if (!parsed.sheet.branchId && resolvedBranch) parsed.sheet.branchId = resolvedBranch
  if (!user.isManagement && !parsed.sheet.branchId) {
    return fail('Wage Slip must be saved under your branch.')
  }

  const sheets = await getSheets()
  const idx = sheets.findIndex(
    (s) =>
      s.clientId === parsed.sheet.clientId &&
      s.unitName === parsed.sheet.unitName &&
      s.month === parsed.sheet.month &&
      (user.isManagement || s.branchId === parsed.sheet.branchId),
  )
  let replaced = false
  if (idx >= 0) {
    const prev = sheets[idx]
    const denied = assertSheetAccess(user, prev, body)
    if (denied) return denied
    // Keep send/download state when same empId reappears
    const prevByEmp = new Map(prev.rows.map((r) => [r.empId, r]))
    parsed.sheet.rows = parsed.sheet.rows.map((r) => {
      const old = prevByEmp.get(r.empId)
      if (!old) return r
      return {
        ...r,
        sentAt: old.sentAt,
        openedAt: old.openedAt,
        downloads: old.downloads,
        downloadAt: old.downloadAt,
        ackAt: old.ackAt,
        ackVia: old.ackVia,
        via: old.via || r.via,
        phone: r.phone || old.phone,
        email: r.email || old.email,
        appId: r.appId || old.appId,
        appName: r.appName || old.appName,
      }
    })
    parsed.sheet.id = prev.id
    parsed.sheet.letterEmail = prev.letterEmail
    parsed.sheet.letterAddressee = prev.letterAddressee
    sheets[idx] = normalizeWageSheet(parsed.sheet)
    replaced = true
  } else {
    sheets.push(parsed.sheet)
  }
  await saveSheets(sheets)
  return ok({ sheet: sheetSummary(sheets[idx >= 0 ? idx : sheets.length - 1]), matched: parsed.matched, replaced })
}

async function opRemove(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  if (!sheet) return fail('Not found.')
  if (sheet.rows.some((r) => r.sentAt)) return fail('Cannot remove after a wage slip was sent.')
  const denied = assertSheetAccess(user, sheet, body)
  if (denied) return denied
  await saveSheets(sheets.filter((s) => s.id !== sheetId))
  return ok({})
}

async function opMakeKey(user: WageUser) {
  const denied = requireManagement(user)
  if (denied) return denied
  const token = randomToken()
  const meta: WageMeta = {
    uploadKey: token,
    uploadUrl: uploadUrlFromKey(token),
    qrSentAt: '',
    qrSentTo: '',
  }
  await saveMeta(meta)
  return ok({ url: meta.uploadUrl, key: token, selfUrl: SELF_URL })
}

async function opSendQr(user: WageUser, body: WageBody) {
  const denied = requireManagement(user)
  if (denied) return denied
  const meta = await getMeta()
  if (!meta.uploadKey) return fail('Make the Payroll QR first.')
  const url = meta.uploadUrl || uploadUrlFromKey(meta.uploadKey)
  const fmd = Boolean(body.fmd)
  const results: { team: string; to: string; ok: boolean; error?: string; waUrl?: string }[] = []
  const text = `Agile Security Force\nWage Slip upload\n\nOpen or scan:\n${url}\n\nSelect the month and upload all Excel Wage Slip files.`

  const apiKey = process.env.RESEND_API_KEY?.trim()
  async function mail(to: string, team: string) {
    if (!apiKey) {
      results.push({ team, to, ok: false, error: 'Email not configured' })
      return
    }
    try {
      const resend = new Resend(apiKey)
      const r = await sendSuiteEmail(resend, {
        from: pinMailFrom(),
        to,
        subject: 'Wage Slip upload QR — Payroll',
        html: `<p>Dear ${team},</p><p>Upload Wage Slips here:</p><p><a href="${url}">${url}</a></p>`,
        text,
      })
      results.push({ team, to, ok: !r.error, error: r.error ? String((r.error as { message?: string }).message || 'mail failed') : undefined })
    } catch (e) {
      results.push({ team, to, ok: false, error: e instanceof Error ? e.message : 'mail failed' })
    }
  }

  async function wa(num: string, team: string) {
    const waUrl = `https://wa.me/91${num}?text=${encodeURIComponent(text)}`
    if (!whatsappConfigured()) {
      results.push({ team, to: `+91 ${num}`, ok: false, error: 'WhatsApp not configured', waUrl })
      return
    }
    const r = await waSendText(whatsappChatId(num), text)
    results.push({ team, to: `+91 ${num}`, ok: Boolean(r?.ok), error: r?.ok ? undefined : 'WhatsApp failed', waUrl })
  }

  await mail(PAYROLL_MAIL, 'Payroll')
  for (const n of PAYROLL_WA) await wa(n, 'Payroll')
  if (fmd) {
    await mail(FMD_MAIL, 'FMD')
    for (const n of FMD_WA) await wa(n, 'FMD')
  }

  const next: WageMeta = {
    ...meta,
    uploadUrl: url,
    qrSentAt: new Date().toISOString(),
    qrSentTo: fmd ? 'Payroll + FMD' : 'Payroll',
  }
  await saveMeta(next)
  void user
  return ok({ results, qrSentAt: next.qrSentAt, qrSentTo: next.qrSentTo })
}

async function opLink(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const empId = String(body.empId || '')
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  const denied = assertSheetAccess(user, sheet, body)
  if (denied) return denied
  const row = sheet!.rows.find((r) => r.empId === empId)
  if (!row) return fail('Employee not found.')

  const phone = phone10(String(body.phone || ''))
  const email = String(body.email || '').trim().toLowerCase()
  const appId = String(body.appId || '').trim()
  const links = await getLinks()

  if (!phone && !email && !appId) {
    row.phone = ''
    row.email = ''
    row.appId = ''
    row.appName = ''
    row.by = ''
    delete links[empId]
  } else {
    row.phone = phone
    row.email = email
    row.appId = appId
    row.by = appId ? 'app' : 'manual'
    links[empId] = { phone, email, appId, appName: row.appName || row.name }
  }
  await saveLinks(links)
  await saveSheets(sheets)
  return ok({ row })
}

async function opSlipHtml(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const empIds = Array.isArray(body.empIds) ? body.empIds.map(String).filter(Boolean) : []
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  const denied = assertSheetAccess(user, sheet, body)
  if (denied) return denied
  const rows = empIds.length ? sheet!.rows.filter((r) => empIds.includes(r.empId)) : sheet!.rows
  if (!rows.length) return fail('No rows to show.')
  const html = rows
    .map((r) =>
      wageSlipHtml({
        name: r.name,
        empId: r.empId,
        month: sheet!.month,
        monthLabel: sheet!.monthLabel,
        site: sheet!.unitName,
        clientName: sheet!.clientName,
        net: r.net,
        desg: r.desg,
      }),
    )
    .join('\n')
  return ok({ html })
}

async function opSend(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const empIds = Array.isArray(body.empIds) ? body.empIds.map(String).filter(Boolean) : []
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  const denied = assertSheetAccess(user, sheet, body)
  if (denied) return denied

  let targets = empIds.length
    ? sheet!.rows.filter((r) => empIds.includes(r.empId))
    : sheet!.rows.filter((r) => !r.sentAt && (r.phone || r.email))
  if (!empIds.length) targets = targets.slice(0, 20)

  let sent = 0
  let failed = 0
  const errors: string[] = []
  const now = new Date().toISOString()

  for (const row of targets) {
    if (!row.phone && !row.email) continue
    const text = `Agile Security Force\nWage Slip — ${sheet!.monthLabel || monthLabel(sheet!.month)}\n${row.name} (${row.empId})\nNet pay: ₹ ${Number(row.net || 0).toLocaleString('en-IN')}\nSite: ${sheet!.unitName}\n\nDownload your slip (2 times max):\n${SELF_URL}`
    let okSend = false
    if (row.phone && whatsappConfigured()) {
      const r = await waSendText(whatsappChatId(row.phone), text)
      if (r?.ok) okSend = true
      else row.waUrl = `https://wa.me/91${phone10(row.phone)}?text=${encodeURIComponent(text)}`
    } else if (row.phone) {
      row.waUrl = `https://wa.me/91${phone10(row.phone)}?text=${encodeURIComponent(text)}`
    }
    if (!okSend && row.email) {
      const apiKey = process.env.RESEND_API_KEY?.trim()
      if (apiKey) {
        try {
          const resend = new Resend(apiKey)
          const r = await sendSuiteEmail(resend, {
            from: pinMailFrom(),
            to: row.email,
            subject: `Your Wage Slip — ${sheet!.monthLabel || monthLabel(sheet!.month)}`,
            html: `<p>Dear ${row.name},</p><p>Your wage slip for <b>${sheet!.monthLabel}</b> is ready.</p><p>Net pay: <b>₹ ${Number(row.net || 0).toLocaleString('en-IN')}</b></p><p><a href="${SELF_URL}">Download My Wage Slip</a></p>`,
            text,
          })
          if (!r.error) okSend = true
        } catch {
          /* ignore */
        }
      }
    }
    if (okSend) {
      row.sentAt = now
      row.via = row.phone ? 'whatsapp' : 'email'
      row.error = ''
      sent += 1
    } else {
      row.error = 'Could not send'
      failed += 1
      errors.push(`${row.empId}: ${row.error}`)
    }
  }

  await saveSheets(sheets)
  const remaining = sheet!.rows.filter((r) => !r.sentAt && (r.phone || r.email)).length
  const noContact = sheet!.rows.filter((r) => !r.phone && !r.email).length
  return ok({ sent, failed, errors: errors.slice(0, 8), remaining, noContact })
}

async function opHealth(user: WageUser, body: WageBody) {
  const month = String(body.month || selfMonth()).slice(0, 7)
  const empId = String(body.empId || '').trim()
  const branchId = scopeBranch(user, body)
  const sheets = await getSheets()
  let monthSheets = sheets.filter((s) => s.month === month)
  if (!user.isManagement) {
    if (!branchId) return fail('Branch not set. Sign in again.')
    monthSheets = monthSheets.filter((s) => sheetInHodScope(s, branchId))
  }
  const byMonth: Record<string, number> = {}
  for (const s of sheets) {
    if (!user.isManagement && (!branchId || !sheetInHodScope(s, branchId))) continue
    byMonth[s.month] = (byMonth[s.month] || 0) + 1
  }

  const sheetReports = monthSheets.map((s) => {
    const noBank = s.rows.filter((r) => !r.bankEnds && !digits(r.bankAccount)).map((r) => ({ empId: r.empId, name: r.name }))
    const seen = new Map<string, number>()
    for (const r of s.rows) seen.set(r.empId, (seen.get(r.empId) || 0) + 1)
    const twice = s.rows
      .filter((r) => (seen.get(r.empId) || 0) > 1)
      .map((r) => ({ empId: r.empId, name: r.name }))
    const ready = s.rows.filter((r) => r.empId && (r.bankEnds || digits(r.bankAccount).length >= 4)).length
    const problems: string[] = []
    if (noBank.length) problems.push(`${noBank.length} without bank account`)
    if (twice.length) problems.push(`duplicate Emp Id`)
    return {
      branchId: s.branchId,
      clientName: s.clientName,
      unitName: s.unitName,
      uploadedBy: s.uploadedBy,
      uploadedAt: s.uploadedAt,
      rows: s.rows.length,
      ready,
      problems,
      noBank: noBank.slice(0, 40),
      twice: twice.slice(0, 40),
    }
  })

  // Never return bankEnds to HODs — that is the public self-service secret.
  const found = empId
    ? monthSheets.flatMap((s) =>
        s.rows
          .filter((r) => r.empId === empId)
          .map((r) => ({
            name: r.name,
            clientName: s.clientName,
            unitName: s.unitName,
            branchId: s.branchId,
            hasBank: Boolean(r.bankEnds || digits(r.bankAccount)),
            ...(user.isManagement
              ? { bankEnds: r.bankEnds || digits(r.bankAccount).slice(-4) }
              : {}),
            downloads: r.downloads || 0,
          })),
      )
    : []

  const fails = await getFails()
  const today = new Date().toISOString().slice(0, 10)
  const wrongTries = empId
    ? fails.filter((f) => f.empId === empId && String(f.at).slice(0, 10) === today).length
    : 0

  return ok({
    month,
    monthLabel: monthLabel(month),
    selfMonth: selfMonth(),
    selfMonthLabel: monthLabel(selfMonth()),
    byMonth,
    sheets: sheetReports,
    totalRows: monthSheets.reduce((n, s) => n + s.rows.length, 0),
    totalReady: sheetReports.reduce((n, s) => n + s.ready, 0),
    withProblems: sheetReports.filter((s) => s.problems.length).length,
    empId,
    found,
    wrongTries,
    maxTries: 8,
  })
}

function digits(s: string) {
  return String(s || '').replace(/\D/g, '')
}

async function opHealthReset(user: WageUser, body: WageBody) {
  const denied = requireManagement(user)
  if (denied) return denied
  const empId = String(body.empId || '').trim()
  if (!empId) return fail('Emp Id required.')
  const fails = await getFails()
  await saveFails(fails.filter((f) => f.empId !== empId))
  return ok({ cleared: true })
}

async function opDlReport(user: WageUser, body: WageBody) {
  // Org-wide fail mobiles / Emp Id misses are management-only.
  const denied = requireManagement(user)
  if (denied) return denied
  const month = String(body.month || selfMonth()).slice(0, 7)
  const sheets = (await getSheets()).filter((s) => s.month === month)
  const fails = await getFails()
  const monthFails = fails

  const units = sheets.map((s) => {
    const have = s.rows
      .filter((r) => r.downloads > 0)
      .map((r) => ({
        empId: r.empId,
        name: r.name,
        at: r.downloadAt || r.openedAt,
        how: r.downloads ? 'QR / self' : 'link',
        times: r.downloads,
        site: '',
        failed: 0,
        tries: [] as string[],
      }))
    const failByEmp = new Map<string, typeof monthFails>()
    for (const f of monthFails) {
      if (!f.empId) continue
      const list = failByEmp.get(f.empId) || []
      list.push(f)
      failByEmp.set(f.empId, list)
    }
    const notYet = s.rows
      .filter((r) => !r.downloads)
      .map((r) => {
        const tries = failByEmp.get(r.empId) || []
        return {
          empId: r.empId,
          name: r.name,
          reason: !r.bankEnds && !digits(r.bankAccount) ? 'No bank account in sheet' : 'Not downloaded yet',
          failed: tries.length,
          tries: tries.map((t) => t.at),
        }
      })
    return {
      branchId: s.branchId,
      clientName: s.clientName,
      unitName: s.unitName,
      rows: s.rows.length,
      byQr: have.length,
      byLink: s.rows.filter((r) => r.openedAt && !r.downloads).length,
      failed: notYet.filter((p) => p.failed).length,
      have,
      notYet,
    }
  })

  const empInSheets = new Set(sheets.flatMap((s) => s.rows.map((r) => r.empId)))
  const missMap = new Map<string, { empId: string; n: number; last: string; site: string; tries: string[] }>()
  const mobMap = new Map<
    string,
    { mobile: string; n: number; last: string; site: string; tries: string[]; reg: string[] }
  >()
  for (const f of monthFails) {
    if (f.empId && !empInSheets.has(f.empId) && /not in any/i.test(f.reason)) {
      const cur = missMap.get(f.empId) || { empId: f.empId, n: 0, last: '', site: f.site || '', tries: [] }
      cur.n += 1
      cur.last = f.at
      cur.tries.push(f.at)
      missMap.set(f.empId, cur)
    }
    if (f.mobile && /mobile/i.test(f.reason)) {
      const cur = mobMap.get(f.mobile) || {
        mobile: f.mobile,
        n: 0,
        last: '',
        site: f.site || '',
        tries: [],
        reg: f.empId ? [f.empId] : [],
      }
      cur.n += 1
      cur.last = f.at
      cur.tries.push(f.at)
      mobMap.set(f.mobile, cur)
    }
  }

  const totalRows = sheets.reduce((n, s) => n + s.rows.length, 0)
  const totalHave = sheets.reduce((n, s) => n + s.rows.filter((r) => r.downloads > 0).length, 0)
  return ok({
    month,
    monthLabel: monthLabel(month),
    totalRows,
    totalHave,
    units,
    misses: [...missMap.values()],
    mobMisses: [...mobMap.values()],
  })
}

async function opReadyCheck(user: WageUser, body: WageBody) {
  const month = String(body.month || selfMonth()).slice(0, 7)
  const live = selfMonth()
  const branchId = scopeBranch(user, body)
  let sheets = (await getSheets()).filter((s) => s.month === month)
  if (!user.isManagement) {
    if (!branchId) return fail('Branch not set. Sign in again.')
    sheets = sheets.filter((s) => sheetInHodScope(s, branchId))
  }
  const cannot: {
    empId: string
    name: string
    branch: string
    client: string
    unit: string
    reason: string
  }[] = []
  let bankOnly = 0
  let mobOnly = 0
  let both = 0
  let canDownload = 0
  const broken: string[] = []

  for (const s of sheets) {
    if (!s.rows.length) broken.push(`${s.clientName} / ${s.unitName}`)
    for (const r of s.rows) {
      const hasBank = Boolean(r.bankEnds || digits(r.bankAccount).length >= 4)
      const hasMob = Boolean(phone10(r.phone).length === 10)
      if (hasBank && hasMob) both += 1
      else if (hasBank) bankOnly += 1
      else if (hasMob) mobOnly += 1
      if (hasBank || hasMob) canDownload += 1
      else {
        cannot.push({
          empId: r.empId,
          name: r.name,
          branch: s.branchId,
          client: s.clientName,
          unit: s.unitName,
          reason: 'No bank account and no mobile',
        })
      }
    }
  }

  const rows = sheets.reduce((n, s) => n + s.rows.length, 0)
  return ok({
    month,
    monthLabel: monthLabel(month),
    live: month === live,
    liveLabel: monthLabel(live),
    sheets: sheets.length,
    rows,
    canDownload,
    cannotCount: cannot.length,
    cannot: cannot.slice(0, 200),
    broken,
    both,
    bankOnly,
    mobOnly,
    tested: 0,
    testedOk: 0,
  })
}

async function opStmtSave(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const email = String(body.email || '').trim().toLowerCase()
  const addressee = String(body.addressee || '')
    .split(/\n|,/)
    .map((x) => x.trim())
    .filter(Boolean)
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  const denied = assertSheetAccess(user, sheet, body)
  if (denied) return denied
  const siblings = sheets.filter((s) => s.clientId === sheet!.clientId && s.month === sheet!.month)
  for (const s of siblings) {
    s.letterEmail = email
    s.letterAddressee = addressee
  }
  await saveSheets(sheets)
  return ok({ status: letterStatus(sheet!, siblings) })
}

async function opStmtDoc(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const kind = String(body.kind || 'letter')
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  const denied = assertSheetAccess(user, sheet, body)
  if (denied) return denied
  const siblings = sheets.filter((s) => s.clientId === sheet!.clientId && s.month === sheet!.month)
  const release = String(body.release || sheet!.letterRelease || '')

  if (kind === 'xlsx') {
    const aoa: (string | number)[][] = [
      ['S.No', 'Unit', 'Emp Id', 'Name', 'Designation', 'Net Pay', 'Mobile'],
    ]
    let n = 0
    for (const s of siblings) {
      for (const r of s.rows) {
        n += 1
        aoa.push([n, s.unitName, r.empId, r.name, r.desg, r.net, r.phone])
      }
    }
    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    XLSX.utils.book_append_sheet(wb, ws, 'Wages')
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer
    return ok({
      b64: Buffer.from(buf).toString('base64'),
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `Wages ${sheet!.clientName} ${sheet!.monthLabel}.xlsx`,
    })
  }

  const sites = siblings
    .map((s, i) => `${i + 1}. ${s.unitName} — ${s.count} employees — Net ₹ ${Number(s.net || 0).toLocaleString('en-IN')}`)
    .join('<br>')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Wages ${sheet!.clientName}</title>
<style>body{font-family:Georgia,serif;color:#0f172a;padding:32px;max-width:720px;margin:0 auto}h1{font-size:22px}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}</style></head><body>
<h1>Agile Security Force Private Limited</h1>
<p>Covering letter — wages for <b>${sheet!.clientName}</b> — <b>${sheet!.monthLabel || monthLabel(sheet!.month)}</b></p>
${release ? `<p>Wages released on: ${release}</p>` : ''}
<p>Ref: ${sheet!.letterRef || `WS/${sheet!.month}/${sheet!.clientId}`}</p>
<p>${sites}</p>
${
  kind === 'pdf'
    ? `<table><thead><tr><th>#</th><th>Unit</th><th>Emp Id</th><th>Name</th><th>Desg</th><th>Net</th></tr></thead><tbody>${siblings
        .flatMap((s) => s.rows.map((r) => ({ s, r })))
        .map(
          (x, i) =>
            `<tr><td>${i + 1}</td><td>${x.s.unitName}</td><td>${x.r.empId}</td><td>${x.r.name}</td><td>${x.r.desg}</td><td>${x.r.net}</td></tr>`,
        )
        .join('')}</tbody></table>`
    : '<p>(Computer-generated covering letter — no signature.)</p>'
}
</body></html>`
  return ok({
    b64: Buffer.from(html, 'utf8').toString('base64'),
    type: 'text/html; charset=utf-8',
    filename: `${kind === 'letter' ? 'Covering letter' : 'Wages sheet'} ${sheet!.clientName} ${sheet!.monthLabel}.html`,
  })
}

async function opStmtSend(user: WageUser, body: WageBody) {
  const sheetId = String(body.sheetId || '')
  const sheets = await getSheets()
  const sheet = sheets.find((s) => s.id === sheetId)
  const denied = assertSheetAccess(user, sheet, body)
  if (denied) return denied
  if (!sheet!.letterEmail) return fail('Save the client mail address first.')
  const siblings = sheets.filter((s) => s.clientId === sheet!.clientId && s.month === sheet!.month)
  const release = String(body.release || '')
  const ref = sheet!.letterRef || `WS/${sheet!.month}/${sheet!.clientId}`
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) return fail('Email is not configured.')

  const siteLines = siblings.map((s) => `• ${s.unitName}: ${s.count} employees`).join('\n')
  const text = `Dear Sir/Madam,\n\nPlease find the wages for ${sheet!.clientName} for ${sheet!.monthLabel || monthLabel(sheet!.month)}.\n\n${siteLines}\n\nRef: ${ref}\n${release ? `Released on: ${release}\n` : ''}\n— Agile Security Force`
  try {
    const resend = new Resend(apiKey)
    const r = await sendSuiteEmail(resend, {
      from: pinMailFrom(),
      to: sheet!.letterEmail,
      cc: [PAYROLL_MAIL, DIRECTOR_MAIL].filter(Boolean),
      subject: `Wages — ${sheet!.clientName} — ${sheet!.monthLabel || monthLabel(sheet!.month)}`,
      text,
      html: `<p>Dear Sir/Madam,</p><p>Please find the wages for <b>${sheet!.clientName}</b> for <b>${sheet!.monthLabel}</b>.</p><pre>${siteLines}</pre><p>Ref: ${ref}</p>`,
    })
    if (r.error) return fail(String((r.error as { message?: string }).message || 'Could not send.'))
  } catch (e) {
    return fail(e instanceof Error ? e.message : 'Could not send.')
  }

  const now = new Date().toISOString()
  for (const s of siblings) {
    s.letterSentAt = now
    s.letterSentTo = sheet!.letterEmail
    s.letterBy = String(user.name || user.email || 'user')
    s.letterAuto = false
    s.letterError = ''
    s.letterRef = ref
    if (release) s.letterRelease = release
  }
  await saveSheets(sheets)
  return ok({ sentAt: now, to: sheet!.letterEmail, ref })
}

/** Main entry used by guards data action=wage */
export async function handleWageAction(op: string, body: WageBody, user: WageUser) {
  const action = String(op || body.op || '').trim()
  try {
    switch (action) {
      case 'clients':
        return await opClients(user, body)
      case 'sheets':
        return await opSheets(user, body)
      case 'sheet':
        return await opSheet(user, body)
      case 'dash':
        return await opDash(user, body)
      case 'upload':
        return await opUpload(user, body)
      case 'uploadPart':
        return await opUploadPart(user, body)
      case 'remove':
        return await opRemove(user, body)
      case 'makeKey':
        return await opMakeKey(user)
      case 'sendQr':
        return await opSendQr(user, body)
      case 'link':
        return await opLink(user, body)
      case 'slipHtml':
        return await opSlipHtml(user, body)
      case 'send':
        return await opSend(user, body)
      case 'health':
        return await opHealth(user, body)
      case 'healthReset':
        return await opHealthReset(user, body)
      case 'dlReport':
        return await opDlReport(user, body)
      case 'readyCheck':
        return await opReadyCheck(user, body)
      case 'stmtSave':
        return await opStmtSave(user, body)
      case 'stmtDoc':
        return await opStmtDoc(user, body)
      case 'stmtSend':
        return await opStmtSend(user, body)
      default:
        return fail(`Unknown wage op: ${action || '(empty)'}`)
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : 'Wage action failed.')
  }
}
