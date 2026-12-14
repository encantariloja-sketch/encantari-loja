import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_COOKIE, sessaoAdminValida } from '@/lib/adminAuth'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const ehLogin = pathname === '/admin/login' || pathname.startsWith('/admin/login/')

  // Proteção admin: exige sessão assinada (sem ADMIN_PASSWORD configurado, bloqueia tudo)
  if (pathname.startsWith('/admin')) {
    const logado = await sessaoAdminValida(request.cookies.get(ADMIN_COOKIE)?.value)
    if (!ehLogin && !logado) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    // Já logado não precisa ver a tela de login
    if (ehLogin && logado) {
      return NextResponse.redirect(new URL('/admin', request.url))
    }
  }

  const response = NextResponse.next()

  // Painel admin nunca deve ser indexado nem guardado em cache
  if (pathname.startsWith('/admin')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
    response.headers.set('Cache-Control', 'no-store')
  }

  // Headers de segurança HTTP
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  )
  // CSP: permite next.js, supabase, mercado pago e fontes do google
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.mercadopago.com.br https://secure.mlstatic.com https://connect.facebook.net",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://*.supabase.co https://secure.mlstatic.com https://http2.mlstatic.com https://www.facebook.com",
      "connect-src 'self' https://*.supabase.co https://api.mercadopago.com https://viacep.com.br https://www.melhorenvio.com.br https://www.facebook.com https://connect.facebook.net",
      "frame-src https://www.mercadopago.com.br https://www.mercadopago.com",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ')
  )

  return response
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/((?!_next/static|_next/image|favicon.ico|logo|images|icons).*)',
  ],
}
