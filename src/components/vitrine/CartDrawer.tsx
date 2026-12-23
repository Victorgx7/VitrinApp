import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatarMoeda, type Loja, type Produto, type Venda } from '../../types/loja';
import { ImagemJoia } from '../ImagemJoia';

export interface ItemSacola {
  produto: Produto;
  quantidade: number;
  tamanho?: number;
}

interface CartDrawerProps {
  open: boolean;
  loja: Loja;
  items: ItemSacola[];
  onClose: () => void;
  onUpdateQuantity: (produtoId: number, quantidade: number, tamanho?: number) => void;
  onRemoveItem: (produtoId: number, tamanho?: number) => void;
  onRegistrarPrePedido: (dados: {
    cliente: string;
    whatsapp: string;
  }) => Promise<Venda>;
}

/**
 * CartDrawer fiel ao GabyPratas (<dialog className="cart-drawer">),
 * integrado à API de pré-pedidos pendentes com finalização via WhatsApp.
 */
export function CartDrawer({
  open,
  loja,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onRegistrarPrePedido,
}: CartDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [nomeCliente, setNomeCliente] = useState('');
  const [whatsappCliente, setWhatsappCliente] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [prePedidoConfirmado, setPrePedidoConfirmado] = useState<{
    venda: Venda;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const subtotal = items.reduce(
    (acc, item) => acc + item.produto.preco * item.quantidade,
    0
  );
  const totalUnidades = items.reduce((acc, item) => acc + item.quantidade, 0);

  function montarUrlWhatsApp(venda: Venda) {
    const numeroLoja = (loja.whatsapp || '').replace(/\D/g, '');
    const linhasItens = venda.itens
      .map(
        (i) =>
            `• ${i.quantidade}x ${i.produto_nome}${i.tamanho ? ` (numeração ${i.tamanho})` : ''} — ${formatarMoeda(
            i.preco_unitario * i.quantidade
          )}`
      )
      .join('\n');

    const mensagem = [
      `Olá ${loja.nome}! Gostaria de finalizar meu pedido #${venda.id}:`,
      '',
      linhasItens,
      '',
      `Total: ${formatarMoeda(venda.total)}`,
      venda.cliente && venda.cliente !== 'Cliente WhatsApp'
        ? `Cliente: ${venda.cliente}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${numeroLoja}?text=${encodeURIComponent(mensagem)}`;
  }

  async function handleFinalizarWhatsApp(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;
    setErro('');
    setEnviando(true);
    try {
      const venda = await onRegistrarPrePedido({
        cliente: nomeCliente.trim(),
        whatsapp: whatsappCliente.trim(),
      });
      const whatsappUrl = montarUrlWhatsApp(venda);
      setPrePedidoConfirmado({ venda, whatsappUrl });
      setNomeCliente('');
      setWhatsappCliente('');
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o pedido para WhatsApp.'
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="cart-drawer"
      aria-label="Sacola de compras"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-5 sm:px-6">
        <div>
          <h2 className="font-serif text-xl font-normal tracking-wide text-ink-primary">
            Sua Sacola
          </h2>
          <p className="mt-0.5 text-[11px] font-light uppercase tracking-luxury text-ink-secondary tabular-nums">
            {totalUnidades} {totalUnidades === 1 ? 'item selecionado' : 'itens selecionados'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar sacola"
          className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink-secondary transition-colors hover:border-silver hover:text-ink-primary"
        >
          <X className="h-4 w-4 stroke-[1.5]" />
        </button>
      </div>

      {/* Lista de Itens ou Confirmação WhatsApp */}
      <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        {prePedidoConfirmado ? (
          <div className="border border-hairline bg-onyx p-6 space-y-5">
            <div className="flex items-center gap-3 text-silver-light">
              <CheckCircle2 className="h-5 w-5 stroke-[1.5] shrink-0" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-ink-secondary">
                  Pré-pedido registrado
                </p>
                <h3 className="font-serif text-xl text-ink-primary">
                  Pedido #{prePedidoConfirmado.venda.id}
                </h3>
              </div>
            </div>

            <p className="text-xs font-light leading-relaxed text-ink-secondary">
              Seu resumo foi reservado como <strong className="text-ink-primary font-medium">pendente</strong>.
              Clique abaixo para abrir a conversa no WhatsApp com o código{' '}
              <span className="font-mono text-silver-light">
                #{prePedidoConfirmado.venda.id}
              </span>{' '}
              já preenchido e combinar pagamento e entrega.
            </p>

            <div className="border-t border-hairline pt-4 space-y-2">
              {prePedidoConfirmado.venda.itens.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs text-ink-secondary"
                >
                  <span className="truncate pr-3">
                    {item.quantidade}x {item.produto_nome}
                    {item.tamanho ? ` · Nº ${item.tamanho}` : ''}
                  </span>
                  <span className="font-mono tabular-nums text-ink-primary shrink-0">
                    {formatarMoeda(item.preco_unitario * item.quantidade)}
                  </span>
                </div>
              ))}
              <div className="flex items-baseline justify-between border-t border-hairline pt-3">
                <span className="text-[11px] uppercase tracking-luxury text-ink-secondary">
                  Total
                </span>
                <span className="font-serif text-lg font-mono tabular-nums text-ink-primary">
                  {formatarMoeda(prePedidoConfirmado.venda.total)}
                </span>
              </div>
            </div>

            <a
              href={prePedidoConfirmado.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2.5 px-5 py-3.5 text-center text-[11px] font-semibold uppercase tracking-luxury transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--cor-primaria)',
                color: 'var(--cor-fundo)',
              }}
            >
              <MessageCircle className="h-4 w-4 stroke-[1.75]" />
              <span>Abrir Conversa no WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setPrePedidoConfirmado(null);
                onClose();
              }}
              className="w-full py-2 text-center text-[11px] uppercase tracking-luxury text-ink-secondary transition-colors hover:text-ink-primary"
            >
              Continuar Navegando
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center border border-hairline bg-onyx text-ink-secondary">
              <ShoppingBag className="h-6 w-6 stroke-[1.25]" />
            </div>
            <p className="mt-5 font-serif text-lg text-ink-primary">
              Sua sacola está vazia
            </p>
            <p className="mt-2 max-w-[240px] text-xs font-light leading-relaxed text-ink-secondary">
              Adicione seus produtos favoritos para gerar o resumo do pedido e finalizar pelo
              WhatsApp.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 border border-hairline px-5 py-2.5 text-[11px] uppercase tracking-luxury text-ink-primary transition-colors hover:border-silver hover:text-silver-light"
            >
              Explorar Catálogo
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-hairline">
            {items.map((item) => {
              const especificacao = (item.produto.material || '').trim();
              const isGold = especificacao === 'Banho de Ouro 18k';
              return (
                <li
                  key={`${item.produto.id}-${item.tamanho ?? ''}`}
                  className="flex gap-4 py-5 first:pt-0"
                >
                  <ImagemJoia
                    src={item.produto.imagem}
                    alt={item.produto.nome}
                    className="h-24 w-20 shrink-0 border border-hairline bg-onyx"
                  />

                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-sm font-normal leading-snug text-ink-primary line-clamp-2">
                          {item.produto.nome}
                          {item.tamanho ? ` · Nº ${item.tamanho}` : ''}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.produto.id, item.tamanho)}
                          aria-label={`Remover ${item.produto.nome}${item.tamanho ? `, número ${item.tamanho}` : ''}`}
                          className="shrink-0 p-1 text-ink-secondary transition-colors hover:text-ink-primary"
                        >
                          <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                        </button>
                      </div>
                      {especificacao && (
                        <span
                          className={`mt-1 inline-block text-[10px] font-medium uppercase tracking-wider ${
                            isGold ? 'text-champagne' : 'text-silver'
                          }`}
                        >
                          {especificacao}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      {/* Seletor de Quantidade */}
                      <div className="inline-flex items-center border border-hairline bg-onyx">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.produto.id,
                              item.quantidade - 1,
                              item.tamanho
                            )
                          }
                          aria-label={`Diminuir quantidade de ${item.produto.nome}${item.tamanho ? `, número ${item.tamanho}` : ''}`}
                          className="flex h-7 w-7 items-center justify-center text-ink-secondary transition-colors hover:text-ink-primary"
                        >
                          <Minus className="h-3 w-3 stroke-[1.75]" />
                        </button>
                        <span className="min-w-[28px] text-center text-xs font-medium tabular-nums text-ink-primary">
                          {item.quantidade}
                        </span>
                        <button
                          type="button"
                          disabled={
                            items
                              .filter((sacolaItem) => sacolaItem.produto.id === item.produto.id)
                              .reduce((total, sacolaItem) => total + sacolaItem.quantidade, 0) >=
                            item.produto.estoque
                          }
                          onClick={() =>
                            onUpdateQuantity(
                              item.produto.id,
                              item.quantidade + 1,
                              item.tamanho
                            )
                          }
                          aria-label={`Aumentar quantidade de ${item.produto.nome}${item.tamanho ? `, número ${item.tamanho}` : ''}`}
                          className="flex h-7 w-7 items-center justify-center text-ink-secondary transition-colors hover:text-ink-primary disabled:opacity-30"
                        >
                          <Plus className="h-3 w-3 stroke-[1.75]" />
                        </button>
                      </div>

                      {/* Preço do Item */}
                      <div className="text-right">
                        <span className="block text-sm font-medium font-mono tabular-nums text-ink-primary">
                          {formatarMoeda(item.produto.preco * item.quantidade)}
                        </span>
                        {item.quantidade > 1 && (
                          <span className="block text-[10px] font-mono tabular-nums text-ink-secondary">
                            {formatarMoeda(item.produto.preco)} un.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Rodapé / Checkout via WhatsApp */}
      {items.length > 0 && !prePedidoConfirmado && (
        <form
          onSubmit={handleFinalizarWhatsApp}
          className="shrink-0 border-t border-hairline bg-graphite px-5 py-5 sm:px-6 space-y-3.5"
        >
          {erro && (
            <p className="border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {erro}
            </p>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={nomeCliente}
              onChange={(e) => setNomeCliente(e.target.value)}
              placeholder="Seu nome (opcional)"
              className="w-full border border-hairline bg-onyx px-3 py-2 text-xs text-ink-primary placeholder:text-ink-secondary/70 focus:border-silver focus:outline-none"
            />
            <input
              type="tel"
              value={whatsappCliente}
              onChange={(e) => setWhatsappCliente(e.target.value)}
              placeholder="Seu WhatsApp (opcional)"
              className="w-full border border-hairline bg-onyx px-3 py-2 text-xs font-mono text-ink-primary placeholder:text-ink-secondary/70 focus:border-silver focus:outline-none"
            />
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <span className="text-xs uppercase tracking-luxury text-ink-secondary">
              Subtotal
            </span>
            <span className="font-serif text-xl font-normal font-mono tabular-nums text-ink-primary">
              {formatarMoeda(subtotal)}
            </span>
          </div>

          <p className="text-[11px] font-light text-ink-secondary">
            Gera o código do pedido no sistema e prepara a mensagem para fechamento direto no
            WhatsApp.
          </p>

          <button
            type="submit"
            disabled={enviando}
            className="flex w-full items-center justify-center gap-2.5 px-5 py-3.5 text-center text-[11px] font-semibold uppercase tracking-luxury transition-all duration-300 ease-luxury hover:opacity-90 disabled:opacity-50"
            style={{
              backgroundColor: 'var(--cor-primaria)',
              color: 'var(--cor-fundo)',
            }}
          >
            <MessageCircle className="h-4 w-4 stroke-[1.75]" />
            <span>
              {enviando ? 'Gerando Pedido...' : 'Finalizar Pedido pelo WhatsApp'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-1.5 text-center text-[11px] uppercase tracking-luxury text-ink-secondary transition-colors hover:text-ink-primary"
          >
            Continuar Comprando
          </button>
        </form>
      )}
    </dialog>
  );
}
