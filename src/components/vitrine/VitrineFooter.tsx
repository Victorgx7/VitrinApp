import { Lock } from 'lucide-react';
import type { Loja } from '../../types/loja';

interface VitrineFooterProps {
  loja: Loja;
  onAbrirLoginAdmin: () => void;
}

/**
 * Footer editorial configurável por loja.
 * Mantém apenas um cadeado discreto para acesso restrito do lojista (/admin/login).
 */
export function VitrineFooter({ loja, onAbrirLoginAdmin }: VitrineFooterProps) {
  return (
    <footer className="border-t border-hairline bg-onyx py-14 sm:py-16">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 px-4 text-center sm:px-6 md:flex-row md:text-left lg:px-10">
        <div>
          <span className="font-serif text-2xl font-medium tracking-editorial text-ink-primary">
            {loja.nome}
          </span>
          {loja.subtitulo_marca && (
            <span className="mt-1 block text-[9px] font-light uppercase tracking-[0.28em] text-ink-secondary sm:text-[10px]">
              {loja.subtitulo_marca}
            </span>
          )}
          {loja.rodape_linha && (
            <p className="mt-2 text-[11px] font-light uppercase tracking-[0.24em] text-ink-secondary">
              {loja.rodape_linha}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-[11px] uppercase tracking-luxury text-ink-secondary">
          <a href="#topo" className="transition-colors hover:text-ink-primary">
            Início
          </a>
          <a href="#colecao" className="transition-colors hover:text-ink-primary">
            Catálogo
          </a>
          <a href="#diferenciais" className="transition-colors hover:text-ink-primary">
            Diferenciais
          </a>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-light text-ink-secondary">
          <p>
            © {new Date().getFullYear()} {loja.nome}. Todos os direitos reservados.
          </p>
          <button
            type="button"
            onClick={onAbrirLoginAdmin}
            title="Área restrita do lojista"
            aria-label="Área restrita do lojista"
            className="inline-flex h-7 w-7 items-center justify-center text-ink-secondary/45 transition-colors hover:text-silver-light"
          >
            <Lock className="h-3.5 w-3.5 stroke-[1.5]" />
          </button>
        </div>
      </div>
    </footer>
  );
}
