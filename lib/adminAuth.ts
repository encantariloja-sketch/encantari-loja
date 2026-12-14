// Sessão do painel admin: token assinado com HMAC-SHA256 (Web Crypto, funciona no middleware Edge e no Node).
// O cookie nunca contém a senha. Formato: <expiraEmMs>.<nonce>.<assinatura>
// Trocar ADMIN_PASSWORD (ou ADMIN_SESSION_SECRET) invalida todas as sessões abertas.

export const ADMIN_COOKIE = 'admin-session'
export const ADMIN_SESSAO_SEGUNDOS = 60 * 60 * 8 // 8 horas

const encoder = new TextEncoder()

function segredo(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD
  return s && s.length > 0 ? s : null
}

function paraHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function hmac(chave: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(chave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return paraHex(await crypto.subtle.sign('HMAC', key, encoder.encode(msg)))
}

function iguaisTempoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Compara a senha digitada com ADMIN_PASSWORD sem vazar informação por tempo de resposta. */
export async function senhaAdminConfere(senha: unknown): Promise<boolean> {
  const correta = process.env.ADMIN_PASSWORD
  if (!correta || typeof senha !== 'string' || senha.length === 0 || senha.length > 256) return false
  const chave = 'admin-password-check'
  const [a, b] = await Promise.all([hmac(chave, senha), hmac(chave, correta)])
  return iguaisTempoConstante(a, b)
}

export async function criarSessaoAdmin(): Promise<string> {
  const s = segredo()
  if (!s) throw new Error('ADMIN_PASSWORD não configurado')
  const expira = Date.now() + ADMIN_SESSAO_SEGUNDOS * 1000
  const nonce = paraHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  const payload = `${expira}.${nonce}`
  return `${payload}.${await hmac(s, payload)}`
}

export async function sessaoAdminValida(token: string | undefined | null): Promise<boolean> {
  const s = segredo()
  if (!s || !token) return false
  const partes = token.split('.')
  if (partes.length !== 3) return false
  const [expira, nonce, assinatura] = partes
  const exp = Number(expira)
  if (!Number.isFinite(exp) || exp < Date.now()) return false
  const esperada = await hmac(s, `${expira}.${nonce}`)
  return iguaisTempoConstante(assinatura, esperada)
}
