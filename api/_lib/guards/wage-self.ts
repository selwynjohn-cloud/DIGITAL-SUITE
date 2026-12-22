/**
 * Guards Wage Slip — self-service handlers for /my-wage-slip
 * Ops: clients | pin | verify | emp
 *
 * Security: identity from wage sheet phone / HOD links only (never complaint register).
 * Rate limits on PIN send, PIN verify, and Emp+bank attempts. Fail-mail throttled.
 */

import { randomInt } from 'node:crypto'
import { Resend } from 'resend'
import { sendPinSms } from '../sms.js'
import { pinMailFrom, sendSuiteEmail } from '../suite-mail.js'
import { waSendText, whatsappChatId, whatsappConfigured } from '../pulse/whatsapp.js'
import { getBranches } from '../mis/store.js'
import { branchDisplayName } from './store.js'
import {
  markPinSent,
  pinRecentlySent,
  tryAcquirePinSendLock,
} from '../pin-store.js'
import {
  PAYROLL_MAIL,
  SELF_URL,
  appendFail,
  bumpAttempt,
  claimFailMailSlot,
  escapeHtml,
  getCachedClientList,
  getLinks,
  getPins,
  getSheets,
  monthLabel,
  phone10,
  savePins,
  saveSheets,
  setCachedClientList,
  selfMonth,
  wageSlipHtml,
  type WageFail,
  type WageRow,
  type WageSheet,
} from './wage-store.js'

export type WageSelfBody = Record<string, unknown>

type Hit = { sheet: WageSheet; row: WageRow }

const WAGE_PIN_APP = 'wage-slip'
const EMP_MAX_TRIES = 8
const PIN_VERIFY_MAX = 5
const GENERIC_EMP_FAIL =
  'Could not open the Wage Slip. Check Emp Id and the last 4 digits of your bank account, or ask Payroll.'

function digits(s: string) {
  return String(s || '').replace(/\D/g, '')
}

async function notifyPayrollFail(subject: string, detail: string, throttleKey: string) {
  if (!(await claimFailMailSlot(throttleKey))) return
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) return
  try {
    const resend = new Resend(apiKey)
    await sendSuiteEmail(resend, {
      from: pinMailFrom(),
      to: PAYROLL_MAIL,
      subject,
      html: `<p style="font-family:sans-serif;font-size:15px;color:#0f172a">${escapeHtml(detail)}</p>`,
      text: detail,
    })
  } catch {
    /* best-effort */
  }
}

async function logFail(fail: WageFail, mailSubject: string, throttleKey: string) {
  await appendFail(fail)
  await notifyPayrollFail(
    mailSubject,
    `${fail.reason}${fail.empId ? ` · Emp Id ${fail.empId}` : ''}${fail.mobile ? ` · mobile ${fail.mobile}` : ''}${fail.site ? ` · ${fail.site}` : ''}`,
    throttleKey,
  )
}

/** Emp Ids whose linked phone matches — payroll/HOD links only (not complaint register). */
async function resolveMobileIds(mobile: string): Promise<string[]> {
  const m = phone10(mobile)
  if (m.length !== 10) return []
  const ids = new Set<string>()
  const links = await getLinks()
  for (const [empId, link] of Object.entries(links)) {
    if (phone10(link.phone) === m) ids.add(empId)
  }
  return [...ids]
}

async function findSelfRowsByMobile(mobile: string): Promise<Hit[]> {
  const m = phone10(mobile)
  const month = selfMonth()
  const sheets = (await getSheets()).filter((s) => s.month === month)
  const linkedIds = new Set(await resolveMobileIds(m))
  const hits: Hit[] = []
  for (const sheet of sheets) {
    for (const row of sheet.rows) {
      const phone = phone10(row.phone)
      // Sheet phone match, or HOD-linked phone for this Emp Id — never complaint idNo.
      if (phone === m || (row.empId && linkedIds.has(row.empId))) {
        hits.push({ sheet, row })
      }
    }
  }
  return hits
}

async function findSelfRowsByEmp(empId: string, bankLast4: string): Promise<Hit[]> {
  const id = String(empId || '').trim()
  const last4 = digits(bankLast4).slice(-4)
  const month = selfMonth()
  const sheets = (await getSheets()).filter((s) => s.month === month)
  const hits: Hit[] = []
  for (const sheet of sheets) {
    for (const row of sheet.rows) {
      if (String(row.empId).trim() !== id) continue
      const ends = digits(row.bankEnds || row.bankAccount).slice(-4)
      if (ends && ends === last4) hits.push({ sheet, row })
    }
  }
  return hits
}

async function bumpDownload(hits: Hit[], how: string): Promise<Hit[]> {
  const sheets = await getSheets()
  const byId = new Map(sheets.map((s) => [s.id, s]))
  const now = new Date().toISOString()
  const out: Hit[] = []
  for (const hit of hits) {
    const sheet = byId.get(hit.sheet.id)
    if (!sheet) continue
    const row = sheet.rows.find((r) => r.empId === hit.row.empId)
    if (!row) continue
    if ((row.downloads || 0) >= 2) continue
    row.downloads = (row.downloads || 0) + 1
    row.downloadAt = now
    if (!row.openedAt) row.openedAt = now
    out.push({ sheet, row })
  }
  if (out.length) await saveSheets([...byId.values()])
  void how
  return out
}

function slipsHtml(hits: Hit[]): string {
  if (!hits.length) return '<p>No wage slip found.</p>'
  if (hits.length === 1) {
    const { sheet, row } = hits[0]
    return wageSlipHtml({
      name: row.name,
      empId: row.empId,
      month: sheet.month,
      monthLabel: sheet.monthLabel || monthLabel(sheet.month),
      site: sheet.unitName,
      clientName: sheet.clientName,
      net: row.net,
      desg: row.desg,
    })
  }
  return `<!doctype html><html><head><meta charset="utf-8"><title>Wage Slips</title></head><body style="margin:0;background:#0b1220">
${hits
  .map(({ sheet, row }) =>
    wageSlipHtml({
      name: row.name,
      empId: row.empId,
      month: sheet.month,
      monthLabel: sheet.monthLabel || monthLabel(sheet.month),
      site: sheet.unitName,
      clientName: sheet.clientName,
      net: row.net,
      desg: row.desg,
    })
      .replace(/<!doctype[\s\S]*?<body[^>]*>/i, '')
      .replace(/<\/body>[\s\S]*$/i, ''),
  )
  .join('<hr style="border:0;height:16px">')}
</body></html>`
}

async function clientsOp(body: WageSelfBody = {}) {
  const ip = String(body._ip || 'unknown')
  const ipLimit = await bumpAttempt('clients-ip', ip, 60, 3600)
  if (ipLimit.limited) {
    return { ok: false, error: 'Too many requests. Please wait a minute and try again.' }
  }

  const month = selfMonth()
  const cached = await getCachedClientList(month)
  if (cached) {
    return {
      ok: true,
      month,
      monthLabel: monthLabel(month),
      selfUrl: SELF_URL,
      list: cached,
      clients: cached,
    }
  }

  const sheets = (await getSheets()).filter((s) => s.month === month)
  const branches = await getBranches(true).catch(() => [] as { id: string; name: string }[])
  const seen = new Map<string, { n: string; b: string }>()
  for (const s of sheets) {
    const n = String(s.clientName || s.unitName || '').trim()
    if (!n) continue
    const b =
      String((s as WageSheet & { branchName?: string }).branchName || '').trim() ||
      (s.branchId ? branchDisplayName(s.branchId, branches) : '') ||
      String(s.branchId || '')
    const key = `${n.toLowerCase()}|${b.toLowerCase()}`
    if (!seen.has(key)) seen.set(key, { n, b })
  }
  const list = [...seen.values()].sort((a, b) => a.n.localeCompare(b.n))
  await setCachedClientList(month, list)
  return {
    ok: true,
    month,
    monthLabel: monthLabel(month),
    selfUrl: SELF_URL,
    // Live my-wage-slip page reads `list` ({n,b}); keep `clients` alias for older callers.
    list,
    clients: list,
  }
}

async function pinOp(body: WageSelfBody) {
  const mobile = phone10(String(body.mobile ?? body.phone ?? ''))
  if (mobile.length !== 10) {
    return { ok: false, error: 'Enter a valid 10-digit mobile number.' }
  }

  const ip = String(body._ip || 'unknown')
  // Rate-limit every probe (hits and misses) so membership cannot be bulk-tested.
  const mobileLimit = await bumpAttempt('pin-mobile', mobile, 8, 3600)
  const ipLimit = await bumpAttempt('pin-ip', ip, 30, 3600)
  if (mobileLimit.limited || ipLimit.limited) {
    return { ok: false, error: 'Too many PIN requests. Please wait and try again, or use Emp Id + bank digits.' }
  }

  if (await pinRecentlySent(mobile, WAGE_PIN_APP)) {
    return { ok: false, error: 'PIN already sent. Wait about 90 seconds, then try again.' }
  }
  if (!(await tryAcquirePinSendLock(mobile, WAGE_PIN_APP))) {
    return { ok: false, error: 'PIN already sending. Please wait a moment.' }
  }

  const hits = await findSelfRowsByMobile(mobile)
  if (!hits.length) {
    // Throttled fail log only — do not disclose membership beyond the generic UX message.
    if (mobileLimit.count <= 2) {
      await logFail(
        {
          at: new Date().toISOString(),
          how: 'pin',
          mobile,
          site: String(body.site || body.client || ''),
          reason: 'Mobile number not on any Wage Slip for last month',
        },
        `Wage Slip download failed — mobile ${mobile}`,
        `pin:${mobile}`,
      )
    }
    return {
      ok: false,
      error: 'This mobile number is not on last month’s Wage Slip. Try Emp Id + bank digits, or ask Payroll.',
    }
  }

  const pin = String(randomInt(100000, 1000000))
  const pins = await getPins()
  pins[mobile] = {
    mobile,
    pin,
    expiresAt: Date.now() + 15 * 60 * 1000,
    createdAt: new Date().toISOString(),
    attempts: 0,
  }
  await savePins(pins)

  const msg = `Agile Wage Slip PIN: ${pin}\nValid 15 minutes. Open ${SELF_URL} and enter this PIN. Do not share.`
  let sent = false
  let channel = ''
  if (whatsappConfigured()) {
    const r = await waSendText(whatsappChatId(mobile), msg)
    if (r?.ok) {
      sent = true
      channel = 'whatsapp'
    }
  }
  if (!sent) {
    try {
      await sendPinSms(mobile, pin, 'Wage Slip')
      sent = true
      channel = channel || 'sms'
    } catch {
      /* continue */
    }
  }
  if (!sent) {
    await logFail(
      {
        at: new Date().toISOString(),
        how: 'pin',
        mobile,
        empId: hits[0]?.row.empId,
        name: hits[0]?.row.name,
        reason: 'Could not send PIN on WhatsApp or SMS',
      },
      `Wage Slip download failed — PIN not sent · ${mobile}`,
      `pin-send:${mobile}`,
    )
    return { ok: false, error: 'Could not send the PIN. Please try again in a minute, or use Emp Id + bank digits.' }
  }
  await markPinSent(mobile, WAGE_PIN_APP)
  return { ok: true, sent: true, via: channel, masked: `******${mobile.slice(-4)}` }
}

async function verifyOp(body: WageSelfBody) {
  const mobile = phone10(String(body.mobile ?? body.phone ?? ''))
  const pin = String(body.pin ?? '').replace(/\D/g, '')
  if (mobile.length !== 10 || pin.length !== 6) {
    return { ok: false, error: 'Enter the 10-digit mobile and the 6-digit PIN.' }
  }
  const pins = await getPins()
  const rec = pins[mobile]
  if (!rec || Number(rec.expiresAt) < Date.now()) {
    await logFail(
      {
        at: new Date().toISOString(),
        how: 'verify',
        mobile,
        reason: !rec ? 'PIN not found' : 'PIN expired',
      },
      `Wage Slip download failed — PIN · ${mobile}`,
      `verify:${mobile}`,
    )
    return { ok: false, error: 'PIN is wrong or expired. Request a new PIN.' }
  }
  if ((rec.attempts || 0) >= PIN_VERIFY_MAX) {
    delete pins[mobile]
    await savePins(pins)
    return { ok: false, error: 'Too many wrong PINs. Request a new PIN.' }
  }
  if (rec.pin !== pin) {
    rec.attempts = (rec.attempts || 0) + 1
    pins[mobile] = rec
    await savePins(pins)
    await logFail(
      {
        at: new Date().toISOString(),
        how: 'verify',
        mobile,
        reason: 'Wrong PIN',
      },
      `Wage Slip download failed — PIN · ${mobile}`,
      `verify:${mobile}`,
    )
    if (rec.attempts >= PIN_VERIFY_MAX) {
      delete pins[mobile]
      await savePins(pins)
      return { ok: false, error: 'Too many wrong PINs. Request a new PIN.' }
    }
    return { ok: false, error: 'PIN is wrong or expired. Request a new PIN.' }
  }
  const hits = await findSelfRowsByMobile(mobile)
  if (!hits.length) {
    return { ok: false, error: 'No Wage Slip found for this mobile for last month.' }
  }
  const blocked = hits.filter((h) => (h.row.downloads || 0) >= 2)
  if (blocked.length === hits.length) {
    await logFail(
      {
        at: new Date().toISOString(),
        how: 'verify',
        mobile,
        empId: hits[0].row.empId,
        name: hits[0].row.name,
        reason: 'Already downloaded 2 times',
      },
      `Wage Slip download failed — limit · ${hits[0].row.empId}`,
      `limit:${hits[0].row.empId}`,
    )
    return { ok: false, error: 'You already downloaded this Wage Slip 2 times.' }
  }
  const allowed = hits.filter((h) => (h.row.downloads || 0) < 2)
  const bumped = await bumpDownload(allowed, 'pin')
  delete pins[mobile]
  await savePins(pins)
  return { ok: true, html: slipsHtml(bumped.length ? bumped : allowed), count: bumped.length || allowed.length }
}

async function empOp(body: WageSelfBody) {
  const empId = String(body.empId ?? body.id ?? '').trim()
  const bank = String(body.bank ?? body.bankEnds ?? body.last4 ?? '').trim()
  const last4 = digits(bank).slice(-4)
  if (!empId || last4.length !== 4) {
    return { ok: false, error: 'Enter Emp Id and the last 4 digits of the bank account.' }
  }

  const empLimit = await bumpAttempt('emp', empId, EMP_MAX_TRIES, 86_400)
  const ip = String(body._ip || 'unknown')
  const ipLimit = await bumpAttempt('emp-ip', ip, 40, 86_400)
  if (empLimit.limited || ipLimit.limited) {
    return { ok: false, error: 'Too many attempts for this Emp Id today. Try again tomorrow or ask Payroll.' }
  }

  const hits = await findSelfRowsByEmp(empId, last4)
  if (!hits.length) {
    await logFail(
      {
        at: new Date().toISOString(),
        how: 'emp',
        empId,
        site: String(body.site || ''),
        reason: 'Emp Id / bank digits did not match',
      },
      `Wage Slip download failed — Emp Id ${empId}`,
      `emp:${empId}`,
    )
    // Generic — do not disclose whether Emp Id exists.
    return { ok: false, error: GENERIC_EMP_FAIL }
  }
  if (hits.every((h) => (h.row.downloads || 0) >= 2)) {
    await logFail(
      {
        at: new Date().toISOString(),
        how: 'emp',
        empId,
        name: hits[0].row.name,
        reason: 'Already downloaded 2 times',
      },
      `Wage Slip download failed — limit · ${empId}`,
      `limit:${empId}`,
    )
    return { ok: false, error: 'You already downloaded this Wage Slip 2 times.' }
  }
  const allowed = hits.filter((h) => (h.row.downloads || 0) < 2)
  const bumped = await bumpDownload(allowed, 'emp')
  return { ok: true, html: slipsHtml(bumped.length ? bumped : allowed), count: bumped.length || allowed.length }
}

/** Handle mywage POST op. Returns JSON-serialisable result. */
export async function handleWageSelf(op: string, body: WageSelfBody = {}) {
  const action = String(op || body.op || '').trim()
  switch (action) {
    case 'clients':
      return clientsOp(body)
    case 'pin':
      return pinOp(body)
    case 'verify':
      return verifyOp(body)
    case 'emp':
      return empOp(body)
    default:
      return { ok: false, error: 'Unknown request.' }
  }
}
