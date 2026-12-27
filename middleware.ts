export const config = { matcher: '/:path*' }

/**
 * Host-based routing:
 * - agilegroup-digital*.vercel.app → official site (login cookies need co.in)
 * - securityjob.co.in → SecurityJob site
 */
/** Vercel Cron calls the *.vercel.app deployment URL and does not follow redirects. */
function isVercelCron(request: Request) {
  const ua = request.headers.get('user-agent') || ''
  if (/vercel-cron/i.test(ua)) return true
  const flag = (request.headers.get('x-vercel-cron') || '').trim().toLowerCase()
  if (flag && flag !== '0' && flag !== 'false') return true
  return Boolean(request.headers.get('x-vercel-cron-schedule'))
}

export default function middleware(request: Request) {
  const host = (request.headers.get('host') || '').toLowerCase().split(':')[0]
  const url = new URL(request.url)
  const p = url.pathname
  const cron = isVercelCron(request)

  // Page visits on the Vercel host should open the official site.
  // API and Cron must run here: Cron stops on a 308 and never sends the mail.
  if (
    !cron &&
    !p.startsWith('/api/') &&
    host.includes('agilegroup-digital') &&
    host.endsWith('.vercel.app')
  ) {
    url.hostname = 'www.agilegroup-digital.co.in'
    url.protocol = 'https:'
    return Response.redirect(url.toString(), 308)
  }

  if (!cron && host === 'agilegroup-digital.co.in') {
    url.hostname = 'www.agilegroup-digital.co.in'
    url.protocol = 'https:'
    return Response.redirect(url.toString(), 308)
  }

  const isSecurityJob = host === 'securityjob.co.in' || host === 'www.securityjob.co.in'

  if (isSecurityJob) {
    let dest = ''
    if (url.pathname === '/') dest = '/api/securityjob/site'
    else if (url.pathname === '/admin' || url.pathname === '/admin/') dest = '/api/securityjob/admin'
    if (dest) {
      url.pathname = dest
      return new Response(null, { headers: { 'x-middleware-rewrite': url.toString() } })
    }
  }

  return new Response(null, { headers: { 'x-middleware-next': '1' } })
}
