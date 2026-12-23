import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Calendar,
  ChevronDown,
  Copy,
  Clock,
  Gem,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Menu,
  Palette,
  Plus,
  Search,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import {
  formatarMoeda,
  type Loja,
  type ResumoDashboard,
  type ToastMensagem,
  type UsuarioAdmin,
} from '../types/loja';

interface AdminLayoutProps {
  rotaAtual: string;
  navegar: (caminho: string) => void;
  loja: Loja | null;
  usuario: UsuarioAdmin | null;
  alertas: ResumoDashboard['alertas'] | null;
  buscaGlobal: string;
  onBuscaGlobalChange: (valor: string) => void;
  periodo: number;
  onPeriodoChange: (dias: number) => void;
  onAbrirNovoProduto: () => void;
  onCriarOutraLoja: () => void;
  onSair: () => void;
  toasts: ToastMensagem[];
  children: ReactNode;
}

const ITENS_MENU = [
  { rota: '/admin', label: 'Visão Geral', icone: LayoutDashboard },
  { rota: '/admin/produtos', label: 'Produtos', icone: Gem },
  { rota: '/admin/vendas', label: 'Vendas & Pedidos', icone: ShoppingBag },
  { rota: '/admin/aparencia', label: 'Aparência & Tema', icone: Palette },
];

export function AdminLayout({
  rotaAtual,
  navegar,
  loja,
  usuario,
  alertas,
  buscaGlobal,
  onBuscaGlobalChange,
  periodo,
  onPeriodoChange,
  onAbrirNovoProduto,
  onCriarOutraLoja,
  onSair,
  toasts,
  children,
}: AdminLayoutProps) {
  const [sidebarAbertaMobile, setSidebarAbertaMobile] = useState(false);
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false);
  const [seletorLojaAberto, setSeletorLojaAberto] = useState(false);
  const [feedbackCompartilhamento, setFeedbackCompartilhamento] = useState('');

  const refNotif = useRef<HTMLDivElement>(null);
  const refSeletor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function fecharFora(e: MouseEvent) {
      if (refNotif.current && !refNotif.current.contains(e.target as Node)) {
        setNotificacoesAbertas(false);
      }
      if (refSeletor.current && !refSeletor.current.contains(e.target as Node)) {
        setSeletorLojaAberto(false);
      }
    }
    document.addEventListener('mousedown', fecharFora);
    return () => document.removeEventListener('mousedown', fecharFora);
  }, []);

  const totalAlertas =
    (alertas?.estoqueBaixo.length || 0) + (alertas?.pedidosPendentes.length || 0);

  const nomeLoja = loja?.nome || 'Minha Loja';
  const slugLoja = loja?.slug || '';
  const urlVitrine = slugLoja
    ? new URL(`/${encodeURIComponent(slugLoja)}`, window.location.origin).toString()
    : '';

  async function copiarLinkVitrine() {
    try {
      await navigator.clipboard.writeText(urlVitrine);
      setFeedbackCompartilhamento('Link copiado com sucesso.');
    } catch {
      setFeedbackCompartilhamento('Não foi possível copiar. Selecione o endereço e copie manualmente.');
    }
  }

  const conteudoSidebar = (
    <div className="flex h-full flex-col border-r border-hairline bg-graphite">
      {/* Marca */}
      <div className="flex h-16 items-center justify-between border-b border-hairline px-5 sm:h-20">
        <button
          type="button"
          onClick={() => {
            navegar('/admin');
            setSidebarAbertaMobile(false);
          }}
          className="flex min-w-0 items-center gap-3 text-left"
        >
          {loja?.logo_url ? (
            <img
              src={loja.logo_url}
              alt={nomeLoja}
              referrerPolicy="no-referrer"
              className="h-8 w-8 shrink-0 border border-hairline object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-hairline bg-onyx text-silver">
              <Gem className="h-4 w-4 stroke-[1.5]" />
            </div>
          )}
          <div className="min-w-0 leading-none">
            <span className="block truncate font-serif text-lg font-medium tracking-editorial text-ink-primary">
              {nomeLoja}
            </span>
            <span className="mt-1 block text-[9px] font-light uppercase tracking-[0.26em] text-ink-secondary">
              VitrinApp
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSidebarAbertaMobile(false)}
          aria-label="Fechar menu"
          className="p-1.5 text-ink-secondary hover:text-ink-primary lg:hidden"
        >
          <X className="h-4 w-4 stroke-[1.5]" />
        </button>
      </div>

      {/* Seletor de Loja Multi-Tenant */}
      <div className="px-4 pb-3 pt-4" ref={refSeletor}>
        <div className="relative">
          <button
            type="button"
            onClick={() => setSeletorLojaAberto((v) => !v)}
            className="flex w-full items-center justify-between gap-2 border border-hairline bg-onyx px-3 py-2.5 text-left transition-colors hover:border-silver/60"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Store className="h-4 w-4 shrink-0 stroke-[1.5] text-silver" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink-primary">{nomeLoja}</p>
                <p className="truncate font-mono text-[10px] text-ink-secondary">
                  /{slugLoja}
                </p>
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-ink-secondary" />
          </button>

          {seletorLojaAberto && (
            <div className="absolute left-0 right-0 z-30 mt-1 border border-hairline bg-onyx p-2 shadow-2xl space-y-1.5">
              <button
                type="button"
                onClick={() => setSeletorLojaAberto(false)}
                className="w-full border border-hairline bg-graphite px-2.5 py-2 text-left"
              >
                <p className="truncate text-xs font-medium text-ink-primary">{nomeLoja}</p>
                <p className="font-mono text-[10px] text-silver">
                  Loja #{loja?.id || 1} · Ativa
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeletorLojaAberto(false);
                  onCriarOutraLoja();
                }}
                className="flex w-full items-center gap-2 border border-hairline/70 px-2.5 py-2 text-left text-[11px] text-silver-light transition-colors hover:border-silver hover:bg-graphite"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 stroke-[1.5]" />
                <span>Criar nova loja (SaaS)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Navegação */}
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
        aria-label="Navegação administrativa"
      >
        {ITENS_MENU.map((item) => {
          const ativo = rotaAtual === item.rota;
          const Icone = item.icone;
          return (
            <button
              key={item.rota}
              type="button"
              onClick={() => {
                navegar(item.rota);
                setSidebarAbertaMobile(false);
              }}
              className={`relative flex w-full items-center gap-3 px-3.5 py-2.5 text-[11px] uppercase tracking-luxury transition-colors whitespace-nowrap shrink-0 ${
                ativo
                  ? 'border border-hairline bg-onyx font-medium text-silver-light'
                  : 'border border-transparent text-ink-secondary hover:bg-onyx/60 hover:text-ink-primary'
              }`}
            >
              <Icone
                className={`h-4 w-4 shrink-0 stroke-[1.5] ${
                  ativo ? 'text-silver-light' : 'text-ink-secondary'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}

      </nav>

      {/* Perfil do Admin + Logout */}
      <div className="border-t border-hairline p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-hairline bg-onyx text-xs font-medium text-silver-light">
              {usuario?.iniciais || 'AD'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink-primary">
                {usuario?.nome || 'Lojista'}
              </p>
              <p className="truncate text-[10px] font-light text-ink-secondary">
                {usuario?.cargo || 'Administração'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSair}
            title="Sair do painel administrativo"
            aria-label="Sair do painel administrativo"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-hairline text-ink-secondary transition-colors hover:border-silver hover:text-ink-primary"
          >
            <LogOut className="h-3.5 w-3.5 stroke-[1.5]" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-onyx text-ink-primary">
      {/* Sidebar Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 shrink-0 lg:block">
        {conteudoSidebar}
      </aside>

      {/* Sidebar Mobile */}
      {sidebarAbertaMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setSidebarAbertaMobile(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw]">{conteudoSidebar}</aside>
        </div>
      )}

      {/* Área Principal */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Topbar Grafite com Backdrop Blur */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-hairline bg-graphite/88 px-4 backdrop-blur-md sm:h-20 sm:px-6 lg:px-8">
          <div className="flex max-w-md flex-1 items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarAbertaMobile(true)}
              aria-label="Abrir menu"
              className="inline-flex h-10 w-10 items-center justify-center text-ink-primary hover:text-silver-light lg:hidden"
            >
              <Menu className="h-5 w-5 stroke-[1.5]" />
            </button>

            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-ink-secondary" />
              <input
                type="search"
                value={buscaGlobal}
                onChange={(e) => onBuscaGlobalChange(e.target.value)}
                placeholder="Buscar peças, categorias ou clientes..."
                className="w-full border border-hairline bg-onyx py-2 pl-9 pr-3 text-xs tracking-wide text-ink-primary placeholder:text-ink-secondary/70 focus:border-silver focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            {/* Filtro de Período */}
            <div className="hidden items-center gap-2 border border-hairline bg-onyx px-3 py-2 sm:flex">
              <Calendar className="h-3.5 w-3.5 shrink-0 stroke-[1.5] text-silver" />
              <select
                aria-label="Período de análise"
                value={periodo}
                onChange={(e) => onPeriodoChange(Number(e.target.value))}
                className="cursor-pointer bg-transparent text-[11px] uppercase tracking-wider text-ink-primary focus:outline-none"
              >
                <option value={7} className="bg-graphite">
                  Últimos 7 dias
                </option>
                <option value={30} className="bg-graphite">
                  Últimos 30 dias
                </option>
                <option value={90} className="bg-graphite">
                  Últimos 90 dias
                </option>
              </select>
            </div>

            {/* Notificações */}
            <div className="relative" ref={refNotif}>
              <button
                type="button"
                onClick={() => setNotificacoesAbertas((v) => !v)}
                aria-label="Abrir alertas da loja"
                className="relative inline-flex h-10 w-10 items-center justify-center border border-hairline bg-onyx text-ink-primary transition-colors hover:border-silver hover:text-silver-light"
              >
                <Bell className="h-4 w-4 stroke-[1.5]" />
                {totalAlertas > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-champagne px-1 text-[10px] font-semibold font-mono text-onyx ring-2 ring-graphite">
                    {totalAlertas}
                  </span>
                )}
              </button>

              {notificacoesAbertas && (
                <div className="absolute right-0 z-40 mt-2 w-80 border border-hairline bg-graphite shadow-2xl">
                  <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                    <h3 className="text-[11px] font-medium uppercase tracking-luxury text-ink-primary">
                      Central de Alertas
                    </h3>
                    <span className="font-mono text-[11px] text-ink-secondary">
                      {totalAlertas}
                    </span>
                  </div>

                  <div className="max-h-80 divide-y divide-hairline overflow-y-auto">
                    {totalAlertas === 0 && (
                      <p className="p-4 text-xs font-light text-ink-secondary">
                        Nenhum alerta de estoque ou pedido pendente.
                      </p>
                    )}

                    {alertas?.estoqueBaixo.map((item) => (
                      <button
                        key={`est-${item.id}`}
                        type="button"
                        onClick={() => {
                          setNotificacoesAbertas(false);
                          navegar('/admin/produtos');
                        }}
                        className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-onyx/70"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-champagne" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-ink-primary">
                            {item.nome}
                          </p>
                          <p className="mt-0.5 text-[11px] text-champagne/90">
                            {item.estoque === 0
                              ? 'Peça esgotada (0 un.)'
                              : `Estoque baixo: ${item.estoque} un.`}
                          </p>
                        </div>
                      </button>
                    ))}

                    {alertas?.pedidosPendentes.map((venda) => (
                      <button
                        key={`ven-${venda.id}`}
                        type="button"
                        onClick={() => {
                          setNotificacoesAbertas(false);
                          navegar('/admin/vendas');
                        }}
                        className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-onyx/70"
                      >
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-silver" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-ink-primary">
                            Pedido #{venda.id} · {venda.cliente}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-ink-secondary">
                            WhatsApp pendente · {formatarMoeda(venda.total)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Botão + Novo Produto */}
            <button
              type="button"
              onClick={onAbrirNovoProduto}
              className="inline-flex items-center gap-1.5 bg-silver-light px-4 py-2.5 text-[11px] font-semibold uppercase tracking-luxury text-onyx transition-all duration-300 ease-luxury hover:bg-ink-primary whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2]" />
              <span>Novo Produto</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          <section
            aria-label="Link público da vitrine"
            className="mb-6 border border-hairline bg-graphite/70 p-4 sm:p-5"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium uppercase tracking-luxury text-silver">
                  Link público da vitrine
                </p>
                {urlVitrine ? (
                  <input
                    aria-label="URL pública para compartilhar"
                    readOnly
                    value={urlVitrine}
                    onFocus={(event) => event.currentTarget.select()}
                    className="mt-2 w-full border border-hairline bg-onyx px-3 py-2.5 font-mono text-xs text-ink-primary focus:border-silver focus:outline-none"
                  />
                ) : (
                  <p role="status" className="mt-2 text-xs text-ink-secondary">
                    O link aparecerá aqui assim que a loja for salva.
                  </p>
                )}
              </div>
              {urlVitrine && (
                <div className="grid grid-cols-2 gap-2 sm:flex">
                  <button
                    type="button"
                    onClick={copiarLinkVitrine}
                    className="inline-flex items-center justify-center gap-2 border border-hairline bg-onyx px-4 py-2.5 text-[10px] font-medium uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary"
                  >
                    <Copy className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Copiar link</span>
                  </button>
                  <a
                    href={urlVitrine}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 border border-hairline bg-onyx px-4 py-2.5 text-[10px] font-medium uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary"
                  >
                    <span>Abrir vitrine</span>
                    <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5]" />
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Confira a vitrine ${nomeLoja}: ${urlVitrine}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-2 inline-flex items-center justify-center gap-2 border border-hairline bg-onyx px-4 py-2.5 text-[10px] font-medium uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary sm:col-span-1"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              )}
            </div>
            {feedbackCompartilhamento && (
              <p role="status" className="mt-2 text-xs text-ink-secondary">
                {feedbackCompartilhamento}
              </p>
            )}
          </section>
          {children}
        </main>
      </div>

      {/* Toasts */}
      <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto border px-4 py-3 text-xs font-medium shadow-2xl ${
              toast.tipo === 'erro'
                ? 'border-red-500/40 bg-onyx text-red-200'
                : 'border-hairline bg-graphite text-ink-primary'
            }`}
          >
            {toast.texto}
          </div>
        ))}
      </div>
    </div>
  );
}
