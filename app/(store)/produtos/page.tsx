'use client'
import { useState, useMemo, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Search, Loader2, X } from 'lucide-react'
import ProductCard from '@/components/ProductCard'
import type { Produto } from '@/data/produtos'

type Categoria = { id: string; nome: string; icone: string }

function ProdutosContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const categoriaParam = searchParams.get('categoria') || 'todos'
  const ordemParam = searchParams.get('ordem') || 'relevancia'

  const [produtos, setProdutos] = useState<Produto[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [carregando, setCarregando] = useState(true)
  const busca = (searchParams.get('busca') || '').trim()
  const [subcategoriaAtiva, setSubcategoriaAtiva] = useState('todas')

  useEffect(() => {
    Promise.all([
      fetch('/api/loja/produtos').then(r => r.json()),
      fetch('/api/loja/categorias').then(r => r.json()),
    ]).then(([pd, cd]) => {
      setProdutos(pd.produtos || [])
      setCategorias(cd.categorias || [])
    }).catch(() => {}).finally(() => setCarregando(false))
  }, [])

  // Reseta subcategoria quando muda a categoria via URL
  useEffect(() => {
    setSubcategoriaAtiva('todas')
  }, [categoriaParam])

  function navegarCategoria(id: string) {
    const params = new URLSearchParams()
    if (id !== 'todos') params.set('categoria', id)
    router.push(`/produtos${params.toString() ? '?' + params.toString() : ''}`)
  }

  function limparBusca() {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('busca')
    router.push(`/produtos${params.toString() ? '?' + params.toString() : ''}`)
  }

  function navegarOrdem(ordem: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('ordem', ordem)
    router.push(`/produtos?${params.toString()}`)
  }

  const subcategoriasDaCategoria = useMemo(() => {
    if (categoriaParam === 'todos') return []
    const subs = produtos
      .filter(p => p.categoria === categoriaParam && p.subcategoria)
      .map(p => p.subcategoria as string)
    return Array.from(new Set(subs)).sort()
  }, [categoriaParam, produtos])

  const produtosFiltrados = useMemo(() => {
    let lista = [...produtos]
    if (categoriaParam !== 'todos') lista = lista.filter(p => p.categoria === categoriaParam)
    if (subcategoriaAtiva !== 'todas') lista = lista.filter(p => p.subcategoria === subcategoriaAtiva)
    if (busca) lista = lista.filter(p => p.nome.toLowerCase().includes(busca.toLowerCase()) || (p.descricao || '').toLowerCase().includes(busca.toLowerCase()))
    if (ordemParam === 'menor') lista.sort((a, b) => a.preco - b.preco)
    if (ordemParam === 'maior') lista.sort((a, b) => b.preco - a.preco)
    if (ordemParam === 'novos') lista.sort((a, b) => (b.novo ? 1 : 0) - (a.novo ? 1 : 0))
    if (ordemParam === 'ofertas') {
      lista = lista.filter(p => p.precoAntigo && p.precoAntigo > p.preco)
      lista.sort((a, b) => {
        const dA = a.precoAntigo ? (1 - a.preco / a.precoAntigo) : 0
        const dB = b.precoAntigo ? (1 - b.preco / b.precoAntigo) : 0
        return dB - dA // maior desconto primeiro
      })
    }
    return lista
  }, [categoriaParam, subcategoriaAtiva, busca, ordemParam, produtos])

  const tituloCategoria = useMemo(() => {
    if (ordemParam === 'ofertas') return '🏷️ Ofertas'
    if (ordemParam === 'novos') return '🎉 Lançamentos'
    if (categoriaParam === 'todos') return 'Loja'
    const cat = categorias.find(c => c.id === categoriaParam)
    return cat ? `${cat.icone} ${cat.nome}` : 'Loja'
  }, [categoriaParam, ordemParam, categorias])

  if (carregando) return (
    <div className="flex justify-center items-center py-32">
      <Loader2 size={32} className="animate-spin text-vinho" />
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="heading text-3xl md:text-4xl mb-2">{tituloCategoria}</h1>
      <p className="text-vinho/60 mb-8">{produtosFiltrados.length} produto(s) encontrado(s)</p>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        {busca ? (
          <div className="flex-1 flex items-center gap-2 text-sm text-vinho/80">
            <Search size={16} className="text-gray-400" />
            <span>Resultados para <strong>&ldquo;{busca}&rdquo;</strong></span>
            <button onClick={limparBusca} className="ml-1 p-1 rounded-full hover:bg-gray-100 text-vinho/60" aria-label="Limpar busca">
              <X size={14} />
            </button>
          </div>
        ) : <div className="flex-1" />}
        <select value={ordemParam} onChange={e => navegarOrdem(e.target.value)} className="input w-auto min-w-[180px] sm:ml-auto">
          <option value="relevancia">Relevância</option>
          <option value="menor">Menor preço</option>
          <option value="maior">Maior preço</option>
          <option value="novos">Novidades</option>
          <option value="ofertas">Ofertas</option>
        </select>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 scrollbar-hide">
        <button onClick={() => navegarCategoria('todos')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${categoriaParam === 'todos' ? 'bg-vinho text-creme' : 'bg-white text-vinho border border-gray-200 hover:border-vinho'}`}>
          Todos
        </button>
        {categorias.map(cat => (
          <button key={cat.id} onClick={() => navegarCategoria(cat.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${categoriaParam === cat.id ? 'bg-vinho text-creme' : 'bg-white text-vinho border border-gray-200 hover:border-vinho'}`}>
            {cat.icone} {cat.nome}
          </button>
        ))}
      </div>

      {subcategoriasDaCategoria.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5 scrollbar-hide">
          <button onClick={() => setSubcategoriaAtiva('todas')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${subcategoriaAtiva === 'todas' ? 'bg-rosa/20 text-vinho border-rosa/30' : 'bg-white text-vinho/60 border-gray-200 hover:border-rosa/40'}`}>
            Todos
          </button>
          {subcategoriasDaCategoria.map(sub => (
            <button key={sub} onClick={() => setSubcategoriaAtiva(sub)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border capitalize ${subcategoriaAtiva === sub ? 'bg-rosa/20 text-vinho border-rosa/30' : 'bg-white text-vinho/60 border-gray-200 hover:border-rosa/40'}`}>
              {sub.replace(/-/g, ' ')}
            </button>
          ))}
        </div>
      )}

      {produtosFiltrados.length === 0 ? (
        <div className="text-center py-20 text-vinho/50">
          <p className="text-lg">Nenhum produto encontrado.</p>
          <button onClick={() => navegarCategoria('todos')} className="mt-4 btn-secondary text-sm">
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {produtosFiltrados.map(p => <ProductCard key={p.id} produto={p} />)}
        </div>
      )}
    </div>
  )
}

export default function ProdutosPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-32"><Loader2 size={32} className="animate-spin text-vinho" /></div>}>
      <ProdutosContent />
    </Suspense>
  )
}
