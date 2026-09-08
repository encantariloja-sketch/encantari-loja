// Estados da região Sul do Brasil
export const ESTADOS_SUL = ['PR', 'SC', 'RS'] as const

// Verifica se uma UF pertence à região Sul (aceita "pr", " PR ", etc.)
export function isRegiaoSul(estado?: string | null): boolean {
  if (!estado) return false
  return (ESTADOS_SUL as readonly string[]).includes(estado.trim().toUpperCase())
}
