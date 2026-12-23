import { useMemo, useState, type FormEvent } from 'react';
import { Check, MessageCircle, Plus, Trash2, X } from 'lucide-react';
import {
  formatarDataHora,
  formatarMoeda,
  formatarWhatsAppExibicao,
  type Produto,
  type StatusVenda,
  type Venda,
} from '../types/loja';
import { ConfirmarExclusaoModal } from '../components/ProdutoModal';

interface AdminVendasProps {
  vendas: Venda[];
  produtos: Produto[];
  carregando: boolean;
  buscaGlobal: string;
  onAtualizarStatus: (id: number, status: StatusVenda) => Promise<void>;
  onCriarVenda: (dados: {
    cliente: string;
    whatsapp: string;
    status: StatusVenda;
    itens: { produto_id: number; quantidade: number }[];
  }) => Promise<void>;
  onExcluirVenda: (id: number) => Promise<void>;
}

const OPCOES_STATUS: { valor: StatusVenda; label: string; classe: string }[] = [
  {
    valor: 'pendente',
    label: 'Pendente',
    classe: 'text-champagne border-champagne/40 bg-champagne/10',
  },
  {
    valor: 'pago',
    label: 'Pago',
    classe: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  },
  {
    valor: 'enviado',
    label: 'Enviado',
    classe: 'text-silver-light border-silver/40 bg-silver/10',
  },
  {
    valor: 'cancelado',
    label: 'Cancelado',
    classe: 'text-red-400 border-red-500/40 bg-red-500/10',
  },
];

export function AdminVendas({
  vendas,
  produtos,
  carregando,
  buscaGlobal,
  onAtualizarStatus,
  onCriarVenda,
  onExcluirVenda,
}: AdminVendasProps) {
  const [statusFiltro, setStatusFiltro] = useState<'todos' | StatusVenda>('todos');
  const [atualizandoId, setAtualizandoId] = useState<number | null>(null);
  const [vendaParaExcluir, setVendaParaExcluir] = useState<Venda | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [cliente, setCliente] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [statusInicial, setStatusInicial] = useState<StatusVenda>('pendente');
  const [produtoSelecionadoId, setProdutoSelecionadoId] = useState<number>(
    produtos[0]?.id || 1
  );
  const [quantidade, setQuantidade] = useState(1);
  const [salvandoNovo, setSalvandoNovo] = useState(false);
  const [erroNovo, setErroNovo] = useState('');

  const vendasFiltradas = useMemo(() => {
    return vendas.filter((v) => {
      if (statusFiltro !== 'todos' && v.status !== statusFiltro) return false;
      if (buscaGlobal.trim()) {
        const termo = buscaGlobal.toLowerCase();
        return (
          v.cliente.toLowerCase().includes(termo) ||
          String(v.id).includes(termo) ||
          v.whatsapp.toLowerCase().includes(termo) ||
          v.itens.some((i) => i.produto_nome.toLowerCase().includes(termo))
        );
      }
      return true;
    });
  }, [vendas, statusFiltro, buscaGlobal]);

  const totais = useMemo(() => {
    const porStatus = {
      pendente: vendas.filter((v) => v.status === 'pendente').length,
      pago: vendas.filter((v) => v.status === 'pago').length,
      enviado: vendas.filter((v) => v.status === 'enviado').length,
      cancelado: vendas.filter((v) => v.status === 'cancelado').length,
    };
    const receitaConfirmada = vendas
      .filter((v) => v.status === 'pago' || v.status === 'enviado')
      .reduce((acc, v) => acc + v.total, 0);
    return { porStatus, receitaConfirmada };
  }, [vendas]);

  async function handleMudarStatus(id: number, novoStatus: StatusVenda) {
    setAtualizandoId(id);
    try {
      await onAtualizarStatus(id, novoStatus);
    } finally {
      setAtualizandoId(null);
    }
  }

  async function handleConfirmarExclusao() {
    if (!vendaParaExcluir) return;
    setExcluindo(true);
    try {
      await onExcluirVenda(vendaParaExcluir.id);
      setVendaParaExcluir(null);
    } finally {
      setExcluindo(false);
    }
  }

  async function handleRegistrarPedido(e: FormEvent) {
    e.preventDefault();
    setErroNovo('');
    if (cliente.trim().length < 2) {
      setErroNovo('Informe o nome do cliente.');
      return;
    }
    const prod = produtos.find((p) => p.id === Number(produtoSelecionadoId));
    if (!prod) {
      setErroNovo('Selecione um produto válido.');
      return;
    }

    setSalvandoNovo(true);
    try {
      await onCriarVenda({
        cliente: cliente.trim(),
        whatsapp: whatsapp.trim(),
        status: statusInicial,
        itens: [{ produto_id: prod.id, quantidade: Math.max(1, quantidade) }],
      });
      setModalNovoAberto(false);
      setCliente('');
      setWhatsapp('');
      setQuantidade(1);
    } catch (err) {
      setErroNovo(err instanceof Error ? err.message : 'Erro ao registrar pedido.');
    } finally {
      setSalvandoNovo(false);
    }
  }

  const produtoAtualModal = produtos.find((p) => p.id === Number(produtoSelecionadoId));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-[10px] uppercase tracking-[0.28em] text-silver">
            Fluxo WhatsApp &amp; Baixa Automática
          </span>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight text-ink-primary">
            Vendas &amp; Pedidos
          </h1>
          <p className="mt-1 text-xs font-light text-ink-secondary">
            Pedidos da vitrine chegam como pendentes sem travar estoque. Ao confirmar como{' '}
            <strong className="font-medium text-ink-primary">Pago</strong>, a baixa no estoque
            acontece automaticamente.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (produtos[0]) setProdutoSelecionadoId(produtos[0].id);
            setErroNovo('');
            setModalNovoAberto(true);
          }}
          className="inline-flex items-center gap-1.5 self-start bg-silver-light px-5 py-2.5 text-[11px] font-semibold uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2]" />
          <span>Pedido Manual</span>
        </button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 gap-px border border-hairline bg-hairline lg:grid-cols-4">
        <div className="bg-graphite p-5">
          <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
            Receita confirmada
          </p>
          <p className="mt-2 font-mono text-xl font-medium tabular-nums text-ink-primary">
            {formatarMoeda(totais.receitaConfirmada)}
          </p>
        </div>
        <div className="bg-graphite p-5">
          <p className="text-[10px] uppercase tracking-luxury text-champagne">
            Pendentes (WhatsApp)
          </p>
          <p className="mt-2 font-mono text-xl font-medium tabular-nums text-champagne">
            {totais.porStatus.pendente}
          </p>
        </div>
        <div className="bg-graphite p-5">
          <p className="text-[10px] uppercase tracking-luxury text-emerald-400">Pagos</p>
          <p className="mt-2 font-mono text-xl font-medium tabular-nums text-emerald-300">
            {totais.porStatus.pago}
          </p>
        </div>
        <div className="bg-graphite p-5">
          <p className="text-[10px] uppercase tracking-luxury text-silver">Enviados</p>
          <p className="mt-2 font-mono text-xl font-medium tabular-nums text-silver-light">
            {totais.porStatus.enviado}
          </p>
        </div>
      </div>

      {/* Tabela */}
      <section className="overflow-hidden border border-hairline bg-graphite">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline p-5">
          <div className="inline-flex max-w-full items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'pendente', label: 'Pendentes' },
                { id: 'pago', label: 'Pagos' },
                { id: 'enviado', label: 'Enviados' },
                { id: 'cancelado', label: 'Cancelados' },
              ] as const
            ).map((aba) => (
              <button
                key={aba.id}
                type="button"
                onClick={() => setStatusFiltro(aba.id)}
                className={`border px-3 py-1.5 text-[10px] uppercase tracking-luxury transition-colors whitespace-nowrap shrink-0 ${
                  statusFiltro === aba.id
                    ? 'border-silver-light bg-silver-light font-medium text-onyx'
                    : 'border-hairline bg-onyx text-ink-secondary hover:border-silver/60 hover:text-ink-primary'
                }`}
              >
                {aba.label}
              </button>
            ))}
          </div>

          <p className="font-mono text-xs tabular-nums text-ink-secondary">
            {vendasFiltradas.length} pedido{vendasFiltradas.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="overflow-x-auto">
          {carregando && vendas.length === 0 ? (
            <div className="space-y-3 p-8 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-onyx" />
              ))}
            </div>
          ) : vendasFiltradas.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-serif text-lg text-ink-primary">
                Nenhum pedido encontrado para este filtro
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                  <th className="py-3.5 pl-6 pr-3">Pedido</th>
                  <th className="px-3 py-3.5">Cliente &amp; WhatsApp</th>
                  <th className="px-3 py-3.5">Peças</th>
                  <th className="px-3 py-3.5 text-right">Total</th>
                  <th className="px-3 py-3.5">Status &amp; Estoque</th>
                  <th className="py-3.5 pl-3 pr-6 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {vendasFiltradas.map((venda) => {
                  const estiloAtual =
                    OPCOES_STATUS.find((o) => o.valor === venda.status)?.classe ||
                    'text-silver border-hairline bg-onyx';
                  const digitosWa = venda.whatsapp.replace(/\D/g, '');
                  const ocupado = atualizandoId === venda.id;

                  return (
                    <tr
                      key={venda.id}
                      className="align-top transition-colors hover:bg-onyx/60"
                    >
                      <td className="whitespace-nowrap py-4 pl-6 pr-3">
                        <p className="font-mono text-xs font-medium tabular-nums text-ink-primary">
                          #{venda.id}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-secondary">
                          {formatarDataHora(venda.criado_em)}
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        <p className="text-sm font-medium text-ink-primary">{venda.cliente}</p>
                        <div className="mt-0.5 flex items-center gap-2">
                          <span className="font-mono text-xs text-ink-secondary">
                            {formatarWhatsAppExibicao(venda.whatsapp)}
                          </span>
                          {digitosWa.length >= 10 && (
                            <a
                              href={`https://wa.me/${digitosWa}?text=${encodeURIComponent(
                                `Olá ${venda.cliente}, sobre seu pedido #${venda.id} na nossa loja.`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Conversar no WhatsApp"
                              className="text-ink-secondary transition-colors hover:text-emerald-400"
                            >
                              <MessageCircle className="h-3.5 w-3.5 stroke-[1.5]" />
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        <div className="max-w-xs space-y-1">
                          {venda.itens.map((item) => (
                            <p
                              key={item.id}
                              className="text-xs font-light leading-snug text-ink-primary"
                            >
                              <span className="font-mono text-ink-secondary">
                                {item.quantidade}x
                              </span>{' '}
                              {item.produto_nome}
                              {item.tamanho ? ` · Nº ${item.tamanho}` : ''}
                            </p>
                          ))}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-right font-mono text-sm font-medium tabular-nums text-ink-primary">
                        {formatarMoeda(venda.total)}
                      </td>

                      <td className="whitespace-nowrap px-3 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <select
                            aria-label={`Status do pedido #${venda.id}`}
                            value={venda.status}
                            disabled={ocupado}
                            onChange={(e) =>
                              handleMudarStatus(venda.id, e.target.value as StatusVenda)
                            }
                            className={`cursor-pointer border px-2.5 py-1.5 text-[11px] uppercase tracking-wider transition-colors focus:outline-none disabled:opacity-50 ${estiloAtual}`}
                          >
                            {OPCOES_STATUS.map((op) => (
                              <option
                                key={op.valor}
                                value={op.valor}
                                className="bg-graphite text-ink-primary"
                              >
                                {op.label}
                              </option>
                            ))}
                          </select>
                          <span className="text-[10px] font-light text-ink-secondary">
                            {venda.estoque_baixado
                              ? 'Baixa no estoque aplicada'
                              : 'Sem baixa no estoque'}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          {venda.status === 'pendente' && (
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => handleMudarStatus(venda.id, 'pago')}
                              className="inline-flex items-center gap-1 bg-silver-light px-3 py-1.5 text-[10px] font-semibold uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary disabled:opacity-50"
                            >
                              <Check className="h-3 w-3 stroke-[2]" />
                              <span>Dar Baixa</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setVendaParaExcluir(venda)}
                            aria-label={`Excluir pedido #${venda.id}`}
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

      {/* Modal de Novo Pedido Manual */}
      {modalNovoAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md border border-hairline bg-graphite shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
              <h2 className="font-serif text-xl font-normal text-ink-primary">
                Registrar Pedido Manual
              </h2>
              <button
                type="button"
                onClick={() => setModalNovoAberto(false)}
                className="inline-flex h-8 w-8 items-center justify-center border border-hairline text-ink-secondary hover:border-silver hover:text-ink-primary"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <form onSubmit={handleRegistrarPedido} className="space-y-4 p-6">
              {erroNovo && (
                <div className="border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  {erroNovo}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                  Nome do cliente
                </label>
                <input
                  type="text"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder="Ex.: Rafaela Souza"
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                  WhatsApp (com DDD)
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="5511999990000"
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 font-mono text-sm text-ink-primary focus:border-silver focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                  Peça comprada
                </label>
                <select
                  value={produtoSelecionadoId}
                  onChange={(e) => setProdutoSelecionadoId(Number(e.target.value))}
                  className="w-full border border-hairline bg-onyx px-3 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                >
                  {produtos.map((p) => (
                    <option key={p.id} value={p.id} className="bg-graphite">
                      {p.nome} — {formatarMoeda(p.preco)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Quantidade
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={quantidade}
                    onChange={(e) => setQuantidade(Math.max(1, Number(e.target.value)))}
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 font-mono text-sm tabular-nums text-ink-primary focus:border-silver focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Status inicial
                  </label>
                  <select
                    value={statusInicial}
                    onChange={(e) => setStatusInicial(e.target.value as StatusVenda)}
                    className="w-full border border-hairline bg-onyx px-3 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                  >
                    {OPCOES_STATUS.map((op) => (
                      <option key={op.valor} value={op.valor} className="bg-graphite">
                        {op.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {produtoAtualModal && (
                <div className="flex items-center justify-between border border-hairline bg-onyx px-4 py-3">
                  <span className="text-[11px] uppercase tracking-luxury text-ink-secondary">
                    Total
                  </span>
                  <span className="font-mono text-sm font-medium tabular-nums text-ink-primary">
                    {formatarMoeda(produtoAtualModal.preco * quantidade)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovoAberto(false)}
                  className="border border-hairline px-4 py-2 text-[11px] uppercase tracking-luxury text-ink-secondary hover:border-silver hover:text-ink-primary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoNovo}
                  className="bg-silver-light px-5 py-2 text-[11px] font-semibold uppercase tracking-luxury text-onyx hover:bg-ink-primary disabled:opacity-50"
                >
                  {salvandoNovo ? 'Registrando...' : 'Criar Pedido'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {vendaParaExcluir && (
        <ConfirmarExclusaoModal
          titulo={`Excluir pedido #${vendaParaExcluir.id}?`}
          descricao={`O pedido de ${vendaParaExcluir.cliente} no valor de ${formatarMoeda(
            vendaParaExcluir.total
          )} será removido permanentemente do histórico.`}
          excluindo={excluindo}
          onCancelar={() => setVendaParaExcluir(null)}
          onConfirmar={handleConfirmarExclusao}
        />
      )}
    </div>
  );
}
