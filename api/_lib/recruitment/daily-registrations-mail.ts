/**
 * SecurityJob EOI digests — 6:30 PM IST
 *   Daily every day
 *   Weekly every Saturday
 *   Monthly on the last calendar day of the month
 *
 * Routing (Director on CC always):
 *   Security + Facility → recruitment@
 *   Operations & Admin → sridhar.m@
 *   Outsourcing → selvam.k@ + puducherry@
 */

import { Resend } from 'resend'
import { withoutNoMailRecipients } from '../auth.js'
import { misAckDateDisplay } from '../mis/brand.js'
import { misTodayIst } from '../mis/dates.js'
import { getApplicants, sjStorageOk, type SjApplicant } from '../securityjob/store.js'
import { pinMailFrom, sendSuiteEmail, suiteDirectorEmail } from '../suite-mail.js'
import { withDailyPackDelivery } from '../suite-daily-delivery.js'
import {
  escHtml,
  suiteColourEmailShell,
  suiteStatRow,
  suiteTable,
} from '../suite-digest-shell.js'
import { branchFromLocation, registrationDay, registrationSortTs } from './registration-store.js'
import {
  EOI_MAIL_ROUTES,
  SJ_DIVISION_LABEL,
  type EoiMailRouteId,
  type EoiPeriod,
  type SjDivision,
  resolveSjDivision,
} from './eoi-mail-routing.js'

const JOBS_SITE = 'https://www.securityjob.co.in'
const PHOTO_BASE = 'https://www.agilegroup-digital.co.in/api/securityjob/image'
const SLOT_LABEL = '6:30 PM IST'

type ApplicantWithDivision = SjApplicant & { division?: string }

function withoutPersonalGmail(emails: string[]): string[] {
  return emails.filter((e) => {
    const x = String(e || '')
      .trim()
      .toLowerCase()
    return x.includes('@') && !x.endsWith('@gmail.com')
  })
}

function displayDob(raw: string): string {
  const s = String(raw || '').trim()
  const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (ymd) return `${ymd[3]}-${ymd[2]}-${ymd[1]}`
  return s || '—'
}

function dash(v: unknown): string {
  const s = String(v ?? '').trim()
  return s || '—'
}

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

/** Monday of the IST week that contains ymd (Mon–Sun). */
export function weekMondayIst(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const utc = new Date(Date.UTC(y, m - 1, d))
  const day = utc.getUTCDay() // 0 Sun … 6 Sat
  const back = day === 0 ? 6 : day - 1
  return addDaysYmd(ymd, -back)
}

export function weekSaturdayIst(ymd: string): string {
  return addDaysYmd(weekMondayIst(ymd), 5)
}

export function isLastCalendarDayOfMonthIst(ymd: string): boolean {
  const next = addDaysYmd(ymd, 1)
  return next.slice(0, 7) !== ymd.slice(0, 7)
}

export function monthRangeIst(ymd: string): { from: string; to: string } {
  const ym = ymd.slice(0, 7)
  const from = `${ym}-01`
  let to = from
  for (let i = 0; i < 31; i++) {
    const cand = addDaysYmd(from, i)
    if (cand.slice(0, 7) !== ym) break
    to = cand
  }
  return { from, to }
}

export function applicantsInIstRange(
  list: ApplicantWithDivision[],
  fromYmd: string,
  toYmd: string,
): ApplicantWithDivision[] {
  const from = fromYmd.slice(0, 10)
  const to = toYmd.slice(0, 10)
  return list
    .filter((a) => {
      const day = registrationDay(a.createdAt, a.regCode)
      return day >= from && day <= to
    })
    .sort(
      (a, b) =>
        registrationSortTs(a.createdAt, a.regCode) - registrationSortTs(b.createdAt, b.regCode),
    )
}

export function applicantsForIstDay(list: SjApplicant[], ymd: string): SjApplicant[] {
  return applicantsInIstRange(list as ApplicantWithDivision[], ymd, ymd)
}

function periodWindow(period: EoiPeriod, ymd: string): { from: string; to: string; label: string } {
  const day = ymd.slice(0, 10)
  if (period === 'weekly') {
    const from = weekMondayIst(day)
    const to = weekSaturdayIst(day)
    return {
      from,
      to,
      label: `Week ${misAckDateDisplay(from)} → ${misAckDateDisplay(to)}`,
    }
  }
  if (period === 'monthly') {
    const { from, to } = monthRangeIst(day)
    return {
      from,
      to,
      label: `Month ${misAckDateDisplay(from)} → ${misAckDateDisplay(to)}`,
    }
  }
  return { from: day, to: day, label: misAckDateDisplay(day) }
}

export function eoiRegistrationsSubject(period: EoiPeriod, route: EoiMailRouteId, ymd: string) {
  const stamp = misAckDateDisplay(ymd)
  const routeLabel =
    route === 'security_job'
      ? 'SECURITY / FACILITY'
      : route === 'ops_admin'
        ? 'OPS & ADMIN'
        : 'OUTSOURCING'
  const kind =
    period === 'weekly' ? 'WEEKLY' : period === 'monthly' ? 'MONTHLY' : 'DAILY'
  return `AGILE DIGITAL COMMAND CENTER , SECURITYJOB — ${kind} EOI / REGISTERED — ${routeLabel} — ${stamp}-REG`
}

function photoCell(a: SjApplicant): string {
  const id = String(a.photoId || '').trim()
  if (!id) return '—'
  return `<a href="${PHOTO_BASE}?id=${encodeURIComponent(id)}" style="color:#1d4ed8;font-weight:700">Photo</a>`
}

function rowsHtml(rows: ApplicantWithDivision[]): string {
  return rows
    .map((a, i) => {
      const bg = i % 2 ? '#f8fafc' : '#fff'
      const division = resolveSjDivision(a)
      return `<tr style="background:${bg}">
      <td style="padding:7px 6px;border:1px solid #e2e8f0;text-align:center">${i + 1}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0;white-space:nowrap">${escHtml(dash(a.regCode))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0;font-weight:700">${escHtml(dash(a.name))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0;white-space:nowrap">${escHtml(dash(a.phone))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(dash(a.email))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0;white-space:nowrap">${escHtml(displayDob(a.dob))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(dash(a.location))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(branchFromLocation(a.location))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(SJ_DIVISION_LABEL[division])}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(dash(a.role))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(dash(a.experience))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(dash(a.education))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0">${escHtml(dash(a.language))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0;white-space:nowrap">${escHtml(dash(a.createdAt))}</td>
      <td style="padding:7px 6px;border:1px solid #e2e8f0;text-align:center">${photoCell(a)}</td>
    </tr>`
    })
    .join('')
}

function sectionHtml(title: string, rows: ApplicantWithDivision[]): string {
  const headers = [
    'Sl.',
    'Reg code',
    'Name',
    'Mobile',
    'Email',
    'Date of Birth',
    'City',
    'Branch',
    'Division',
    'Job category',
    'Experience',
    'Education',
    'Language',
    'Registered on',
    'Photo',
  ]
  if (!rows.length) {
    return `<div style="margin:14px 0 8px;font-size:15px;font-weight:800;color:#0f172a">Registered ${escHtml(title)} — 0</div>
      <div style="padding:12px 14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;color:#64748b;font-size:13px">Nil for this division.</div>`
  }
  return `<div style="margin:18px 0 8px;font-size:15px;font-weight:800;color:#0f172a">Registered ${escHtml(title)} — ${rows.length}</div>
    <div style="overflow-x:auto">${suiteTable(headers, rowsHtml(rows), headers.length)}</div>`
}

export function buildEoiRouteHtml(opts: {
  period: EoiPeriod
  routeId: EoiMailRouteId
  routeLabel: string
  periodLabel: string
  ymd: string
  rows: ApplicantWithDivision[]
  divisions: SjDivision[]
}): string {
  const n = opts.rows.length
  const nil = n === 0
  const byDiv = opts.divisions.map((div) => ({
    div,
    label: SJ_DIVISION_LABEL[div],
    rows: opts.rows.filter((a) => resolveSjDivision(a) === div),
  }))
  const periodWord =
    opts.period === 'weekly' ? 'Weekly' : opts.period === 'monthly' ? 'Monthly' : 'Daily'
  const body = `
    <p style="margin:0 0 12px;font-size:14px">Dear Sir / Madam,</p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.55;color:#475569">
      Please find the <b>${escHtml(periodWord)} EOI / registered candidates</b> for
      <b>${escHtml(opts.routeLabel)}</b> from
      <a href="${JOBS_SITE}" style="color:#1d4ed8;font-weight:700">${JOBS_SITE.replace('https://', '')}</a>
      · <b>${escHtml(opts.periodLabel)}</b>.
      Director is on copy.
    </p>
    ${suiteStatRow([
      {
        label: 'Registered in period',
        value: n,
        color: nil ? '#047857' : '#1d4ed8',
        bg: nil ? '#ecfdf5' : '#eff6ff',
      },
      ...byDiv.map((b) => ({
        label: b.label,
        value: b.rows.length,
        color: '#0f172a',
        bg: '#f8fafc',
      })),
    ])}
    ${
      nil
        ? `<div style="padding:16px 14px;border-radius:12px;background:#ecfdf5;border:1px solid #bbf7d0;color:#065f46;font-size:15px;font-weight:700">
            Nil EOI registrations for ${escHtml(opts.routeLabel)} in this period.
          </div>`
        : byDiv.map((b) => sectionHtml(b.label, b.rows)).join('')
    }
    <p style="margin:18px 0 6px;font-size:14px">Regards,</p>
    <p style="margin:0;font-size:14px"><b>Agile Digital Command Centre</b></p>`

  return suiteColourEmailShell({
    appName: 'SecurityJob',
    title: `${periodWord} EOI / registered candidates`,
    subtitle: `${escHtml(opts.routeLabel)} · ${SLOT_LABEL} · ${escHtml(opts.periodLabel)}`,
    accentFrom: '#14224f',
    accentTo: '#0ea5e9',
    bodyHtml: body,
  })
}

/** @deprecated kept for older imports / previews */
export function dailyRegistrationsSubject(ymd: string) {
  return eoiRegistrationsSubject('daily', 'security_job', ymd)
}

/** @deprecated */
export function buildDailyRegistrationsHtml(opts: { ymd: string; rows: SjApplicant[] }): string {
  return buildEoiRouteHtml({
    period: 'daily',
    routeId: 'security_job',
    routeLabel: 'Security Job / Facility Management',
    periodLabel: misAckDateDisplay(opts.ymd),
    ymd: opts.ymd,
    rows: opts.rows as ApplicantWithDivision[],
    divisions: ['security', 'facility'],
  })
}

async function sendOneRoute(opts: {
  period: EoiPeriod
  ymd: string
  from: string
  to: string
  periodLabel: string
  route: (typeof EOI_MAIL_ROUTES)[number]
  rows: ApplicantWithDivision[]
  preview?: boolean
  apiKey?: string
}) {
  const director = suiteDirectorEmail()
  const to = withoutPersonalGmail(withoutNoMailRecipients(opts.route.to.slice()))
  const cc = withoutPersonalGmail(withoutNoMailRecipients([director])).filter((e) => !to.includes(e))
  const subject = eoiRegistrationsSubject(opts.period, opts.route.id, opts.ymd)
  const html = buildEoiRouteHtml({
    period: opts.period,
    routeId: opts.route.id,
    routeLabel: opts.route.label,
    periodLabel: opts.periodLabel,
    ymd: opts.ymd,
    rows: opts.rows,
    divisions: opts.route.divisions,
  })

  if (opts.preview) {
    return { ok: true as const, preview: true, subject, to, cc, count: opts.rows.length, html }
  }

  const result = await sendSuiteEmail(new Resend(opts.apiKey!), {
    from: pinMailFrom(),
    to: to.length ? to : [director],
    cc: cc.length ? cc : undefined,
    replyTo: director,
    subject,
    html,
    skipDirectorCc: true,
  })
  if (result.error) {
    return {
      ok: false as const,
      error: result.error.message ?? 'Send failed',
      subject,
      to,
      cc,
      count: opts.rows.length,
    }
  }
  return { ok: true as const, subject, to, cc, count: opts.rows.length }
}

export async function sendSecurityJobEoiDigestMail(opts?: {
  period?: EoiPeriod
  preview?: boolean
  force?: boolean
  ymd?: string
  _direct?: boolean
}) {
  const period: EoiPeriod = opts?.period || 'daily'
  const ymd = String(opts?.ymd || misTodayIst()).slice(0, 10)

  if (period === 'weekly' && weekSaturdayIst(ymd) !== ymd && !opts?.force && !opts?.preview) {
    return { ok: true as const, skipped: true, reason: 'weekly EOI only on Saturdays', date: ymd, period }
  }
  if (period === 'monthly' && !isLastCalendarDayOfMonthIst(ymd) && !opts?.force && !opts?.preview) {
    return {
      ok: true as const,
      skipped: true,
      reason: 'monthly EOI only on last calendar day of the month',
      date: ymd,
      period,
    }
  }

  const packId =
    period === 'weekly'
      ? ('securityjob-eoi-weekly' as const)
      : period === 'monthly'
        ? ('securityjob-eoi-monthly' as const)
        : ('securityjob-regs' as const)

  if (!opts?.preview && !opts?._direct) {
    return withDailyPackDelivery(
      packId,
      () => sendSecurityJobEoiDigestMail({ ...opts, period, ymd, _direct: true }),
      { force: opts?.force, ymd },
    )
  }

  if (!sjStorageOk() && !opts?.preview) {
    return { ok: false as const, error: 'Storage not connected', date: ymd, period }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey && !opts?.preview) return { ok: false as const, error: 'Email not configured', date: ymd, period }

  const { from, to, label } = periodWindow(period, ymd)
  const list = (await getApplicants()) as ApplicantWithDivision[]
  const inPeriod = applicantsInIstRange(list, from, to)

  const routeResults = []
  for (const route of EOI_MAIL_ROUTES) {
    const rows = inPeriod.filter((a) => route.divisions.includes(resolveSjDivision(a)))
    routeResults.push(
      await sendOneRoute({
        period,
        ymd,
        from,
        to,
        periodLabel: label,
        route,
        rows,
        preview: opts?.preview,
        apiKey,
      }),
    )
  }

  const failed = routeResults.find((r) => r.ok === false)
  return {
    ok: !failed,
    period,
    date: ymd,
    from,
    toDay: to,
    periodLabel: label,
    total: inPeriod.length,
    routes: routeResults,
    error: failed && 'error' in failed ? failed.error : undefined,
  }
}

/** Back-compat name used by cron / suite-daily-delivery. */
export async function sendDailySecurityJobRegistrationsMail(opts?: {
  preview?: boolean
  force?: boolean
  ymd?: string
  _direct?: boolean
}) {
  return sendSecurityJobEoiDigestMail({ ...opts, period: 'daily' })
}
