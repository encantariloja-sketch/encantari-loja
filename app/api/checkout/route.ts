import { NextResponse } from 'next/server'
import MercadoPagoConfig, { Preference } from 'mercadopago'
import { isRegiaoSul } from '@/lib/regioes'

type CupomAplicado = {
  codigo: string
  tipo_desconto: 'percentual' | 'valor_fixo' | 'frete_gratis' | 'frete_gratis_sul'
  valor: number | null
  desconto_calculado: number
}

function aplicarDescontoNosItens(items: any[], cupom: CupomAplicado) {
  if (cupom.tipo_desconto === 'frete_gratis' || cupom.tipo_desconto === 'frete_gratis_sul') {
    return items.filter(i => i.id !== 'frete')
  }

  const desconto = cupom.desconto_calculado
  if (desconto <= 0) return items

  const itensNaoFrete = items.filter(i => i.id !== 'frete')
  const subtotal = itensNaoFrete.reduce((s, i) => s + i.unit_price * i.quantity, 0)

  // Distribui desconto proporcionalmente, ajusta o último para evitar diferença de centavos
  let restante = desconto
  const descontosMap = new Map<number, number>()
  itensNaoFrete.forEach((item, idx) => {
    if (idx === itensNaoFrete.length - 1) {
      descontosMap.set(idx, restante)
    } else {
      const proporcao = (item.unit_price * item.quantity) / subtotal
      const d = Math.round(proporcao * desconto * 100) / 100
      descontosMap.set(idx, d)
      restante -= d
    }
  })

  let nfIdx = 0
  return items.map(item => {
    if (item.id === 'frete') return item
    const d = descontosMap.get(nfIdx++) || 0
    const novoTotal = Math.max(0.01 * item.quantity, item.unit_price * item.quantity - d)
    const novoUnitPrice = Math.max(0.01, Math.round(novoTotal / item.quantity * 100) / 100)
    return { ...item, unit_price: novoUnitPrice }
  })
}

export async function POST(req: Request) {
  const { itens, dados, frete, cupom: cupomRecebido } = await req.json() as {
    itens: any[]
    dados: any
    frete: any
    cupom?: CupomAplicado | null
  }

  // Cupom de frete grátis restrito ao Sul: revalida a UF do destinatário no servidor
  let cupom = cupomRecebido || null
  if (cupom?.tipo_desconto === 'frete_gratis_sul' && !isRegiaoSul(dados?.estado)) {
    cupom = null
  }

  const token = process.env.MP_ACCESS_TOKEN
  if (!token) {
    return NextResponse.json({ erro: 'Mercado Pago não configurado' }, { status: 500 })
  }

  const client = new MercadoPagoConfig({ accessToken: token })
  const preference = new Preference(client)

  const siteUrlBase = process.env.NEXT_PUBLIC_SITE_URL || ''
  const urlImagem = (img?: string) =>
    !img ? undefined : img.startsWith('http') ? img : siteUrlBase ? `${siteUrlBase}${img.startsWith('/') ? '' : '/'}${img}` : undefined

  // Dados completos dos itens ajudam o antifraude do Mercado Pago a aprovar o pagamento
  let items: any[] = itens.map((i: any) => ({
    id: String(i.produto.id),
    title: i.produto.nome,
    description: (i.produto.descricao || i.produto.nome || '').slice(0, 250),
    picture_url: urlImagem(i.produto.imagem),
    category_id: 'others',
    quantity: i.quantidade,
    unit_price: i.produto.preco,
    currency_id: 'BRL',
  }))

  if (frete?.preco > 0) {
    items.push({
      id: 'frete',
      title: `Frete — ${frete.nome}`,
      quantity: 1,
      unit_price: frete.preco,
      currency_id: 'BRL',
    })
  }

  // Aplica desconto do cupom nos itens antes de enviar ao MP
  if (cupom) {
    items = aplicarDescontoNosItens(items, cupom)
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (!siteUrl) {
    console.error('[CHECKOUT] NEXT_PUBLIC_SITE_URL não configurado!')
    return NextResponse.json({ erro: 'Servidor não configurado corretamente' }, { status: 503 })
  }
  const sandbox = process.env.MP_SANDBOX === 'true'

  // Nome e sobrenome separados, telefone com DDD separado: o antifraude compara com o titular do cartão
  const partesNome = String(dados.nome || '').trim().split(/\s+/)
  const primeiroNome = partesNome[0] || ''
  const sobrenome = partesNome.slice(1).join(' ')
  const telefone = String(dados.telefone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  const cep = String(dados.cep || '').replace(/\D/g, '')
  const referencia = `ENC-${Date.now()}`

  try {
    const result = await preference.create({
      body: {
        items,
        payer: {
          name: primeiroNome,
          surname: sobrenome,
          email: dados.email,
          identification: { type: 'CPF', number: dados.cpf?.replace(/\D/g, '') },
          phone: { area_code: telefone.slice(0, 2), number: telefone.slice(2) },
          address: {
            zip_code: cep,
            street_name: dados.rua,
            street_number: dados.numero,
          },
        },
        shipments: {
          receiver_address: {
            zip_code: cep,
            street_name: dados.rua,
            street_number: dados.numero,
            apartment: dados.complemento,
            city_name: dados.cidade,
            state_name: dados.estado,
          },
        },
        external_reference: referencia,
        statement_descriptor: 'ENCANTARI',
        payment_methods: {
          installments: 12,
        },
        back_urls: {
          success: `${siteUrl}/pedido/sucesso`,
          failure: `${siteUrl}/pedido/erro`,
          pending: `${siteUrl}/pedido/pendente`,
        },
        auto_return: 'approved',
        notification_url: `${siteUrl}/api/webhook`,
        metadata: { dados, frete, cupom: cupom || null },
      },
    })

    const url = sandbox ? result.sandbox_init_point : result.init_point
    return NextResponse.json({ url })
  } catch (err: any) {
    console.error('Erro MP:', err)
    return NextResponse.json({ erro: 'Erro ao criar preferência de pagamento' }, { status: 500 })
  }
}
