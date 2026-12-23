import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ArrowLeft, Store } from 'lucide-react';
import { api } from '../lib/api';
import type { Loja, Produto } from '../types/loja';
import { VitrineHeader } from '../components/vitrine/VitrineHeader';
import { HeroBanner } from '../components/vitrine/HeroBanner';
import { FilterBar } from '../components/vitrine/FilterBar';
import { ProductCard } from '../components/vitrine/ProductCard';
import { CartDrawer, type ItemSacola } from '../components/vitrine/CartDrawer';
import { TrustSection } from '../components/vitrine/TrustSection';
import { VitrineFooter } from '../components/vitrine/VitrineFooter';

interface VitrinePublicaProps {
  slug: string;
  adminAutenticado: boolean;
  navegar: (caminho: string) => void;
  onPedidoConcluido: () => void;
}

export function VitrinePublica({
  slug,
  adminAutenticado,
  navegar,
  onPedidoConcluido,
}: VitrinePublicaProps) {
  const [loja, setLoja] = useState<Loja | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [activeFilter, setActiveFilter] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [sacola, setSacola] = useState<ItemSacola[]>([]);
  const [sacolaAberta, setSacolaAberta] = useState(false);

  useEffect(() => {
    let cancelado = false;
    async function carregarVitrine() {
      setCarregando(true);
      setErro('');
      setActiveFilter('Todos');
      setSearchQuery('');
      try {
        const dados = await api.obterVitrinePublica(slug);
        if (!cancelado) {
          setLoja(dados.loja);
          setProdutos(dados.produtos);
        }
      } catch (err) {
        if (!cancelado) {
          setErro(err instanceof Error ? err.message : 'Vitrine não encontrada.');
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }
    carregarVitrine();
    return () => {
      cancelado = true;
    };
  }, [slug]);

  const filtrosDisponiveis = useMemo(() => {
    const categoriasLoja = loja?.categorias || [];
    const categoriasProdutos = produtos.map((p) => p.categoria).filter(Boolean);
    const especificacoes = produtos
      .map((p) => (p.material || '').trim())
      .filter(Boolean);
    const ordenados = ['Todos', ...especificacoes, ...categoriasLoja, ...categoriasProdutos];
    return Array.from(new Set(ordenados));
  }, [loja?.categorias, produtos]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return produtos.filter((product) => {
      const especificacao = (product.material || '').trim();
      const matchesFilter =
        activeFilter === 'Todos' ||
        especificacao === activeFilter ||
        product.categoria === activeFilter;
      const matchesSearch =
        !query ||
        product.nome.toLowerCase().includes(query) ||
        product.categoria.toLowerCase().includes(query) ||
        especificacao.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [produtos, activeFilter, searchQuery]);

  const totalItems = sacola.reduce((acc, item) => acc + item.quantidade, 0);

  function handleAddToCart(product: Produto, tamanho?: number) {
    if (product.estoque <= 0) return;
    setSacola((atual) => {
      const unidadesNoCarrinho = atual
        .filter((item) => item.produto.id === product.id)
        .reduce((total, item) => total + item.quantidade, 0);
      if (unidadesNoCarrinho >= product.estoque) return atual;

      const existente = atual.find(
        (item) => item.produto.id === product.id && item.tamanho === tamanho
      );
      if (existente) {
        const novaQtd = Math.min(product.estoque, existente.quantidade + 1);
        return atual.map((i) =>
          i.produto.id === product.id && i.tamanho === tamanho
            ? { ...i, quantidade: novaQtd }
            : i
        );
      }
      return [...atual, { produto: product, quantidade: 1, tamanho }];
    });
    setSacolaAberta(true);
  }

  function handleUpdateQuantity(produtoId: number, quantidade: number, tamanho?: number) {
    if (quantidade <= 0) {
      setSacola((atual) =>
        atual.filter((item) => item.produto.id !== produtoId || item.tamanho !== tamanho)
      );
      return;
    }
    setSacola((atual) => {
      const itemAtual = atual.find(
        (item) => item.produto.id === produtoId && item.tamanho === tamanho
      );
      if (!itemAtual) return atual;

      const unidadesOutrasVariantes = atual
        .filter((item) => item.produto.id === produtoId && item.tamanho !== tamanho)
        .reduce((total, item) => total + item.quantidade, 0);
      const maxQuantidade = Math.max(0, itemAtual.produto.estoque - unidadesOutrasVariantes);
      if (maxQuantidade === 0) {
        return atual.filter(
          (item) => item.produto.id !== produtoId || item.tamanho !== tamanho
        );
      }

      return atual.map((item) =>
        item.produto.id === produtoId && item.tamanho === tamanho
          ? { ...item, quantidade: Math.min(maxQuantidade, quantidade) }
          : item
      );
    });
  }

  function handleRemoveItem(produtoId: number, tamanho?: number) {
    setSacola((atual) =>
      atual.filter((item) => item.produto.id !== produtoId || item.tamanho !== tamanho)
    );
  }

  async function handleRegistrarPrePedido(dados: { cliente: string; whatsapp: string }) {
    if (!loja) throw new Error('Loja indisponível.');
    const { venda } = await api.registrarPedidoPublico(loja.slug, {
      cliente: dados.cliente,
      whatsapp: dados.whatsapp,
      itens: sacola.map((i) => ({
        produto_id: i.produto.id,
        quantidade: i.quantidade,
        tamanho: i.tamanho,
      })),
    });
    setSacola([]);
    onPedidoConcluido();
    return venda;
  }

  const handleResetFilters = () => {
    setActiveFilter('Todos');
    setSearchQuery('');
  };

  if (carregando) {
    return (
      <div className="min-h-screen bg-onyx text-ink-primary flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.28em] text-ink-secondary">
          Carregando vitrine...
        </p>
      </div>
    );
  }

  if (erro || !loja) {
    return (
      <div className="min-h-screen bg-onyx text-ink-primary flex flex-col items-center justify-center p-6 text-center space-y-5">
        <div className="flex h-12 w-12 items-center justify-center border border-hairline bg-graphite text-silver">
          <Store className="h-5 w-5 stroke-[1.5]" />
        </div>
        <h1 className="font-serif text-3xl font-normal">Vitrine não encontrada</h1>
        <p className="max-w-md text-xs font-light leading-relaxed text-ink-secondary">
          Não encontramos uma loja publicada no endereço{' '}
          <span className="font-mono text-silver-light">/{slug}</span>.
        </p>
        <button
          type="button"
          onClick={() => navegar('/')}
          className="border border-hairline bg-graphite px-5 py-2.5 text-[11px] uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary"
        >
          Criar Nova Loja
        </button>
      </div>
    );
  }

  const variaveisTema = {
    '--cor-primaria': loja.cor_primaria,
    '--cor-secundaria': loja.cor_secundaria,
    '--cor-fundo': loja.cor_fundo,
    '--cor-texto': loja.cor_texto,
  } as CSSProperties;

  return (
    <div
      style={{
        ...variaveisTema,
        backgroundColor: 'var(--cor-fundo)',
        color: 'var(--cor-texto)',
      }}
      className="min-h-screen flex flex-col"
    >
      <VitrineHeader
        loja={loja}
        activeFilter={activeFilter}
        onSelectFilter={setActiveFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalItems={totalItems}
        onOpenCart={() => setSacolaAberta(true)}
      />

      <main className="flex-1">
        <HeroBanner loja={loja} />

        {/* Vitrine de Catálogo */}
        <section
          id="colecao"
          aria-labelledby="colecao-heading"
          className="scroll-mt-20 py-16 sm:py-24"
          style={{ backgroundColor: 'var(--cor-fundo)' }}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="mb-10 flex flex-col gap-3 sm:mb-12">
              {loja.secao_colecao_badge && (
                <span
                  className="text-[10px] font-normal uppercase tracking-[0.28em]"
                  style={{ color: 'var(--cor-secundaria)' }}
                >
                  {loja.secao_colecao_badge}
                </span>
              )}
              <h2
                id="colecao-heading"
                className="font-serif text-3xl font-normal tracking-tight sm:text-4xl"
                style={{ color: 'var(--cor-texto)' }}
              >
                {loja.secao_colecao_titulo || 'Nossa Coleção'}
              </h2>
            </div>

            <FilterBar
              filters={filtrosDisponiveis}
              activeFilter={activeFilter}
              onSelectFilter={setActiveFilter}
              resultCount={filteredProducts.length}
            />

            {filteredProducts.length > 0 ? (
              <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    quantityInCart={sacola
                      .filter((item) => item.produto.id === product.id)
                      .reduce((total, item) => total + item.quantidade, 0)}
                    onAdd={handleAddToCart}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-12 flex flex-col items-center justify-center border border-hairline bg-graphite px-6 py-20 text-center">
                <p className="font-serif text-xl text-ink-primary">
                  {produtos.length === 0
                    ? 'Catálogo em preparação'
                    : 'Nenhum item encontrado'}
                </p>
                <p className="mt-2 max-w-sm text-xs font-light leading-relaxed text-ink-secondary">
                  {produtos.length === 0
                    ? 'Esta loja ainda está cadastrando seus primeiros produtos no painel administrativo.'
                    : 'Não encontramos produtos correspondentes aos filtros ou termo buscado. Limpe os filtros para visualizar todo o catálogo.'}
                </p>
                {produtos.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-6 px-6 py-3 text-[11px] font-medium uppercase tracking-luxury transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--cor-primaria)',
                      color: 'var(--cor-fundo)',
                    }}
                  >
                    Ver Todo o Catálogo
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <TrustSection loja={loja} />
      </main>

      <VitrineFooter loja={loja} onAbrirLoginAdmin={() => navegar('/admin')} />

      <CartDrawer
        open={sacolaAberta}
        loja={loja}
        items={sacola}
        onClose={() => setSacolaAberta(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onRegistrarPrePedido={handleRegistrarPrePedido}
      />

      {/* Atalho discreto exibido SOMENTE quando o administrador já está logado */}
      {adminAutenticado && (
        <button
          type="button"
          onClick={() => navegar('/admin')}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 border border-hairline bg-graphite/95 px-4 py-2.5 text-[11px] uppercase tracking-luxury text-silver-light backdrop-blur-md transition-colors hover:border-silver hover:text-ink-primary shadow-xl"
        >
          <ArrowLeft className="h-3.5 w-3.5 stroke-[1.5]" />
          <span>Voltar ao Painel Admin</span>
        </button>
      )}
    </div>
  );
}
