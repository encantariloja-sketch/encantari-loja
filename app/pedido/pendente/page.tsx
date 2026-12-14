'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import { Clock } from 'lucide-react'
import { useCart } from '@/lib/CartContext'
import { limparCompraFinalizada } from '@/lib/limparCompra'

export default function PedidoPendentePage() {
  const { limpar } = useCart()

  useEffect(() => {
    limparCompraFinalizada(limpar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <Clock size={64} className="mx-auto text-rosa mb-6" />
        <h1 className="heading text-3xl mb-3">Pagamento em processamento</h1>
        <p className="text-vinho/70 leading-relaxed mb-8">
          Recebemos seu pedido e estamos aguardando a confirmação do pagamento.
          Se você escolheu Pix ou boleto, conclua o pagamento para que possamos separar seus produtos.
          Assim que for confirmado, você recebe um email.
        </p>
        <Link href="/produtos" className="btn-primary">Continuar comprando</Link>
      </div>
    </div>
  )
}
