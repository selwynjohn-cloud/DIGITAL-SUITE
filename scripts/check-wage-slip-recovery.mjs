#!/usr/bin/env node
/**
 * Guardrails for recovered Guards Wage Slip source.
 * Fails if wiring / recovered frontends go missing again.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const errors = []

function read(rel) {
  const p = path.join(root, rel)
  if (!fs.existsSync(p)) {
    errors.push(`missing ${rel}`)
    return ''
  }
  return fs.readFileSync(p, 'utf8')
}

function mustInclude(rel, needle, why) {
  const t = read(rel)
  if (t && !t.includes(needle)) errors.push(`${rel} must include ${JSON.stringify(needle)} (${why})`)
}

function mustNotInclude(rel, needle, why) {
  const t = read(rel)
  if (t && t.includes(needle)) errors.push(`${rel} must not include ${JSON.stringify(needle)} (${why})`)
}

mustInclude('api/_lib/guards/wage-store.ts', 'WAGE_REMEMBER_KEY', 'Redis key discovery')
mustInclude('api/_lib/guards/wage-self.ts', 'handleWageSelf', 'self-service entry')
mustInclude('api/_lib/guards/wage-self.ts', 'list,', 'clients list for my-wage-slip')
mustInclude('api/_lib/guards/wage-self.ts', 'randomInt', 'crypto PIN')
mustInclude('api/_lib/guards/wage-self.ts', 'EMP_MAX_TRIES', 'emp attempt cap')
mustInclude('api/_lib/guards/wage-self.ts', 'bumpAttempt', 'atomic attempt caps')
mustNotInclude('api/_lib/guards/wage-self.ts', 'getComplaints', 'no complaint-register identity binding')
mustInclude('api/_lib/guards/wage-admin.ts', 'handleWageAction', 'HOD wage entry')
mustInclude('api/_lib/guards/wage-admin.ts', 'requireManagement', 'mgmt-only payroll QR ops')
mustInclude('api/_lib/guards/wage-admin.ts', 'sheetEmpIds.has', 'sheet people scoped to sheet Emp Ids')
mustInclude('api/_lib/guards/wage-store.ts', 'GUARDS_WAGE_ALLOW_KEY_SCAN', 'KEYS scan gated')
mustInclude('api/_lib/guards/wage-store.ts', 'bumpAttempt', 'atomic Redis attempt counter')
mustInclude('api/recruitment/outsourcing-apply.ts', 'handleWageSelf', 'mywage POST')
mustInclude("api/recruitment/outsourcing-apply.ts", "page || '') === 'mywage'", 'my-wage page query')
mustInclude('api/payroll/wage.ts', 'UPLOAD_URL_BASE', 'payroll upload page')
mustInclude('api/guards/data.ts', "action === 'wage'", 'guards data wage action')
mustInclude('api/guards/app.ts', "action:'wage'", 'Guards portal Wage Slip UI')
mustInclude('vercel.json', '/my-wage-slip', 'rewrite to mywage page')
mustInclude('vercel.json', '/payroll/wage', 'rewrite to payroll upload')

for (const f of [
  'api/_lib/guards/recovered/my-wage-slip-html.ts',
  'api/_lib/guards/recovered/wage-poster-html.ts',
  'api/_lib/guards/recovered/outsourcing-apply-eoi-html.ts',
]) {
  const t = read(f)
  if (t && t.length < 1000) errors.push(`${f} looks too small (${t.length})`)
}

if (errors.length) {
  console.error('check-wage-slip-recovery FAILED:')
  for (const e of errors) console.error(' -', e)
  process.exit(1)
}
console.log('check-wage-slip-recovery OK')
