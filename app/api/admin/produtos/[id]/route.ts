import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/adminAuthServer'

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ erro: 'Não autorizado' }, { status: 401 })
  try {
    const { createServiceClient } = await import('@/lib/supabase')
    const db = createServiceClient()
    const { data, error } = await db.from('produtos').select('*').eq('id', params.id).single()
    if (error) throw error
    return NextResponse.json({ produto: data })
  } catch (err: any) {
    return NextResponse.json({ erro: err.message }, { status: 404 })
  }
}
