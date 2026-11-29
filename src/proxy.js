import { NextResponse } from 'next/server'
import { COOKIE_NAME, readSession } from '@/lib/crypto'

const CABINET = ['/home', '/students', '/groups', '/disciplines', '/teachers', '/assignments', '/grades', '/reports', '/me', '/users', '/audit']

/** Хост без порта. Bothost присылает сайт по HTTPS, а контейнер видит HTTP. */
function bareHost(value) {
  if (!value) return ''
  return value.split(',')[0].trim().replace(/:\d+$/, '').toLowerCase()
}

function allowedHosts(request) {
  const hosts = [
    bareHost(request.headers.get('x-forwarded-host')),
    bareHost(request.headers.get('host')),
    bareHost(request.nextUrl.host),
    bareHost(process.env.PUBLIC_HOST),
    'gradebook.bothost.tech',
    'localhost',
    '127.0.0.1',
  ].filter(Boolean)
  return new Set(hosts)
}

export function proxy(request) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/api/')) {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origin = request.headers.get('origin')
      let originHost = ''
      try {
        originHost = origin ? new URL(origin).hostname.toLowerCase() : ''
      } catch {
        originHost = 'invalid'
      }
      const own = originHost && allowedHosts(request).has(originHost)
      const fetchSite = request.headers.get('sec-fetch-site')
      if (!own && (fetchSite === 'cross-site' || originHost)) {
        return NextResponse.json({ error: 'Запрос с чужого сайта отклонён' }, { status: 403 })
      }
    }
    return NextResponse.next()
  }

  if (CABINET.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const uid = readSession(request.cookies.get(COOKIE_NAME)?.value)
    if (!uid) return NextResponse.redirect(new URL('/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  // Не трогаем статические файлы Next.js (скрипты, стили, картинки).
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
