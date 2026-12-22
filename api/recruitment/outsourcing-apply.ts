/**
 * Outsourcing EOI apply form + My Wage Slip self-service.
 *
 * Live routes (rewrites in vercel.json):
 *   GET  /my-wage-slip            → staff Wage Slip page
 *   GET  /my-wage-slip?poster=1   → print poster
 *   GET  /api/recruitment/outsourcing-apply → EOI form
 *   POST … mywage:1               → Wage Slip self ops (clients|pin|verify|emp)
 *   POST … (EOI body)             → application submit (token / takeover)
 *
 * Frontends recovered from production 2026-12-22. EOI job-token lookup /
 * persistence still needs Redis key confirmation before production promote.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleWageSelf } from '../_lib/guards/wage-self.js'
import myWageHtml from '../_lib/guards/recovered/my-wage-slip-html.js'
import wagePosterHtml from '../_lib/guards/recovered/wage-poster-html.js'
import eoiHtml from '../_lib/guards/recovered/outsourcing-apply-eoi-html.js'

export const maxDuration = 30

function wantsMyWage(req: VercelRequest): boolean {
  const q = req.query || {}
  if (String(q.page || '') === 'mywage' || String(q.mywage || '') === '1') return true
  const url = String(req.url || '')
  if (/my-wage-slip/i.test(url)) return true
  const matched = String(req.headers['x-matched-path'] || req.headers['x-invoke-path'] || '')
  if (/my-wage-slip/i.test(matched)) return true
  return false
}

function wantsPoster(req: VercelRequest): boolean {
  const q = req.query || {}
  return String(q.poster || '') === '1'
}

function injectEoiBanner(html: string, req: VercelRequest): string {
  const token = String(req.query?.token || req.query?.t || '').trim()
  const takeover = String(req.query?.takeover || '').trim()
  if (token || takeover) {
    // Without recovered job-store, show closed banner (matches live for invalid tokens).
    return html.replace(
      /This link is not valid\. Please use the link sent by the branch\./,
      'This job link is closed or not valid.',
    )
  }
  return html
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')

  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    if (wantsPoster(req) || (wantsMyWage(req) && wantsPoster(req))) {
      return res.status(200).send(wagePosterHtml)
    }
    if (wantsMyWage(req)) {
      return res.status(200).send(myWageHtml)
    }
    return res.status(200).send(injectEoiBanner(eoiHtml, req))
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const isMyWage =
    body.mywage === 1 ||
    body.mywage === true ||
    body.mywage === '1' ||
    String(body.action || '') === 'mywage'

  if (isMyWage) {
    const op = String(body.op || '').trim()
    if (!['clients', 'pin', 'verify', 'emp'].includes(op)) {
      return res.status(200).json({ ok: false, error: 'Unknown request.' })
    }
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    const ip = fwd || String(req.socket?.remoteAddress || '').trim() || 'unknown'
    try {
      const result = await handleWageSelf(op, { ...body, _ip: ip })
      return res.status(200).json(result)
    } catch (e) {
      return res.status(200).json({
        ok: false,
        error: e instanceof Error ? e.message : 'Could not open Wage Slip.',
      })
    }
  }

  // EOI apply — full job-token / takeover store not yet recovered into git.
  // Keep the live error shape so callers do not crash; do not invent writes.
  return res.status(200).json({ error: 'This job is closed or the link is not valid.' })
}
