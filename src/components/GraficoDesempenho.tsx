import { useState } from 'react';
import type { PontoGrafico } from '../types/loja';
import { formatarMoeda } from '../types/loja';

interface GraficoDesempenhoProps {
  serie: PontoGrafico[];
  periodo: number;
}

export function GraficoDesempenho({ serie, periodo }: GraficoDesempenhoProps) {
  const [ativoIdx, setAtivoIdx] = useState<number | null>(null);

  const totalPeriodo = serie.reduce((acc, p) => acc + p.valor, 0);
  const totalPedidos = serie.reduce((acc, p) => acc + p.pedidos, 0);
  const maxValor = Math.max(...serie.map((p) => p.valor), 500);
  const tetoGrafico = Math.ceil(maxValor / 250) * 250;

  const largura = 720;
  const altura = 220;
  const padEsq = 58;
  const padDir = 20;
  const padTopo = 18;
  const padBase = 34;

  const areaW = largura - padEsq - padDir;
  const areaH = altura - padTopo - padBase;

  const pontos = serie.map((item, idx) => {
    const x =
      serie.length > 1
        ? padEsq + (idx / (serie.length - 1)) * areaW
        : padEsq + areaW / 2;
    const y = padTopo + areaH - (item.valor / tetoGrafico) * areaH;
    return { ...item, x, y };
  });

  const linhaPath = pontos
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    pontos.length > 0
      ? `${linhaPath} L ${pontos[pontos.length - 1].x.toFixed(1)} ${(padTopo + areaH).toFixed(1)} L ${pontos[0].x.toFixed(1)} ${(padTopo + areaH).toFixed(1)} Z`
      : '';

  const linhasGrade = [0, 0.25, 0.5, 0.75, 1];
  const pontoSelecionado = ativoIdx !== null ? pontos[ativoIdx] : null;

  return (
    <section className="border border-hairline bg-graphite p-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-[10px] uppercase tracking-[0.26em] text-silver">
            Performance Financeira
          </span>
          <h2 className="mt-1 font-serif text-xl font-normal text-ink-primary">
            Desempenho de Vendas
          </h2>
          <p className="mt-1 text-xs font-light text-ink-secondary">
            Receita confirmada (pagos e enviados) nos últimos {periodo} dias
          </p>
        </div>

        <div className="flex items-baseline gap-6">
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
              Volume confirmado
            </p>
            <p className="mt-0.5 text-lg font-medium font-mono tabular-nums text-ink-primary">
              {formatarMoeda(totalPeriodo)}
            </p>
          </div>
          <div className="border-l border-hairline pl-6 text-right">
            <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">
              Pedidos pagos
            </p>
            <p className="mt-0.5 text-lg font-medium font-mono tabular-nums text-silver-light">
              {totalPedidos}
            </p>
          </div>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${largura} ${altura}`}
          className="h-[220px] w-full overflow-visible"
          role="img"
          aria-label={`Gráfico de desempenho de vendas dos últimos ${periodo} dias`}
        >
          <defs>
            <linearGradient id="prataAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E5E5E5" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#E5E5E5" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {linhasGrade.map((fator) => {
            const y = padTopo + areaH * (1 - fator);
            const valorRef = tetoGrafico * fator;
            return (
              <g key={fator}>
                <line
                  x1={padEsq}
                  y1={y}
                  x2={largura - padDir}
                  y2={y}
                  stroke="#2A2A2A"
                  strokeDasharray={fator === 0 ? undefined : '3 4'}
                  strokeWidth="1"
                />
                <text
                  x={padEsq - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#9E9E9E] text-[10px] font-mono tabular-nums"
                >
                  {valorRef >= 1000
                    ? `R$${(valorRef / 1000).toFixed(1)}k`
                    : `R$${Math.round(valorRef)}`}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#prataAreaGrad)" />}

          {linhaPath && (
            <path
              d={linhaPath}
              fill="none"
              stroke="#E5E5E5"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {pontos.map((ponto, idx) => {
            const selecionado = ativoIdx === idx;
            return (
              <g
                key={`${ponto.label}-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setAtivoIdx(idx)}
                onMouseLeave={() => setAtivoIdx(null)}
                onClick={() => setAtivoIdx(selecionado ? null : idx)}
              >
                {selecionado && (
                  <line
                    x1={ponto.x}
                    y1={padTopo}
                    x2={ponto.x}
                    y2={padTopo + areaH}
                    stroke="#C0C0C0"
                    strokeDasharray="2 3"
                    strokeWidth="1"
                  />
                )}

                <rect
                  x={ponto.x - 24}
                  y={padTopo}
                  width={48}
                  height={areaH + padBase}
                  fill="transparent"
                />

                <circle
                  cx={ponto.x}
                  cy={ponto.y}
                  r={selecionado ? 5 : 3.5}
                  fill={selecionado ? '#F2F2F2' : '#141414'}
                  stroke="#E5E5E5"
                  strokeWidth={selecionado ? 2 : 1.75}
                />

                <text
                  x={ponto.x}
                  y={altura - 8}
                  textAnchor="middle"
                  className={`text-[10px] font-mono ${
                    selecionado ? 'fill-[#F2F2F2] font-medium' : 'fill-[#9E9E9E]'
                  }`}
                >
                  {ponto.label}
                </text>
              </g>
            );
          })}
        </svg>

        {pontoSelecionado && (
          <div className="pointer-events-none absolute right-2 top-2 border border-hairline bg-onyx px-3.5 py-2.5 shadow-xl">
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary">
              {pontoSelecionado.label}
            </p>
            <p className="mt-0.5 text-sm font-medium font-mono tabular-nums text-ink-primary">
              {formatarMoeda(pontoSelecionado.valor)}
            </p>
            <p className="mt-0.5 text-[11px] font-light text-ink-secondary">
              {pontoSelecionado.pedidos}{' '}
              {pontoSelecionado.pedidos === 1 ? 'pedido pago' : 'pedidos pagos'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
