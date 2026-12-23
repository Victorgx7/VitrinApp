import { useEffect, useRef, useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import {
  ehCategoriaTenis,
  formatarMoeda,
  formatarParcelamento,
  type Produto,
} from '../../types/loja';
import { ImagemJoia } from '../ImagemJoia';

interface ProductCardProps {
  product: Produto;
  quantityInCart: number;
  onAdd: (product: Produto, tamanho?: number) => void;
}

export function ProductCard({ product, quantityInCart, onAdd }: ProductCardProps) {
  const [added, setAdded] = useState(false);
  const [selectedSize, setSelectedSize] = useState<number | ''>('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const esgotado = product.estoque <= 0;
  const limiteNoCarrinho = quantityInCart >= product.estoque;
  const especificacao = (product.material || '').trim();
  const isGold = especificacao === 'Banho de Ouro 18k';
  const ehTenis = ehCategoriaTenis(product.categoria);
  const tamanhos = product.tamanhos || [];
  const tamanhoInvalido =
    ehTenis &&
    (selectedSize === '' || !tamanhos.includes(selectedSize));

  const handleAdd = () => {
    if (esgotado || limiteNoCarrinho || tamanhoInvalido) return;
    onAdd(product, ehTenis ? Number(selectedSize) : undefined);
    setAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAdded(false), 1800);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden border border-hairline bg-graphite transition-colors duration-300 hover:border-silver/40">
      {/* Fotografia de Produto 4:5 com Zoom Editorial */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-onyx">
        <ImagemJoia
          src={product.imagem}
          alt={product.nome}
          className={`h-full w-full object-cover object-center transition-transform duration-700 ease-luxury group-hover:scale-105 ${
            esgotado ? 'opacity-45 grayscale' : ''
          }`}
          iconeClassName="h-10 w-10"
        />

        {/* Vinheta Superior Sutil */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-onyx/75 to-transparent"
        />

        {/* Indicação Discreta de Especificação ou Esgotado */}
        {(esgotado || especificacao) && (
          <span
            className={`absolute left-3 top-3 inline-flex items-center border px-2.5 py-1 text-[10px] font-medium uppercase tracking-luxury backdrop-blur-md ${
              esgotado
                ? 'border-hairline bg-onyx/85 text-ink-secondary'
                : isGold
                  ? 'border-champagne/45 bg-onyx/75 text-champagne'
                  : 'border-silver/30 bg-onyx/75 text-silver-light'
            }`}
          >
            {esgotado ? 'Esgotado' : especificacao}
          </span>
        )}
      </div>

      {/* Detalhes da Peça */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[10px] font-normal uppercase tracking-[0.2em] text-ink-secondary">
          <span>{product.categoria}</span>
          {!esgotado && product.estoque <= 5 && (
            <span className="text-champagne">Últimas {product.estoque}</span>
          )}
        </div>

        <h3 className="mt-1.5 font-serif text-lg font-normal leading-snug text-ink-primary transition-colors group-hover:text-silver-light sm:text-[19px]">
          {product.nome}
        </h3>

        {ehTenis && (
          <div className="mt-3">
            <label
              htmlFor={`tamanho-tenis-${product.id}`}
              className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
            >
              Numeração
            </label>
            <select
              id={`tamanho-tenis-${product.id}`}
              value={selectedSize}
              onChange={(event) =>
                setSelectedSize(event.target.value ? Number(event.target.value) : '')
              }
              disabled={tamanhos.length === 0 || esgotado}
              className="w-full border border-hairline bg-onyx px-3 py-2.5 text-xs text-ink-primary focus:border-silver focus:outline-none disabled:opacity-50"
            >
              <option value="">
                {tamanhos.length > 0 ? 'Selecione seu número' : 'Numerações indisponíveis'}
              </option>
              {tamanhos.map((tamanho) => (
                <option key={tamanho} value={tamanho}>
                  {tamanho}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex flex-col gap-1 border-t border-hairline/80 pt-3.5">
            <span className="text-base font-medium tracking-wide text-ink-primary font-mono tabular-nums sm:text-[17px]">
              {formatarMoeda(product.preco)}
            </span>
            <span className="text-[11px] font-light tracking-wide text-ink-secondary">
              {formatarParcelamento(product.preco, 3)}
            </span>
          </div>

          <button
            type="button"
            disabled={esgotado || limiteNoCarrinho || tamanhoInvalido}
            onClick={handleAdd}
            className={`mt-5 flex w-full items-center justify-center gap-2 py-3 text-[11px] font-medium uppercase tracking-luxury transition-all duration-300 ease-luxury disabled:cursor-not-allowed disabled:border disabled:border-hairline disabled:bg-onyx disabled:text-ink-secondary ${
              added ? 'bg-ink-primary text-onyx' : 'hover:opacity-90 active:scale-[0.99]'
            }`}
            style={
              !esgotado && !limiteNoCarrinho && !tamanhoInvalido && !added
                ? {
                    backgroundColor: 'var(--cor-primaria)',
                    color: 'var(--cor-fundo)',
                  }
                : undefined
            }
          >
            {esgotado || limiteNoCarrinho ? (
              <span>{esgotado ? 'Indisponível' : 'Limite no pedido'}</span>
            ) : tamanhoInvalido ? (
              <span>{tamanhos.length > 0 ? 'Selecione a numeração' : 'Sem numerações'}</span>
            ) : added ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[2]" />
                <span>Adicionado</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5 stroke-[1.75]" />
                <span>Adicionar à Sacola</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
