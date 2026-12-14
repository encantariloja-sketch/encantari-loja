// Limpa carrinho e dados do checkout depois que o pagamento foi aprovado ou ficou pendente (Pix/boleto).
// Remove direto do localStorage porque o CartProvider recarrega o carrinho salvo ao montar.
export function limparCompraFinalizada(limpar: () => void) {
  try {
    localStorage.removeItem('encantari-carrinho')
    localStorage.removeItem('encantari_checkout_dados')
  } catch {}
  limpar()
}
