/**
 * One-shot WhatsApp blast to all Outsourcing EOI registrants (CRON_SECRET required).
 *
 * Preview (count + sample, no send):
 *   GET /api/securityjob/blast-outsourcing-wa?preview=1&token=CRON_SECRET
 *
 * Send (requires confirm=1):
 *   GET /api/securityjob/blast-outsourcing-wa?send=1&confirm=1&token=CRON_SECRET
 *
 * Optional: &limit=50 (default 200, max 400)
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { resolveSjDivision } from '../_lib/recruitment/eoi-mail-routing.js'
import {
  buildSjOutsourcingBlastText,
  sjAskDatePhone,
} from '../_lib/recruitment/sj-reg-ask-date.js'
import { getApplicants, sjStorageOk, type SjApplicant } from '../_lib/securityjob/store.js'
import { waSendText, whatsappChatId, whatsappConfigured } from '../_lib/pulse/whatsapp.js'

export const config = { maxDuration: 300 }

const LEDGER_PREFIX = 'sj:blast-outsourcing-wa:'
const GAP_MS = 700

function allowed(req: VercelRequest) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return false
  const auth = String(req.headers.authorization || '')
  if (auth === `Bearer ${secret}`) return true
  if (String(req.query.token ?? '') === secret) return true
  return false
}

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim()
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  return url && token ? { url, token } : null
}

async function redis(command: unknown[]): Promise<{ result?: unknown } | null> {
  const cfg = redisConfig()
  if (!cfg) return null
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    })
    if (!res.ok) return null
    return (await res.json()) as { result?: unknown }
  } catch {
    return null
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function isOutsourcing(a: SjApplicant): boolean {
  return resolveSjDivision({ division: a.division, role: a.role }) === 'outsourcing'
}

/** Unique by last-10 phone; keep newest registration when duplicates. */
function uniqueOutsourcing(list: SjApplicant[]): SjApplicant[] {
  const byPhone = new Map<string, SjApplicant>()
  const sorted = [...list].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
  for (const a of sorted) {
    if (!isOutsourcing(a)) continue
    const phone = sjAskDatePhone(a.phone)
    if (phone.length < 10) continue
    if (!byPhone.has(phone)) byPhone.set(phone, { ...a, phone })
  }
  return [...byPhone.values()]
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
  if (!sjStorageOk()) {
    return res.status(503).json({ ok: false, error: 'Storage not connected.' })
  }

  const preview = String(req.query.preview ?? '') === '1'
  const send = String(req.query.send ?? '') === '1'
  const confirm = String(req.query.confirm ?? '') === '1'
  const force = String(req.query.force ?? '') === '1'
  const limitRaw = Number(req.query.limit ?? 200)
  const limit = Math.max(1, Math.min(400, Number.isFinite(limitRaw) ? Math.floor(limitRaw) : 200))

  if (!preview && !send) {
    return res.status(400).json({
      ok: false,
      error: 'Pass preview=1 to count, or send=1&confirm=1 to blast.',
    })
  }
  if (send && !confirm) {
    return res.status(400).json({
      ok: false,
      error: 'Sending requires confirm=1 (after you review preview=1).',
    })
  }

  const all = await getApplicants()
  const targets = uniqueOutsourcing(all)
  const batch = targets.slice(0, limit)
  const first = batch[0]
  const sample = first
    ? buildSjOutsourcingBlastText({
        name: first.name || 'Candidate',
        regCode: first.regCode || '—',
        location: first.location,
      })
    : ''

  if (preview && !send) {
    return res.status(200).json({
      ok: true,
      preview: true,
      division: 'outsourcing',
      totalOutsourcing: targets.length,
      willSend: batch.length,
      limit,
      sample,
      phonesLast4: batch.map((a) => sjAskDatePhone(a.phone).slice(-4)),
      note: 'If you have already joined, Please ignore the message.',
    })
  }

  if (!whatsappConfigured()) {
    return res.status(503).json({ ok: false, error: 'WhatsApp line is not connected.' })
  }

  let sent = 0
  let skipped = 0
  let failed = 0
  const errors: string[] = []

  for (const a of batch) {
    const phone = sjAskDatePhone(a.phone)
    if (phone.length < 10) {
      skipped += 1
      continue
    }
    const ledgerKey = `${LEDGER_PREFIX}${phone}`
    if (!force) {
      const already = await redis(['GET', ledgerKey])
      if (already?.result) {
        skipped += 1
        continue
      }
    }
    const text = buildSjOutsourcingBlastText({
      name: a.name || 'Candidate',
      regCode: a.regCode || '—',
      location: a.location,
    })
    const r = await waSendText(whatsappChatId(phone), text)
    if (r?.ok) {
      sent += 1
      await redis(['SET', ledgerKey, new Date().toISOString(), 'EX', 60 * 60 * 24 * 30])
    } else {
      failed += 1
      if (errors.length < 8) errors.push(`${phone.slice(-4)}: send failed`)
    }
    await sleep(GAP_MS)
  }

  return res.status(failed && !sent ? 502 : 200).json({
    ok: failed === 0,
    division: 'outsourcing',
    totalOutsourcing: targets.length,
    attempted: batch.length,
    sent,
    skipped,
    failed,
    errors: errors.length ? errors : undefined,
    message: `Outsourcing EOI WhatsApp blast finished — sent ${sent}, skipped ${skipped}, failed ${failed}.`,
  })
}
