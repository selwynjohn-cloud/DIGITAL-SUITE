# Recovered from production (2026-12-22)

Live HTML captured from https://www.agilegroup-digital.co.in while the TypeScript
Wage Slip / outsourcing-apply sources were missing from GitHub.

- `my-wage-slip.html` (+ `-html.ts`) — staff QR page (`/my-wage-slip`)
- `wage-poster.html` (+ `-html.ts`) — print poster (`/my-wage-slip?poster=1`)
- `outsourcing-apply-eoi.html` (+ `-html.ts`) — EOI apply form (GET `/api/recruitment/outsourcing-apply`)

Guards portal UI with Wage Slip + ICC was restored into `api/guards/app.ts`.
Backend Redis modules: `wage-store.ts`, `wage-self.ts`, `wage-admin.ts`.
Handlers: `api/recruitment/outsourcing-apply.ts` (mywage + pages), `api/payroll/wage.ts`,
`action:'wage'` in `api/guards/data.ts`.

## Do not promote to production until

1. Redis wage sheet key is confirmed (`guards:wage:__key` / discovery in `wage-store.ts`).
2. EOI job-token / takeover submit store is recovered (POST currently returns closed-link).
3. ICC Redis store is recovered (`action:'icc'` load is an empty shell).
