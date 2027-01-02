/**
 * Send sample EOI WhatsApp texts to a test mobile (CRON_SECRET required).
 * GET/POST /api/securityjob/preview-eoi-wa?phone=7893692345&token=CRON_SECRET
 * Optional: &kind=security|other|both (default both)
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  waSendButtons,
  waSendText,
  whatsappChatId,
  whatsappConfigured,
} from '../_lib/pulse/whatsapp.js'
import {
  SJ_ASK_DATE_BUTTONS,
  buildSjNonSecurityThankYouText,
  buildSjOutsourcingBlastText,
  buildSjPondicherryEoiThankYouText,
  buildSjRegThankYouAskText,
  sjAskDatePhone,
} from '../_lib/recruitment/sj-reg-ask-date.js'
import { resolveRecruitmentCentre } from '../_lib/securityjob/recruitment-centres.js'

export const config = { maxDuration: 30 }

/** Bearer / ?token=CRON_SECRET only — never trust spoofable cron User-Agent headers. */
function allowed(req: VercelRequest) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return false
  const auth = String(req.headers.authorization || '')
  if (auth === `Bearer ${secret}`) return true
  if (String(req.query.token ?? '') === secret) return true
  return false
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }
  if (!allowed(req)) {
    return res.status(401).json({
      ok: false,
      error: 'Unauthorized — pass CRON_SECRET as Bearer token or ?token=',
    })
  }
  if (!whatsappConfigured()) {
    return res.status(503).json({ ok: false, error: 'WhatsApp line is not connected.' })
  }

  const phone = sjAskDatePhone(
    String(req.query.phone ?? (req.body as { phone?: string })?.phone ?? ''),
  )
  if (phone.length < 10) {
    return res.status(400).json({ ok: false, error: 'Pass a 10-digit phone, e.g. phone=7893692345' })
  }

  const kind = String(req.query.kind ?? 'both')
    .trim()
    .toLowerCase()
  const chat = whatsappChatId(phone)
  const centre = resolveRecruitmentCentre('Hyderabad')
  const out: Record<string, unknown> = { ok: true, phone, kind }

  if (kind === 'security' || kind === 'both') {
    const text = buildSjRegThankYouAskText({
      name: 'Preview Candidate',
      regCode: 'PREVIEW/SEC/00001/16122026-0000',
      centreCity: centre.city,
      mapsUrl: centre.mapsUrl,
    })
    const sent = await waSendButtons(chat, `[PREVIEW — Security EOI]\n\n${text}`, [
      ...SJ_ASK_DATE_BUTTONS,
    ])
    out.security = { ok: Boolean(sent?.ok), text }
  }

  if (kind === 'outsourcing' || kind === 'puducherry' || kind === 'pondicherry' || kind === 'eoi') {
    const text = buildSjPondicherryEoiThankYouText({
      name: 'Preview Candidate',
      regCode: 'PREVIEW/PDY/00002/21122026-0000',
    })
    const sent = await waSendText(chat, `[PREVIEW — Pondicherry / Outsourcing EOI]\n\n${text}`)
    out.other = { ok: Boolean(sent?.ok), text }
  } else if (kind === 'other' || kind === 'both' || kind === 'facility' || kind === 'opsadmin') {
    const text = buildSjNonSecurityThankYouText({
      name: 'Preview Candidate',
      regCode: 'PREVIEW/OPS/00002/16122026-0000',
    })
    const sent = await waSendText(chat, `[PREVIEW — Facility / Ops & Admin]\n\n${text}`)
    out.other = { ok: Boolean(sent?.ok), text }
  }

  const failed =
    (out.security && typeof out.security === 'object' && (out.security as { ok?: boolean }).ok === false) ||
    (out.other && typeof out.other === 'object' && (out.other as { ok?: boolean }).ok === false)

  return res.status(failed ? 502 : 200).json(out)
}
