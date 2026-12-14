import { NextResponse } from 'next/server'
import { ADMIN_COOKIE, ADMIN_SESSAO_SEGUNDOS, criarSessaoAdmin, senhaAdminConfere } from '@/lib/adminAuth'
import { isAdmin } from '@/lib/adminAuthServer'

// Rate limiting em memória (por instância serverless).
// 5 tentativas erradas por IP a cada 15 minutos, mais um limite geral contra ataque distribuído.
const JANELA_MS = 15 * 60 * 1000
const MAX_POR_IP = 5
const MAX_GLOBAL = 30
const falhas = new Map<string, { count: number; resetAt: number }>()
let falhasGlobais = { count: 0, resetAt: 0 }

function bloqueado(ip: string): boolean {
  const agora = Date.now()
  if (agora > falhasGlobais.resetAt) falhasGlobais = { count: 0, resetAt: agora + JANELA_MS }
  const f = falhas.get(ip)
  if (f && agora > f.resetAt) falhas.delete(ip)
  return (falhas.get(ip)?.count ?? 0) >= MAX_POR_IP || falhasGlobais.count >= MAX_GLOBAL
}

function registrarFalha(ip: string) {
  const agora = Date.now()
  const f = falhas.get(ip)
  if (f && agora <= f.resetAt) f.count++
  else falhas.set(ip, { count: 1, resetAt: agora + JANELA_MS })
  falhasGlobais.count++
  // Evita crescimento indefinido do mapa
  if (falhas.size > 5000) falhas.clear()
}

const esperar = (ms: number) => new Promise(r => setTimeout(r, ms))

const opcoesCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'

  if (bloqueado(ip)) {
    return NextResponse.json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' }, { status: 429 })
  }

  if (!process.env.ADMIN_PASSWORD) {
    console.error('[AUTH] ADMIN_PASSWORD não configurado!')
    return NextResponse.json({ erro: 'Servidor não configurado' }, { status: 503 })
  }

  let senha: unknown
  try {
    senha = (await req.json())?.senha
  } catch {
    return NextResponse.json({ erro: 'Requisição inválida' }, { status: 400 })
  }

  if (!(await senhaAdminConfere(senha))) {
    registrarFalha(ip)
    console.warn(`[AUTH] Tentativa de login admin falhou (ip ${ip})`)
    await esperar(800) // atrasa força bruta
    return NextResponse.json({ erro: 'Senha incorreta' }, { status: 401 })
  }

  falhas.delete(ip)

  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, await criarSessaoAdmin(), { ...opcoesCookie, maxAge: ADMIN_SESSAO_SEGUNDOS })
  // Remove o cookie antigo, que guardava a senha em texto puro
  response.cookies.set('admin-key', '', { ...opcoesCookie, maxAge: 0 })
  return response
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, '', { ...opcoesCookie, maxAge: 0 })
  response.cookies.set('admin-key', '', { ...opcoesCookie, maxAge: 0 })
  return response
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ autenticado: false }, { status: 401 })
  }
  return NextResponse.json({ autenticado: true })
}
