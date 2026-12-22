import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import type { Loja } from '../../types/loja';

interface VitrineHeaderProps {
  loja: Loja;
  activeFilter: string;
  onSelectFilter: (value: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  totalItems: number;
  onOpenCart: () => void;
}

/**
 * Navbar fixa com estética GabyPratas (backdrop blur, sublinhado animado),
 * agora alimentada dinamicamente pelas categorias configuradas para cada loja.
 */
export function VitrineHeader({
  loja,
  activeFilter,
  onSelectFilter,
  searchQuery,
  onSearchChange,
  totalItems,
  onOpenCart,
}: VitrineHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const navCategories = useMemo(() => {
    const categoriasLoja = (loja.categorias || []).slice(0, 4);
    return [
      { label: 'Coleção', value: 'Todos' },
      ...categoriasLoja.map((cat) => ({ label: cat, value: cat })),
    ];
  }, [loja.categorias]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const handleCategoryClick = (value: string) => {
    onSelectFilter(value);
    setMobileMenuOpen(false);
    const el = document.getElementById('colecao');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b border-hairline transition-colors duration-300 ${
        scrolled
          ? 'bg-graphite/92 backdrop-blur-lg'
          : 'bg-graphite/80 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 lg:px-10">
        {/* Lado esquerdo: Menu Mobile + Marca */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center text-ink-primary transition-colors hover:text-silver-light lg:hidden"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5 stroke-[1.5]" />
            ) : (
              <Menu className="h-5 w-5 stroke-[1.5]" />
            )}
          </button>

          <a
            href="#topo"
            onClick={(e) => {
              e.preventDefault();
              onSelectFilter('Todos');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group flex items-center gap-3 leading-none"
          >
            {loja.logo_url && (
              <img
                src={loja.logo_url}
                alt={loja.nome}
                referrerPolicy="no-referrer"
                className="h-8 w-8 object-cover border border-hairline shrink-0"
              />
            )}
            <div className="flex flex-col leading-none">
              <span
                className="font-serif text-xl font-medium tracking-editorial transition-colors group-hover:opacity-85 sm:text-2xl whitespace-nowrap"
                style={{ color: 'var(--cor-texto)' }}
              >
                {loja.nome}
              </span>
              {loja.subtitulo_marca && (
                <span
                  className="mt-1 text-[9px] font-light uppercase tracking-[0.28em] sm:text-[10px]"
                  style={{ color: 'var(--cor-secundaria)' }}
                >
                  {loja.subtitulo_marca}
                </span>
              )}
            </div>
          </a>
        </div>

        {/* Centro: Navegação Principal Dinâmica */}
        <nav
          aria-label="Categorias principais"
          className="hidden items-center gap-8 lg:flex"
        >
          {navCategories.map((item) => {
            const isActive = activeFilter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleCategoryClick(item.value)}
                className={`relative py-2 text-xs font-normal uppercase tracking-luxury transition-colors duration-200 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-silver-light'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
                style={isActive ? { color: 'var(--cor-primaria)' } : undefined}
              >
                {item.label}
                <span
                  className={`absolute inset-x-0 bottom-0 h-px transition-transform duration-300 ease-luxury origin-center ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                  style={{ backgroundColor: 'var(--cor-primaria)' }}
                />
              </button>
            );
          })}
        </nav>

        {/* Lado direito: Busca Expansível + Sacola */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Busca Expansível Desktop */}
          <div className="hidden items-center md:flex">
            {searchOpen ? (
              <div className="flex items-center border-b border-hairline bg-transparent px-1 py-1 focus-within:border-silver transition-colors">
                <Search className="mr-2 h-4 w-4 shrink-0 stroke-[1.5] text-ink-secondary" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Buscar no catálogo..."
                  aria-label="Buscar produto no catálogo"
                  className="w-40 bg-transparent text-xs tracking-wide text-ink-primary placeholder:text-ink-secondary/70 focus:outline-none lg:w-48"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setSearchOpen(false);
                  }}
                  aria-label="Fechar busca"
                  className="ml-1 text-ink-secondary transition-colors hover:text-ink-primary"
                >
                  <X className="h-4 w-4 stroke-[1.5]" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Abrir busca"
                className="inline-flex h-10 w-10 items-center justify-center text-ink-primary transition-colors hover:text-silver-light"
              >
                <Search className="h-[19px] w-[19px] stroke-[1.5]" />
              </button>
            )}
          </div>

          {/* Botão Busca Mobile */}
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={searchOpen ? 'Fechar busca' : 'Buscar produto'}
            className="inline-flex h-10 w-10 items-center justify-center text-ink-primary transition-colors hover:text-silver-light md:hidden"
          >
            {searchOpen ? (
              <X className="h-[19px] w-[19px] stroke-[1.5]" />
            ) : (
              <Search className="h-[19px] w-[19px] stroke-[1.5]" />
            )}
          </button>

          {/* Sacola com Contador */}
          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex h-10 w-10 items-center justify-center text-ink-primary transition-colors hover:text-silver-light"
            aria-label={`Abrir sacola (${totalItems} ${totalItems === 1 ? 'item' : 'itens'})`}
          >
            <ShoppingBag className="h-[19px] w-[19px] stroke-[1.5]" />
            {totalItems > 0 && (
              <span
                className="absolute right-0.5 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none tabular-nums ring-2 ring-graphite"
                style={{
                  backgroundColor: 'var(--cor-primaria)',
                  color: 'var(--cor-fundo)',
                }}
                aria-hidden="true"
              >
                {totalItems > 99 ? '99+' : totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Barra de Busca Mobile Dropdown */}
      {searchOpen && (
        <div className="border-t border-hairline bg-graphite/95 px-4 py-3 md:hidden">
          <div className="flex items-center border border-hairline bg-onyx/60 px-3 py-2 focus-within:border-silver">
            <Search className="mr-2.5 h-4 w-4 shrink-0 stroke-[1.5] text-ink-secondary" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar produtos, categorias..."
              aria-label="Buscar produto"
              autoFocus
              className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-secondary/70 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpar busca"
                className="ml-2 text-ink-secondary hover:text-ink-primary"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Drawer de Navegação Mobile */}
      {mobileMenuOpen && (
        <nav
          aria-label="Menu mobile de categorias"
          className="border-t border-hairline bg-graphite px-4 py-5 lg:hidden"
        >
          <ul className="flex flex-col divide-y divide-hairline/70">
            {navCategories.map((item) => {
              const isActive = activeFilter === item.value;
              return (
                <li key={item.value}>
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(item.value)}
                    className={`flex w-full items-center justify-between py-3.5 text-left text-xs uppercase tracking-editorial transition-colors ${
                      isActive ? 'text-silver-light' : 'text-ink-secondary'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`h-px w-5 transition-colors ${
                        isActive ? 'bg-silver-light' : 'bg-hairline'
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
