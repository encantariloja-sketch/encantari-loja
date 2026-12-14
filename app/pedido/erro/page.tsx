import Link from 'next/link'
import { XCircle } from 'lucide-react'

export default function PedidoErroPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <XCircle size={64} className="mx-auto text-red-400 mb-6" />
        <h1 className="heading text-3xl mb-3">Pagamento não aprovado</h1>
        <p className="text-vinho/70 mb-4">
          O pagamento foi recusado pelo Mercado Pago ou pelo banco do cartão. Nenhum valor foi cobrado,
          e seus itens continuam no carrinho.
        </p>
        <ul className="text-vinho/70 text-sm text-left bg-white border border-gray-100 rounded-xl p-4 mb-8 space-y-1.5">
          <li>• Tente pagar com <strong>Pix</strong>: a aprovação é imediata.</li>
          <li>• Ou use outro cartão, de preferência o que você costuma usar em compras on-line.</li>
          <li>• Confira se o nome, o CPF e o email estão iguais aos do titular do cartão.</li>
        </ul>
        <div className="flex gap-3 justify-center">
          <Link href="/checkout" className="btn-primary">Tentar novamente</Link>
          <Link href="/carrinho" className="btn-secondary">Ver carrinho</Link>
        </div>
      </div>
    </div>
  )
}
