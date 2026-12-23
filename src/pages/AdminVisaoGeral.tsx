import { useState } from 'react';
import { AlertTriangle, ArrowRight, Eye, Palette, Pencil, Trash2 } from 'lucide-react';
import {
  formatarMoeda,
  type Produto,
  type ResumoDashboard,
  type StatusVenda,
} from '../types/loja';
import { ImagemJoia } from '../components/ImagemJoia';
import { GraficoDesempenho } from '../components/GraficoDesempenho';

interface AdminVisaoGeralProps {
  resumo: ResumoDashboard | null;
  produtos: Produto[];
  carregando: boolean;
  buscaGlobal: string;
  navegar: (caminho: string) => void;
  onVisualizarProduto: (produto: Produto) => void;
  onEditarProduto: (produto: Produto) => void;
  onSolicitarExclusaoProduto: (produto: Produto) => void;
  onAbrirNovoProduto: () => void;
}

const LABELS_STATUS_VENDA: Record<StatusVenda, { texto: string; classe: string }> = {
  pendente: { texto: 'Pendente (WhatsApp)', classe: 'text-champagne' },
  pago: { texto: 'Pago', classe: 'text-emerald-400' },
  enviado: { texto: 'Enviado', classe: 'text-silver-light' },
  cancelado: { texto: 'Cancelado', classe: 'text-red-400' },
};

export function AdminVisaoGeral({
  resumo,
  produtos,
  carregando,
  buscaGlobal,
  navegar,
  onVisualizarProduto,
  onEditarProduto,
  onSolicitarExclusaoProduto,
  onAbrirNovoProduto,
}: AdminVisaoGeralProps) {
  const [abaFiltro, setAbaFiltro] = useState<'todos' | 'ativos' | 'sem_estoque'>('todos');

  const produtosFiltrados = produtos.filter((p) => {
    if (abaFiltro === 'ativos' && !(p.ativo && p.estoque > 0)) return false;
    if (abaFiltro === 'sem_estoque' && p.estoque > 0) return false;
    if (buscaGlobal.trim()) {
      const termo = buscaGlobal.toLowerCase();
      return (
        p.nome.toLowerCase().includes(termo) || p.categoria.toLowerCase().includes(termo)
      );
    }
    return true;
  });

  if (carregando && !resumo) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-graphite" />
          ))}
        </div>
        <div className="h-96 border border-hairline bg-graphite" />
      </div>
    );
  }

  const kpis = resumo?.kpis || {
    faturamentoTotal: 0,
    pedidosRealizados: 0,
    ticketMedio: 0,
    estoqueBaixo: 0,
  };

  const loja = resumo?.loja;

  const coresLoja = [
    { nome: 'Cor Primária', hex: loja?.cor_primaria || '#E5E5E5' },
    { nome: 'Cor Secundária', hex: loja?.cor_secundaria || '#C0C0C0' },
    { nome: 'Fundo Vitrine', hex: loja?.cor_fundo || '#0A0A0A' },
    { nome: 'Texto Vitrine', hex: loja?.cor_texto || '#F2F2F2' },
  ];

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <span className="text-[10px] uppercase tracking-[0.28em] text-silver">
            Painel Executivo
          </span>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight text-ink-primary">
            Visão Geral
          </h1>
        </div>
        <p className="font-mono text-xs text-ink-secondary">
          Vitrine pública: /{loja?.slug || 'gabypratas'}
        </p>
      </div>

      {/* 4 KPIs em Grade Arquitetônica GabyPratas */}
      <section
        aria-label="Indicadores principais"
        className="grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="bg-graphite p-6">
          <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
            Faturamento Confirmado
          </p>
          <p className="mt-3 font-mono text-2xl font-medium tabular-nums text-ink-primary">
            {formatarMoeda(kpis.faturamentoTotal)}
          </p>
          <p className="mt-2 text-xs font-light text-ink-secondary">
            Pagos e enviados nos últimos {resumo?.periodo || 30} dias
          </p>
        </div>

        <div className="bg-graphite p-6">
          <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
            Pedidos Confirmados
          </p>
          <p className="mt-3 font-mono text-2xl font-medium tabular-nums text-ink-primary">
            {kpis.pedidosRealizados}
          </p>
          <p className="mt-2 text-xs font-light text-ink-secondary">
            {resumo?.alertas.pedidosPendentes.length || 0} aguardando baixa via WhatsApp
          </p>
        </div>

        <div className="bg-graphite p-6">
          <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
            Ticket Médio
          </p>
          <p className="mt-3 font-mono text-2xl font-medium tabular-nums text-ink-primary">
            {formatarMoeda(kpis.ticketMedio)}
          </p>
          <p className="mt-2 text-xs font-light text-ink-secondary">
            Média por venda fechada
          </p>
        </div>

        <div className="bg-graphite p-6">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-luxury text-champagne">
              Estoque Baixo
            </p>
            <AlertTriangle className="h-4 w-4 stroke-[1.5] text-champagne" />
          </div>
          <p className="mt-3 font-mono text-2xl font-medium tabular-nums text-champagne">
            {kpis.estoqueBaixo}{' '}
            <span className="font-sans text-xs font-light text-ink-secondary">
              {kpis.estoqueBaixo === 1 ? 'item' : 'itens'}
            </span>
          </p>
          <p className="mt-2 text-xs font-light text-ink-secondary">
            Com 5 ou menos unidades em estoque
          </p>
        </div>
      </section>

      {/* Grade Principal */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Tabela CRUD de Produtos */}
        <section className="overflow-hidden border border-hairline bg-graphite xl:col-span-8">
          <div className="flex flex-col justify-between gap-4 border-b border-hairline p-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="font-serif text-xl font-normal text-ink-primary">
                Gerenciamento de Produtos
              </h2>
              <p className="mt-0.5 text-xs font-light text-ink-secondary">
                {produtosFiltrados.length} de {produtos.length} itens exibidos
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 self-start sm:self-auto">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'ativos', label: 'Ativos' },
                  { id: 'sem_estoque', label: 'Sem Estoque' },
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
          </div>

          <div className="overflow-x-auto">
            {produtosFiltrados.length === 0 ? (
              <div className="space-y-4 p-10 text-center">
                <p className="font-serif text-lg text-ink-primary">
                  Nenhum produto encontrado para o filtro atual
                </p>
                <button
                  type="button"
                  onClick={onAbrirNovoProduto}
                  className="bg-silver-light px-5 py-2.5 text-[11px] font-medium uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary"
                >
                  Cadastrar Produto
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
                            ? { texto: 'Baixo', classe: 'text-champagne' }
                            : { texto: 'Ativo', classe: 'text-emerald-400' };

                    return (
                      <tr key={produto.id} className="transition-colors hover:bg-onyx/60">
                        <td className="py-3.5 pl-6 pr-3">
                          <div className="flex min-w-[200px] items-center gap-3">
                            <ImagemJoia
                              src={produto.imagem}
                              alt={produto.nome}
                              className="h-11 w-10 shrink-0 border border-hairline"
                            />
                            <span className="max-w-[230px] truncate font-serif text-base font-normal text-ink-primary">
                              {produto.nome}
                            </span>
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
                        <td className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onVisualizarProduto(produto)}
                              aria-label={`Visualizar ${produto.nome}`}
                              className="p-2 text-ink-secondary transition-colors hover:text-ink-primary"
                            >
                              <Eye className="h-3.5 w-3.5 stroke-[1.5]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditarProduto(produto)}
                              aria-label={`Editar ${produto.nome}`}
                              className="p-2 text-ink-secondary transition-colors hover:text-ink-primary"
                            >
                              <Pencil className="h-3.5 w-3.5 stroke-[1.5]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onSolicitarExclusaoProduto(produto)}
                              aria-label={`Excluir ${produto.nome}`}
                              className="p-2 text-ink-secondary transition-colors hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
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

          <div className="flex items-center justify-between border-t border-hairline px-6 py-3.5">
            <span className="text-xs font-light text-ink-secondary">
              Sincronizado com /{loja?.slug || 'gabypratas'}
            </span>
            <button
              type="button"
              onClick={() => navegar('/admin/produtos')}
              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-luxury text-silver-light transition-colors hover:text-ink-primary whitespace-nowrap shrink-0"
            >
              <span>Ver catálogo completo</span>
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
            </button>
          </div>
        </section>

        {/* Coluna Lateral Direita */}
        <div className="space-y-6 xl:col-span-4">
          {/* Vendas Recentes */}
          <section className="overflow-hidden border border-hairline bg-graphite">
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <h2 className="font-serif text-lg font-normal text-ink-primary">
                Vendas Recentes
              </h2>
              <button
                type="button"
                onClick={() => navegar('/admin/vendas')}
                className="text-[10px] uppercase tracking-luxury text-ink-secondary transition-colors hover:text-ink-primary whitespace-nowrap shrink-0"
              >
                Ver todos
              </button>
            </div>

            <div className="divide-y divide-hairline">
              {!resumo?.vendasRecentes.length ? (
                <p className="p-5 text-xs font-light text-ink-secondary">
                  Nenhum pedido registrado neste período.
                </p>
              ) : (
                resumo.vendasRecentes.map((venda) => {
                  const statusInfo = LABELS_STATUS_VENDA[venda.status];
                  const itemPrincipal = venda.itens[0];
                  const produtoPrincipal = itemPrincipal
                    ? `${itemPrincipal.produto_nome}${
                        itemPrincipal.tamanho ? ` · Nº ${itemPrincipal.tamanho}` : ''
                      }`
                    : 'Pedido personalizado';
                  const extras =
                    venda.itens.length > 1 ? ` +${venda.itens.length - 1}` : '';

                  return (
                    <div
                      key={venda.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-onyx/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink-primary">
                          {venda.cliente}
                        </p>
                        <p className="mt-0.5 truncate text-xs font-light text-ink-secondary">
                          {produtoPrincipal}
                          {extras}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-xs font-medium tabular-nums text-ink-primary">
                          {formatarMoeda(venda.total)}
                        </p>
                        <p className={`mt-0.5 text-[11px] ${statusInfo.classe}`}>
                          {statusInfo.texto}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Customização da Loja */}
          <section className="space-y-4 border border-hairline bg-graphite p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-normal text-ink-primary">
                  Customização da Loja
                </h2>
                <p className="mt-0.5 text-xs font-light text-ink-secondary">
                  Paleta ativa na vitrine pública
                </p>
              </div>
              <Palette className="h-4 w-4 stroke-[1.5] text-silver" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {coresLoja.map((cor) => (
                <div
                  key={cor.nome}
                  className="flex items-center gap-2.5 border border-hairline bg-onyx p-2.5"
                >
                  <span
                    className="h-6 w-6 shrink-0 border border-hairline"
                    style={{ backgroundColor: cor.hex }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[10px] text-ink-secondary">{cor.nome}</p>
                    <p className="font-mono text-xs uppercase text-ink-primary">{cor.hex}</p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navegar('/admin/aparencia')}
              className="flex w-full items-center justify-center gap-2 border border-hairline bg-onyx px-4 py-2.5 text-[11px] uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary"
            >
              <span>Editar Aparência &amp; Tema</span>
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
            </button>
          </section>
        </div>
      </div>

      {/* Gráfico de Desempenho */}
      <GraficoDesempenho
        serie={resumo?.serieGrafico || []}
        periodo={resumo?.periodo || 30}
      />
    </div>
  );
}
