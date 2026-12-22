import {
  Award,
  CheckCircle2,
  Clock,
  Heart,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import type { IconeDiferencial, Loja } from '../../types/loja';

const MAPA_ICONES: Record<IconeDiferencial, typeof Award> = {
  award: Award,
  sparkles: Sparkles,
  shield: ShieldCheck,
  truck: Truck,
  star: Star,
  check: CheckCircle2,
  clock: Clock,
  heart: Heart,
};

interface TrustSectionProps {
  loja: Loja;
}

export function TrustSection({ loja }: TrustSectionProps) {
  const diferenciais = loja.diferenciais || [];
  if (diferenciais.length === 0) return null;

  return (
    <section
      id="diferenciais"
      aria-labelledby="diferenciais-heading"
      className="border-t border-hairline bg-graphite/60 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:mb-16 md:flex-row md:items-end">
          <div>
            {loja.diferenciais_badge && (
              <span
                className="text-[10px] font-normal uppercase tracking-[0.28em]"
                style={{ color: 'var(--cor-secundaria)' }}
              >
                {loja.diferenciais_badge}
              </span>
            )}
            <h2
              id="diferenciais-heading"
              className="mt-3 font-serif text-3xl font-normal tracking-tight text-ink-primary sm:text-4xl"
            >
              {loja.diferenciais_titulo || 'Excelência em cada detalhe'}
            </h2>
          </div>

          {loja.diferenciais_subtitulo && (
            <p className="max-w-md text-xs font-light leading-relaxed tracking-wide text-ink-secondary sm:text-sm">
              {loja.diferenciais_subtitulo}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
          {diferenciais.map((pillar, idx) => {
            const Icon = MAPA_ICONES[pillar.icone] || Award;
            return (
              <div
                key={`${pillar.titulo}-${idx}`}
                className="flex flex-col bg-graphite p-7 transition-colors duration-300 hover:bg-graphite/80 sm:p-8"
              >
                <div className="mb-6 flex h-11 w-11 items-center justify-center border border-hairline bg-onyx">
                  <Icon
                    className="h-5 w-5 stroke-[1.25] text-silver"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-serif text-lg font-normal text-ink-primary">
                  {pillar.titulo}
                </h3>
                <p className="mt-3 text-xs font-light leading-relaxed text-ink-secondary">
                  {pillar.descricao}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
