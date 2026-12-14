import { cookies } from 'next/headers'
import { ADMIN_COOKIE, sessaoAdminValida } from './adminAuth'

/** Uso nas rotas de API do admin: true se o cookie de sessão for válido. */
export async function isAdmin(): Promise<boolean> {
  return sessaoAdminValida(cookies().get(ADMIN_COOKIE)?.value)
}
