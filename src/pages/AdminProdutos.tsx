import { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  formatarDataCurta,
  formatarMoeda,
  type Loja,
  type Produto,
} from '../types/loja';
import { ImagemJoia } from '../components/ImagemJoia';

interface AdminProdutosProps {
  loja: Loja | null;
  produtos: Produto[];
  carregando: boolean;
  buscaGlobal: string;
  onAbrirNovoProduto: () => void;
  onVisualizarProduto: (produto: Produto) => void;
  onEditarProduto: (produto: Produto) => void;
  onSolicitarExclusaoProduto: (produto: Produto) => void;
}

export function AdminProdutos({
  loja,
  produtos,
  carregando,
  buscaGlobal,
  onAbrirNovoProduto,
  onVisualizarProduto,
  onEditarProduto,
  onSolicitarExclusaoProduto,
}: AdminProdutosProps) {
  const [abaFiltro, setAbaFiltro] = useState<'todos' | 'ativos' | 'sem_estoque' | 'inativos'>(
    'todos'
  );
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');
  const [ordenacao, setOrdenacao] = useState<
    'recentes' | 'preco_desc' | 'preco_asc' | 'estoque_asc'
  >('recentes');

  const categoriasDisponiveis = useMemo(() => {
    const base = loja?.categorias || [];
    const dosProdutos = produtos.map((p) => p.categoria).filter(Boolean);
    return Array.from(new Set([...base, ...dosProdutos]));
  }, [loja?.categorias, produtos]);

  const produtosFiltrados = useMemo(() => {
    let lista = produtos.filter((p) => {
      if (abaFiltro === 'ativos' && !(p.ativo && p.estoque > 0)) return false;
      if (abaFiltro === 'sem_estoque' && p.estoque > 0) return false;
      if (abaFiltro === 'inativos' && p.ativo) return false;
      if (categoriaFiltro !== 'Todas' && p.categoria !== categoriaFiltro) return false;
      if (buscaGlobal.trim()) {
        const termo = buscaGlobal.toLowerCase();
        return (
          p.nome.toLowerCase().includes(termo) ||
          p.categoria.toLowerCase().includes(termo) ||
          String(p.id).includes(termo)
        );
      }
      return true;
    });

    if (ordenacao === 'preco_desc') {
      lista = lista.slice().sort((a, b) => b.preco - a.preco);
    } else if (ordenacao === 'preco_asc') {
      lista = lista.slice().sort((a, b) => a.preco - b.preco);
    } else if (ordenacao === 'estoque_asc') {
      lista = lista.slice().sort((a, b) => a.estoque - b.estoque);
    }
    return lista;
  }, [produtos, abaFiltro, categoriaFiltro, buscaGlobal, ordenacao]);

  const totalPecasEstoque = produtos.reduce((acc, p) => acc + p.estoque, 0);
  const valorCatalogo = produtos.reduce((acc, p) => acc + p.preco * p.estoque, 0);
  const contagemAtivos = produtos.filter((p) => p.ativo && p.estoque > 0).length;
  const contagemSemEstoque = produtos.filter((p) => p.estoque === 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-[10px] uppercase tracking-[0.28em] text-silver">
            Catálogo &amp; Inventário
          </span>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight text-ink-primary">
            Produtos &amp; Estoque
          </h1>
        </div>

        <button
          type="button"
          onClick={onAbrirNovoProduto}
          className="inline-flex items-center gap-1.5 self-start bg-silver-light px-5 py-2.5 text-[11px] font-semibold uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2]" />
          <span>Novo Produto</span>
        </button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-3">
        <div className="bg-graphite p-5">
          <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
            Itens cadastrados
          </p>
          <p className="mt-2 font-mono text-xl font-medium tabular-nums text-ink-primary">
            {produtos.length}{' '}
            <span className="font-sans text-xs font-light text-ink-secondary">
              ({contagemAtivos} ativas · {contagemSemEstoque} esgotadas)
            </span>
          </p>
        </div>

        <div className="bg-graphite p-5">
          <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
            Unidades em estoque
          </p>
          <p className="mt-2 font-mono text-xl font-medium tabular-nums text-ink-primary">
            {totalPecasEstoque} un.
          </p>
        </div>

        <div className="bg-graphite p-5">
          <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
            Valor imobilizado
          </p>
          <p className="mt-2 font-mono text-xl font-medium tabular-nums text-ink-primary">
            {formatarMoeda(valorCatalogo)}
          </p>
        </div>
      </div>

      {/* Tabela */}
      <section className="overflow-hidden border border-hairline bg-graphite">
        <div className="flex flex-col justify-between gap-4 border-b border-hairline p-5 lg:flex-row lg:items-center">
          <div className="inline-flex max-w-full items-center gap-1.5 self-start overflow-x-auto">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'ativos', label: 'Ativos' },
                { id: 'sem_estoque', label: 'Sem Estoque' },
                { id: 'inativos', label: 'Inativos' },
              ] as const
            ).map((aba) => (
              <button
                key={aba.id}
                type="button"
                onClick={() => setAbaFiltro(aba.id)}
                className={`border px-3 py-1.5 text-[10px] uppercase tracking-luxury transition-colors whitespace-nowrap shrink-0 ${
                  abaFiltro === aba.id
                    ? 'border-silver-light bg-silver-light font-medium text-onyx'
                    : 'border-hairline bg-onyx text-ink-secondary hover:border-silver/60 hover:text-ink-primary'
                }`}
              >
                {aba.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 border border-hairline bg-onyx px-3 py-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.5] text-silver" />
              <select
                aria-label="Filtrar por categoria"
                value={categoriaFiltro}
                onChange={(e) => setCategoriaFiltro(e.target.value)}
                className="cursor-pointer bg-transparent text-xs text-ink-primary focus:outline-none"
              >
                <option value="Todas" className="bg-graphite">
                  Todas as categorias
                </option>
                {categoriasDisponiveis.map((cat) => (
                  <option key={cat} value={cat} className="bg-graphite">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Ordenar produtos"
              value={ordenacao}
              onChange={(e) =>
                setOrdenacao(
                  e.target.value as 'recentes' | 'preco_desc' | 'preco_asc' | 'estoque_asc'
                )
              }
              className="cursor-pointer border border-hairline bg-onyx px-3 py-1.5 text-xs text-ink-primary focus:outline-none"
            >
              <option value="recentes" className="bg-graphite">
                Mais recentes
              </option>
              <option value="preco_desc" className="bg-graphite">
                Maior preço
              </option>
              <option value="preco_asc" className="bg-graphite">
                Menor preço
              </option>
              <option value="estoque_asc" className="bg-graphite">
                Menor estoque
              </option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {carregando && produtos.length === 0 ? (
            <div className="space-y-3 p-8 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 bg-onyx" />
              ))}
            </div>
          ) : produtosFiltrados.length === 0 ? (
            <div className="space-y-4 p-12 text-center">
              <p className="font-serif text-lg text-ink-primary">
                Nenhum produto corresponde aos critérios selecionados
              </p>
              <button
                type="button"
                onClick={() => {
                  setAbaFiltro('todos');
                  setCategoriaFiltro('Todas');
                }}
                className="border border-hairline bg-onyx px-4 py-2 text-[11px] uppercase tracking-luxury text-ink-primary hover:border-silver"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                  <th className="py-3.5 pl-6 pr-3">Produto</th>
                  <th className="px-3 py-3.5">Categoria</th>
                  <th className="px-3 py-3.5 text-right">Preço</th>
                  <th className="px-3 py-3.5 text-right">Estoque</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5">Cadastro</th>
                  <th className="py-3.5 pl-3 pr-6 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {produtosFiltrados.map((produto) => {
                  const statusLabel =
                    produto.estoque === 0
                      ? { texto: 'Sem Estoque', classe: 'text-red-400' }
                      : !produto.ativo
                        ? { texto: 'Inativo', classe: 'text-ink-secondary' }
                        : produto.estoque <= 5
                          ? { texto: 'Estoque Baixo', classe: 'text-champagne' }
                          : { texto: 'Ativo', classe: 'text-emerald-400' };

                  return (
                    <tr key={produto.id} className="transition-colors hover:bg-onyx/60">
                      <td className="py-3.5 pl-6 pr-3">
                        <div className="flex min-w-[220px] items-center gap-3">
                          <ImagemJoia
                            src={produto.imagem}
                            alt={produto.nome}
                            className="h-12 w-10 shrink-0 border border-hairline"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[260px] truncate font-serif text-base font-normal text-ink-primary">
                              {produto.nome}
                            </p>
                            <p className="font-mono text-[10px] text-ink-secondary">
                              {produto.material ? `${produto.material} · ` : ''}#{produto.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs font-light text-ink-secondary">
                        {produto.categoria}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono text-xs tabular-nums text-ink-primary">
                        {formatarMoeda(produto.preco)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono text-xs tabular-nums text-silver">
                        {produto.estoque} un.
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <span className={`text-[11px] font-medium ${statusLabel.classe}`}>
                          {statusLabel.texto}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs tabular-nums text-ink-secondary">
                        {formatarDataCurta(produto.criado_em)}
                      </td>
                      <td className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onVisualizarProduto(produto)}
                            aria-label={`Visualizar ${produto.nome}`}
                            className="p-2 text-ink-secondary transition-colors hover:text-ink-primary"
                          >
                            <Eye className="h-4 w-4 stroke-[1.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditarProduto(produto)}
                            aria-label={`Editar ${produto.nome}`}
                            className="p-2 text-ink-secondary transition-colors hover:text-ink-primary"
                          >
                            <Pencil className="h-4 w-4 stroke-[1.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSolicitarExclusaoProduto(produto)}
                            aria-label={`Excluir ${produto.nome}`}
                            className="p-2 text-ink-secondary transition-colors hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4 stroke-[1.5]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
