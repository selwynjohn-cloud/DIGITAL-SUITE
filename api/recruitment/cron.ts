/**
 * Recruitment cron — SecurityJob EOI digests at 6:30 PM IST
 *   daily-registrations · weekly-eoi (Sat) · monthly-eoi (month-end)
 * welcome-daily = day-before welcome WhatsApp (Whapi only).
 */

import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  sendDailySecurityJobRegistrationsMail,
  sendSecurityJobEoiDigestMail,
} from '../_lib/recruitment/daily-registrations-mail.js'
import { sendSjEveWelcomeMessages } from '../_lib/recruitment/sj-eve-welcome.js'
import { isVercelClockRequest } from '../_lib/pulse/clock.js'
import { ensureSuiteDailyReports } from '../_lib/suite-daily-delivery.js'

export const maxDuration = 60

function hasCronSecret(req: VercelRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return false
  const auth = String(req.headers.authorization || '')
  if (auth === `Bearer ${secret}`) return true
  if (String(req.query.token ?? '') === secret) return true
  return false
}

/**
 * When CRON_SECRET is set: Bearer / ?token= only (Vercel Cron sends Bearer automatically).
 * Never trust spoofable User-Agent / x-vercel-cron alone — those leak PII digests.
 * When unset: allow scheduled clock only; refuse preview / force / html.
 */
function cronAllowed(req: VercelRequest) {
  if (hasCronSecret(req)) return true
  if (process.env.CRON_SECRET?.trim()) return false
  const preview = String(req.query.preview ?? '') === '1'
  const force = String(req.query.force ?? '') === '1'
  const html = String(req.query.html ?? '') === '1'
  if (preview || force || html) return false
  return isVercelClockRequest(req)
}

/** Drop HTML bodies from JSON unless ?html=1 (still requires cron auth). */
function redactEoiPreview(result: Record<string, unknown>, wantHtml: boolean) {
  if (wantHtml) return result
  const routes = Array.isArray(result.routes) ? result.routes : null
  if (!routes) {
    const { html: _html, ...rest } = result
    return rest
  }
  return {
    ...result,
    routes: routes.map((r) => {
      if (!r || typeof r !== 'object') return r
      const { html: _html, ...rest } = r as Record<string, unknown>
      return rest
    }),
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  if (!cronAllowed(req)) return res.status(401).json({ ok: false, error: 'Unauthorized' })

  const job = String(req.query?.job || '').trim().toLowerCase()
  const preview = String(req.query.preview ?? '') === '1'
  const force = String(req.query.force ?? '') === '1'
  const wantHtml = String(req.query.html ?? '') === '1'
  const ymd = String(req.query.date ?? req.query.ymd ?? '').trim()
  const out: Record<string, unknown> = { ok: true, job: job || 'catch-up' }

  try {
    if (
      job === 'daily-registrations' ||
      job === 'daily-registered' ||
      job === 'securityjob-regs' ||
      job === 'eoi-daily'
    ) {
      const result = await sendDailySecurityJobRegistrationsMail({
        preview,
        force,
        ymd: ymd || undefined,
      })
      const body = redactEoiPreview({ ok: result.ok !== false, job, ...result }, wantHtml)
      return res.status(result.ok === false ? 500 : 200).json(body)
    }

    if (job === 'weekly-eoi' || job === 'eoi-weekly' || job === 'securityjob-eoi-weekly') {
      const result = await sendSecurityJobEoiDigestMail({
        period: 'weekly',
        preview,
        force,
        ymd: ymd || undefined,
      })
      const body = redactEoiPreview({ ok: result.ok !== false, job, ...result }, wantHtml)
      return res.status(result.ok === false ? 500 : 200).json(body)
    }

    if (job === 'monthly-eoi' || job === 'eoi-monthly' || job === 'securityjob-eoi-monthly') {
      const result = await sendSecurityJobEoiDigestMail({
        period: 'monthly',
        preview,
        force,
        ymd: ymd || undefined,
      })
      const body = redactEoiPreview({ ok: result.ok !== false, job, ...result }, wantHtml)
      return res.status(result.ok === false ? 500 : 200).json(body)
    }

    if (job === 'welcome-daily' || job === 'sj-eve-welcome') {
      const result = await sendSjEveWelcomeMessages({
        preview,
        force,
        ymd: ymd || undefined,
      })
      return res.status(result.ok === false ? 500 : 200).json({ ok: result.ok !== false, job, ...result })
    }

    const { flushSjAiCallQueue } = await import('../_lib/recruitment/sj-ai-call.js')
    out.aiCalls = await flushSjAiCallQueue()
    out.dailyCatchUp = await ensureSuiteDailyReports({ ids: ['securityjob-regs'] })
    return res.status(200).json(out)
  } catch (err) {
    console.error('[recruitment/cron]', err)
    return res.status(500).json({ ok: false, error: 'Recruitment cron failed' })
  }
}
