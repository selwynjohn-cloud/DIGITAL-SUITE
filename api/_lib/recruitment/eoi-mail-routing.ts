/**
 * SecurityJob EOI mail routing (Director order).
 *
 * Security + Facility → recruitment@ + Director
 * Operations & Admin → sridhar.m@ + Director
 * Outsourcing → selvam.k@ + puducherry@ + Director
 */

export type SjDivision = 'security' | 'facility' | 'outsourcing' | 'opsadmin'

export type EoiMailRouteId = 'security_job' | 'ops_admin' | 'outsourcing'

export type EoiPeriod = 'daily' | 'weekly' | 'monthly'

export const SJ_DIVISION_LABEL: Record<SjDivision, string> = {
  security: 'Security Division',
  facility: 'Facility Management',
  outsourcing: 'Outsourcing',
  opsadmin: 'Operations & Admin',
}

/** Roles by division — keep in sync with securityjob.co.in register form. */
export const SJ_DIV_ROLES: Record<SjDivision, string[]> = {
  security: [
    'Area Manager',
    'Armed Guard / PSO',
    'CCTV - Engineers',
    'CCTV Operator',
    'Drone - Engineers',
    'Drone Pilots',
    'Escort Guard',
    'Facility Attendant',
    'Field Officer',
    'Fire & Safety Guard',
    'Lady Security Guard',
    'Personal Security Officer (PSO)',
    'Security Guard',
    'Security Officer',
    'Security Supervisor',
    'STF',
    'Any Suitable Role',
  ],
  facility: [
    'Carpenter',
    'Electrician',
    'Facility Manager',
    'Facility Supervisor',
    'Gardener',
    'Housekeeping Staff',
    'Housekeeping Supervisor',
    'HVAC Technician',
    'Lift Operator',
    'Multi-Skill Technician',
    'Painter',
    'Pantry Boy',
    'Pest Control Technician',
    'Plumber',
    'Any Suitable Role',
  ],
  outsourcing: [
    'Assistant Steward',
    'Audio Speech Therapist',
    'C-Arm Technician',
    'Cardiographic Technician',
    'Driver',
    'Junior Pharmacist',
    'Lab Technician',
    'Perfusionist',
    'Phlebotomist',
    'Receptionist',
    'Staff Nurse',
    'X-Ray Technician',
    'Others',
    'Any Suitable Role',
  ],
  opsadmin: [
    'Accounts Executive',
    'Admin Executive',
    'Admin Manager',
    'Area Sales Manager (ASM)',
    'Assistant Vice President (AVP)',
    'Computer Operator',
    'Data Entry Operator',
    'General Manager (GM)',
    'Office Assistant',
    'Operations Manager (OM)',
    'Regional Manager (RM)',
    'Sales Co-ordinator',
    'Vice President (VP)',
    'Any Suitable Role',
  ],
}

export const EOI_MAIL_ROUTES: {
  id: EoiMailRouteId
  label: string
  divisions: SjDivision[]
  to: string[]
}[] = [
  {
    id: 'security_job',
    label: 'Security Job / Facility Management',
    divisions: ['security', 'facility'],
    to: ['recruitment@agilegroup.co.in', 'recruitment@securityjob.co.in'],
  },
  {
    id: 'ops_admin',
    label: 'Administration & Operations',
    divisions: ['opsadmin'],
    to: ['sridhar.m@agilegroup.co.in'],
  },
  {
    id: 'outsourcing',
    label: 'Outsourcing',
    divisions: ['outsourcing'],
    to: ['selvam.k@agilegroup.co.in', 'puducherry@agilegroup.co.in'],
  },
]

const ROLE_TO_DIVISION: Map<string, SjDivision> = (() => {
  const map = new Map<string, SjDivision>()
  // Prefer specific divisions over security's shared "Any Suitable Role"
  for (const div of ['opsadmin', 'outsourcing', 'facility', 'security'] as SjDivision[]) {
    for (const role of SJ_DIV_ROLES[div]) {
      const key = role.toLowerCase()
      if (key === 'any suitable role') continue
      if (!map.has(key)) map.set(key, div)
    }
  }
  return map
})()

export function normalizeSjDivision(raw: unknown): SjDivision | '' {
  const v = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
  if (v === 'security') return 'security'
  if (v === 'facility' || v === 'facilitymanagement' || v === 'fm') return 'facility'
  if (v === 'outsourcing') return 'outsourcing'
  if (v === 'opsadmin' || v === 'operationsadmin' || v === 'adminops' || v === 'operations') {
    return 'opsadmin'
  }
  return ''
}

/** Puducherry UT locations (both spellings) that use the Pondicherry EOI thank-you. */
export function isSjPondicherryLocation(location: unknown): boolean {
  const loc = String(location || '')
    .trim()
    .toLowerCase()
  if (!loc) return false
  return /puducherry|pondicherry|\bpondy\b|karaikkal|karaikal|\byanam\b|\bmahe\b/.test(loc)
}

/**
 * Candidate-facing EOI thank-you (Pondicherry Team / hospital docs), not the old
 * Security centre + ask-date page. Outsourcing anywhere, or any division in
 * Puducherry / Pondicherry / Karaikkal / Yanam / Mahe.
 */
export function isSjEoiThankYou(opts: { location?: unknown; division?: unknown; role?: unknown }): boolean {
  if (isSjPondicherryLocation(opts.location)) return true
  return resolveSjDivision({ division: opts.division, role: opts.role }) === 'outsourcing'
}

/** Resolve division from stored field, else infer from role. */
export function resolveSjDivision(opts: { division?: unknown; role?: unknown }): SjDivision {
  const fromField = normalizeSjDivision(opts.division)
  if (fromField) return fromField
  const role = String(opts.role || '')
    .trim()
    .toLowerCase()
  if (!role) return 'security'
  const mapped = ROLE_TO_DIVISION.get(role)
  if (mapped) return mapped
  if (/security|guard|pso|armed|escort|cctv|drone|\bstf\b|fire/.test(role)) return 'security'
  if (/facility|housekeep|gardener|plumber|electrician|carpenter|pantry|pest|hvac|lift/.test(role)) {
    return 'facility'
  }
  if (/admin|accounts|office assistant|data entry|computer operator|sales|operations manager|regional manager|general manager|\bvp\b|\bavp\b/.test(role)) {
    return 'opsadmin'
  }
  if (
    /driver|lab|nurse|receptionist|outsource|x-ray|phlebotom|c-arm|perfusion|cardiograph|pharmacist|steward|speech therapist/.test(
      role,
    )
  ) {
    return 'outsourcing'
  }
  return 'security'
}

export function eoiRouteForDivision(division: SjDivision): (typeof EOI_MAIL_ROUTES)[number] {
  return (
    EOI_MAIL_ROUTES.find((r) => r.divisions.includes(division)) ||
    EOI_MAIL_ROUTES[0]
  )
}

/** Recipients for an instant New Registration alert (To). Director is always CC'd by the mailer. */
export function instantEoiRecipients(division: SjDivision): string[] {
  return eoiRouteForDivision(division).to.slice()
}
