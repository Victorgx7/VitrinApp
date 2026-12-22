interface FilterBarProps {
  filters: string[];
  activeFilter: string;
  onSelectFilter: (filter: string) => void;
  resultCount: number;
}

export function FilterBar({
  filters,
  activeFilter,
  onSelectFilter,
  resultCount,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-5 border-b border-hairline pb-6 lg:flex-row lg:items-center lg:justify-between">
      <div
        role="tablist"
        aria-label="Filtrar produtos por categoria ou especificação"
        className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {filters.map((filter) => {
          const isActive = activeFilter === filter;
          const isGold = filter === 'Banho de Ouro 18k';
          return (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectFilter(filter)}
              className={`shrink-0 whitespace-nowrap border px-4 py-2 text-[11px] uppercase tracking-luxury transition-all duration-200 ${
                isActive
                  ? 'font-medium'
                  : isGold
                    ? 'border-hairline bg-graphite text-ink-secondary hover:border-champagne/60 hover:text-champagne'
                    : 'border-hairline bg-graphite text-ink-secondary hover:border-silver/60 hover:text-ink-primary'
              }`}
              style={
                isActive
                  ? {
                      borderColor: 'var(--cor-primaria)',
                      backgroundColor: 'var(--cor-primaria)',
                      color: 'var(--cor-fundo)',
                    }
                  : undefined
              }
            >
              {filter}
            </button>
          );
        })}
      </div>

      <p className="shrink-0 text-xs font-light tracking-wider text-ink-secondary tabular-nums">
        {resultCount} {resultCount === 1 ? 'item encontrado' : 'itens encontrados'}
      </p>
    </div>
  );
}
