import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  HERO_CAMPANHA_URL,
  IMAGENS_ESTUDIO_PRESETS,
  PRESETS_NICHO,
  formatarMoeda,
  obterPresetNicho,
  type DiferencialLoja,
  type IconeDiferencial,
  type Loja,
} from '../types/loja';
import { ImagemJoia } from '../components/ImagemJoia';

interface AdminAparenciaProps {
  loja: Loja | null;
  carregandoProdutos: boolean;
  temProdutoAtivo: boolean;
  podeExcluirLoja: boolean;
  navegar: (caminho: string) => void;
  onAbrirNovoProduto: () => void;
  onSalvarLoja: (dados: Partial<Loja>) => Promise<void>;
  onExcluirLoja: (confirmacao: string) => Promise<void>;
}

const PRESETS_PALETA = [
  {
    nome: 'Ônix & Prata',
    cor_primaria: '#E5E5E5',
    cor_secundaria: '#C0C0C0',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
  },
  {
    nome: 'Ônix & Champanhe',
    cor_primaria: '#D4AF37',
    cor_secundaria: '#C0C0C0',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
  },
  {
    nome: 'Grafite & Prata',
    cor_primaria: '#C0C0C0',
    cor_secundaria: '#9E9E9E',
    cor_fundo: '#141414',
    cor_texto: '#F2F2F2',
  },
  {
    nome: 'Atelier Claro',
    cor_primaria: '#141414',
    cor_secundaria: '#6E6E6E',
    cor_fundo: '#F7F7F7',
    cor_texto: '#0A0A0A',
  },
];

const OPCOES_ICONE: { valor: IconeDiferencial; label: string }[] = [
  { valor: 'award', label: 'Certificado' },
  { valor: 'sparkles', label: 'Destaque' },
  { valor: 'shield', label: 'Garantia' },
  { valor: 'truck', label: 'Entrega' },
  { valor: 'star', label: 'Qualidade' },
  { valor: 'check', label: 'Aprovado' },
  { valor: 'clock', label: 'Rapidez' },
  { valor: 'heart', label: 'Cuidado' },
];

const MAPA_ICONES_PREVIEW: Record<IconeDiferencial, typeof Award> = {
  award: Award,
  sparkles: Sparkles,
  shield: ShieldCheck,
  truck: Truck,
  star: Star,
  check: CheckCircle2,
  clock: Clock,
  heart: Heart,
};

type AbaEditor = 'marca' | 'banner' | 'catalogo' | 'diferenciais';

export function AdminAparencia({
  loja,
  carregandoProdutos,
  temProdutoAtivo,
  podeExcluirLoja,
  navegar,
  onAbrirNovoProduto,
  onSalvarLoja,
  onExcluirLoja,
}: AdminAparenciaProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaEditor>('marca');
  const [confirmacaoExclusao, setConfirmacaoExclusao] = useState('');
  const [modalExclusaoAberto, setModalExclusaoAberto] = useState(false);
  const [excluindoLoja, setExcluindoLoja] = useState(false);
  const [erroExclusao, setErroExclusao] = useState('');

  // Marca & Tema
  const [nome, setNome] = useState('');
  const [slug, setSlug] = useState('');
  const [nicho, setNicho] = useState('moda');
  const [subtituloMarca, setSubtituloMarca] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [corPrimaria, setCorPrimaria] = useState('#E5E5E5');
  const [corSecundaria, setCorSecundaria] = useState('#C0C0C0');
  const [corFundo, setCorFundo] = useState('#0A0A0A');
  const [corTexto, setCorTexto] = useState('#F2F2F2');

  // Banner Principal
  const [heroBadge, setHeroBadge] = useState('Coleção Atemporal');
  const [heroTitulo, setHeroTitulo] = useState('Brilho silencioso.');
  const [heroDestaque, setHeroDestaque] = useState('Presença eterna.');
  const [heroSubtitulo, setHeroSubtitulo] = useState('');
  const [heroCta, setHeroCta] = useState('Ver Coleção');
  const [heroCtaSecundario, setHeroCtaSecundario] = useState('Garantia & Qualidade');
  const [heroImagem, setHeroImagem] = useState(HERO_CAMPANHA_URL);

  // Categorias & Catálogo
  const [categorias, setCategorias] = useState<string[]>([
    'Anéis',
    'Colares',
    'Brincos',
    'Pulseiras',
  ]);
  const [novaCategoria, setNovaCategoria] = useState('');
  const [rotuloEspecificacao, setRotuloEspecificacao] = useState('Material');
  const [secaoColecaoBadge, setSecaoColecaoBadge] = useState('Curadoria Exclusiva');
  const [secaoColecaoTitulo, setSecaoColecaoTitulo] = useState('Nossa Coleção');

  // Diferenciais & Rodapé
  const [diferenciaisBadge, setDiferenciaisBadge] = useState('Nossa Garantia');
  const [diferenciaisTitulo, setDiferenciaisTitulo] = useState('Excelência em cada detalhe');
  const [diferenciaisSubtitulo, setDiferenciaisSubtitulo] = useState('');
  const [diferenciais, setDiferenciais] = useState<DiferencialLoja[]>([]);
  const [rodapeLinha, setRodapeLinha] = useState('');

  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (loja) {
      setNome(loja.nome);
      setSlug(loja.slug);
      setNicho(loja.nicho || 'joias');
      setSubtituloMarca(loja.subtitulo_marca || '');
      setWhatsapp(loja.whatsapp || '');
      setLogoUrl(loja.logo_url || '');
      setCorPrimaria(loja.cor_primaria);
      setCorSecundaria(loja.cor_secundaria);
      setCorFundo(loja.cor_fundo);
      setCorTexto(loja.cor_texto);
      setHeroBadge(loja.hero_badge || '');
      setHeroTitulo(loja.hero_titulo || '');
      setHeroDestaque(loja.hero_destaque || '');
      setHeroSubtitulo(loja.hero_subtitulo || '');
      setHeroCta(loja.hero_cta || '');
      setHeroCtaSecundario(loja.hero_cta_secundario || '');
      setHeroImagem(loja.hero_imagem || '');
      setCategorias(loja.categorias || []);
      setRotuloEspecificacao(loja.rotulo_especificacao || 'Especificação');
      setSecaoColecaoBadge(loja.secao_colecao_badge || '');
      setSecaoColecaoTitulo(loja.secao_colecao_titulo || '');
      setDiferenciaisBadge(loja.diferenciais_badge || '');
      setDiferenciaisTitulo(loja.diferenciais_titulo || '');
      setDiferenciaisSubtitulo(loja.diferenciais_subtitulo || '');
      setDiferenciais(loja.diferenciais || []);
      setRodapeLinha(loja.rodape_linha || '');
    }
  }, [loja]);

  function aplicarModeloDeNicho(nichoEscolhido: string) {
    const preset = obterPresetNicho(nichoEscolhido);
    setNicho(preset.id);
    setSubtituloMarca(preset.subtitulo_marca);
    setRotuloEspecificacao(preset.rotulo_especificacao);
    setCategorias([...preset.categorias]);
    setHeroBadge(preset.hero_badge);
    setHeroTitulo(preset.hero_titulo);
    setHeroDestaque(preset.hero_destaque);
    setHeroSubtitulo(preset.hero_subtitulo);
    setHeroCta(preset.hero_cta);
    setHeroCtaSecundario(preset.hero_cta_secundario);
    setHeroImagem(preset.hero_imagem);
    setSecaoColecaoBadge(preset.secao_colecao_badge);
    setSecaoColecaoTitulo(preset.secao_colecao_titulo);
    setDiferenciaisBadge(preset.diferenciais_badge);
    setDiferenciaisTitulo(preset.diferenciais_titulo);
    setDiferenciaisSubtitulo(preset.diferenciais_subtitulo);
    setDiferenciais(preset.diferenciais.map((d) => ({ ...d })));
    setRodapeLinha(preset.rodape_linha);
  }

  function aplicarPresetPaleta(preset: (typeof PRESETS_PALETA)[number]) {
    setCorPrimaria(preset.cor_primaria);
    setCorSecundaria(preset.cor_secundaria);
    setCorFundo(preset.cor_fundo);
    setCorTexto(preset.cor_texto);
  }

  function adicionarCategoria() {
    const limpa = novaCategoria.trim();
    if (!limpa) return;
    if (categorias.some((c) => c.toLowerCase() === limpa.toLowerCase())) {
      setNovaCategoria('');
      return;
    }
    if (categorias.length >= 12) return;
    setCategorias((prev) => [...prev, limpa]);
    setNovaCategoria('');
  }

  function removerCategoria(cat: string) {
    setCategorias((prev) => prev.filter((item) => item !== cat));
  }

  function atualizarDiferencial(
    indice: number,
    campo: keyof DiferencialLoja,
    valor: string
  ) {
    setDiferenciais((prev) =>
      prev.map((item, idx) =>
        idx === indice ? { ...item, [campo]: valor } : item
      )
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      await onSalvarLoja({
        nome,
        slug,
        nicho,
        subtitulo_marca: subtituloMarca,
        rotulo_especificacao: rotuloEspecificacao,
        whatsapp,
        logo_url: logoUrl,
        cor_primaria: corPrimaria,
        cor_secundaria: corSecundaria,
        cor_fundo: corFundo,
        cor_texto: corTexto,
        categorias,
        hero_badge: heroBadge,
        hero_titulo: heroTitulo,
        hero_destaque: heroDestaque,
        hero_subtitulo: heroSubtitulo,
        hero_cta: heroCta,
        hero_cta_secundario: heroCtaSecundario,
        hero_imagem: heroImagem,
        secao_colecao_badge: secaoColecaoBadge,
        secao_colecao_titulo: secaoColecaoTitulo,
        diferenciais_badge: diferenciaisBadge,
        diferenciais_titulo: diferenciaisTitulo,
        diferenciais_subtitulo: diferenciaisSubtitulo,
        diferenciais,
        rodape_linha: rodapeLinha,
      });
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluirLoja(e: FormEvent) {
    e.preventDefault();
    if (!loja || confirmacaoExclusao !== loja.slug) return;

    setExcluindoLoja(true);
    setErroExclusao('');
    try {
      await onExcluirLoja(confirmacaoExclusao);
    } catch (erro) {
      setErroExclusao(
        erro instanceof Error ? erro.message : 'Não foi possível excluir a loja.'
      );
    } finally {
      setExcluindoLoja(false);
    }
  }

  const variaveisPreview = {
    '--cor-primaria': corPrimaria,
    '--cor-secundaria': corSecundaria,
    '--cor-fundo': corFundo,
    '--cor-texto': corTexto,
  } as CSSProperties;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-[10px] uppercase tracking-[0.28em] text-silver">
            Identidade &amp; Conteúdo da Vitrine
          </span>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight text-ink-primary">
            Aparência &amp; Tema
          </h1>
          <p className="mt-1 text-xs font-light text-ink-secondary">
            Personalize cores, banner, categorias e diferenciais de{' '}
            <span className="font-mono text-silver">/{slug || 'sua-loja'}</span> para qualquer
            segmento
          </p>
        </div>

        {loja?.slug && (
          <button
            type="button"
            onClick={() => navegar(`/${loja.slug}`)}
            className="inline-flex items-center gap-1.5 self-start border border-hairline bg-graphite px-4 py-2.5 text-[11px] uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary sm:self-auto whitespace-nowrap shrink-0"
          >
            <span>Abrir vitrine ao vivo</span>
            <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5]" />
          </button>
        )}
      </div>

      {!carregandoProdutos && !temProdutoAtivo && (
        <section className="flex flex-col justify-between gap-4 border border-hairline bg-graphite p-5 sm:flex-row sm:items-center">
          <div>
            <span className="text-[10px] uppercase tracking-[0.28em] text-silver">
              Próximo passo
            </span>
            <h2 className="mt-1 font-serif text-xl font-normal text-ink-primary">
              Cadastre o primeiro produto
            </h2>
            <p className="mt-1 max-w-2xl text-xs font-light leading-relaxed text-ink-secondary">
              Adicione pelo menos um produto ativo para que os clientes encontrem itens na sua
              vitrine pública.
            </p>
          </div>
          <button
            type="button"
            onClick={onAbrirNovoProduto}
            className="inline-flex shrink-0 items-center justify-center gap-2 bg-silver-light px-5 py-3 text-[11px] font-semibold uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary"
          >
            <Plus className="h-4 w-4 stroke-[2]" />
            <span>Cadastrar primeiro produto</span>
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Formulário em Abas */}
        <form
          onSubmit={handleSubmit}
          className="border border-hairline bg-graphite xl:col-span-6"
        >
          {/* Navegação das Abas */}
          <div className="grid grid-cols-2 border-b border-hairline bg-onyx sm:grid-cols-4">
            {(
              [
                { id: 'marca', label: 'Marca & Tema' },
                { id: 'banner', label: 'Banner' },
                { id: 'catalogo', label: 'Categorias' },
                { id: 'diferenciais', label: 'Diferenciais' },
              ] as const
            ).map((aba) => (
              <button
                key={aba.id}
                type="button"
                onClick={() => setAbaAtiva(aba.id)}
                className={`border-b-2 px-3 py-3 text-[10px] uppercase tracking-luxury transition-colors whitespace-nowrap ${
                  abaAtiva === aba.id
                    ? 'border-silver-light bg-graphite font-semibold text-ink-primary'
                    : 'border-transparent text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {aba.label}
              </button>
            ))}
          </div>

          <div className="space-y-5 p-6">
            {/* ABA 1: MARCA & TEMA */}
            {abaAtiva === 'marca' && (
              <>
                <div className="border border-hairline bg-onyx p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="select-nicho"
                      className="text-[10px] font-medium uppercase tracking-luxury text-silver"
                    >
                      Segmento / Modelo de Nicho
                    </label>
                    <span className="text-[10px] font-light text-ink-secondary">
                      Preenche textos e categorias
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      id="select-nicho"
                      value={nicho}
                      onChange={(e) => setNicho(e.target.value)}
                      className="flex-1 border border-hairline bg-graphite px-3 py-2 text-xs text-ink-primary focus:border-silver focus:outline-none"
                    >
                      {PRESETS_NICHO.map((preset) => (
                        <option key={preset.id} value={preset.id} className="bg-graphite">
                          {preset.nome}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => aplicarModeloDeNicho(nicho)}
                      className="border border-hairline bg-graphite px-3.5 py-2 text-[10px] uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary whitespace-nowrap shrink-0"
                    >
                      Aplicar Textos do Nicho
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Nome da loja
                    </label>
                    <input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Subtítulo da marca
                    </label>
                    <input
                      type="text"
                      value={subtituloMarca}
                      onChange={(e) => setSubtituloMarca(e.target.value)}
                      placeholder="Ex.: Prata 925, Moda Autoral..."
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Slug da vitrine
                    </label>
                    <div className="flex items-center border border-hairline bg-onyx px-3 focus-within:border-silver">
                      <span className="font-mono text-xs text-ink-secondary">/</span>
                      <input
                        type="text"
                        value={slug}
                        onChange={(e) =>
                          setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
                        }
                        className="w-full bg-transparent py-2.5 pl-1 font-mono text-sm text-ink-primary focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      WhatsApp comercial
                    </label>
                    <input
                      type="text"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="5511998423190"
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 font-mono text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    URL do logotipo (opcional)
                  </label>
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://... (deixe vazio para assinatura tipográfica)"
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 font-mono text-xs text-silver placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                  />
                </div>

                <div className="space-y-3.5 border-t border-hairline pt-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-normal text-ink-primary">
                      Variáveis CSS do Tema
                    </h2>
                    <button
                      type="button"
                      onClick={() => aplicarPresetPaleta(PRESETS_PALETA[0])}
                      className="inline-flex items-center gap-1 text-[10px] uppercase tracking-luxury text-ink-secondary transition-colors hover:text-ink-primary"
                    >
                      <RotateCcw className="h-3 w-3 stroke-[1.5]" />
                      <span>Padrão</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {PRESETS_PALETA.map((preset) => (
                      <button
                        key={preset.nome}
                        type="button"
                        onClick={() => aplicarPresetPaleta(preset)}
                        className="flex items-center gap-2 border border-hairline bg-onyx p-2 text-left transition-colors hover:border-silver"
                      >
                        <div className="flex shrink-0 -space-x-1">
                          <span
                            className="h-4 w-4 rounded-full border border-hairline"
                            style={{ backgroundColor: preset.cor_fundo }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-hairline"
                            style={{ backgroundColor: preset.cor_primaria }}
                          />
                        </div>
                        <span className="truncate text-[11px] text-silver">{preset.nome}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        label: '--cor-primaria',
                        sub: 'Botões e acentos',
                        valor: corPrimaria,
                        setter: setCorPrimaria,
                      },
                      {
                        label: '--cor-secundaria',
                        sub: 'Subtítulos e detalhes',
                        valor: corSecundaria,
                        setter: setCorSecundaria,
                      },
                      {
                        label: '--cor-fundo',
                        sub: 'Fundo da vitrine',
                        valor: corFundo,
                        setter: setCorFundo,
                      },
                      {
                        label: '--cor-texto',
                        sub: 'Tipografia principal',
                        valor: corTexto,
                        setter: setCorTexto,
                      },
                    ].map((campo) => (
                      <div
                        key={campo.label}
                        className="space-y-2 border border-hairline bg-onyx p-3"
                      >
                        <div>
                          <p className="font-mono text-[10px] text-silver">{campo.label}</p>
                          <p className="text-[10px] font-light text-ink-secondary">{campo.sub}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={campo.valor}
                            onChange={(e) => campo.setter(e.target.value.toUpperCase())}
                            aria-label={campo.label}
                            className="h-7 w-7 cursor-pointer border-0 bg-transparent p-0"
                          />
                          <input
                            type="text"
                            value={campo.valor}
                            onChange={(e) => campo.setter(e.target.value.toUpperCase())}
                            maxLength={7}
                            className="w-full bg-transparent font-mono text-xs uppercase text-ink-primary focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ABA 2: BANNER PRINCIPAL */}
            {abaAtiva === 'banner' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif text-lg font-normal text-ink-primary">
                    Banner Editorial (Topo)
                  </h2>
                  <p className="mt-0.5 text-xs font-light text-ink-secondary">
                    Defina a chamada principal, os botões e a fotografia de capa da sua loja
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Etiqueta superior (Kicker)
                  </label>
                  <input
                    type="text"
                    value={heroBadge}
                    onChange={(e) => setHeroBadge(e.target.value)}
                    placeholder="Ex.: Coleção Atemporal / Nova Temporada"
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Título (linha 1)
                    </label>
                    <input
                      type="text"
                      value={heroTitulo}
                      onChange={(e) => setHeroTitulo(e.target.value)}
                      placeholder="Ex.: Brilho silencioso."
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Destaque em itálico (linha 2)
                    </label>
                    <input
                      type="text"
                      value={heroDestaque}
                      onChange={(e) => setHeroDestaque(e.target.value)}
                      placeholder="Ex.: Presença eterna."
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Descrição do banner
                  </label>
                  <textarea
                    rows={3}
                    value={heroSubtitulo}
                    onChange={(e) => setHeroSubtitulo(e.target.value)}
                    placeholder="Descreva a proposta de valor da sua marca..."
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Botão principal
                    </label>
                    <input
                      type="text"
                      value={heroCta}
                      onChange={(e) => setHeroCta(e.target.value)}
                      placeholder="Ver Coleção"
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Botão secundário
                    </label>
                    <input
                      type="text"
                      value={heroCtaSecundario}
                      onChange={(e) => setHeroCtaSecundario(e.target.value)}
                      placeholder="Garantia & Qualidade"
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    URL da imagem do banner (opcional)
                  </label>
                  <input
                    type="text"
                    value={heroImagem}
                    onChange={(e) => setHeroImagem(e.target.value)}
                    placeholder="https://... ou deixe vazio para fundo editorial escuro"
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 font-mono text-xs text-silver placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* ABA 3: CATEGORIAS & CATÁLOGO */}
            {abaAtiva === 'catalogo' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-lg font-normal text-ink-primary">
                    Categorias &amp; Especificações
                  </h2>
                  <p className="mt-0.5 text-xs font-light text-ink-secondary">
                    As categorias abaixo alimentam a navbar, os filtros da vitrine e o cadastro de
                    produtos
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Adicionar nova categoria
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={novaCategoria}
                      onChange={(e) => setNovaCategoria(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          adicionarCategoria();
                        }
                      }}
                      placeholder="Ex.: Vestidos, Perfumes, Tênis..."
                      className="flex-1 border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={adicionarCategoria}
                      className="inline-flex items-center gap-1.5 border border-hairline bg-onyx px-4 py-2.5 text-[11px] uppercase tracking-luxury text-silver-light transition-colors hover:border-silver hover:text-ink-primary whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[1.75]" />
                      <span>Adicionar</span>
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {categorias.map((cat) => (
                      <span
                        key={cat}
                        className="inline-flex items-center gap-2 border border-hairline bg-onyx px-3 py-1.5 text-xs text-ink-primary"
                      >
                        <span>{cat}</span>
                        <button
                          type="button"
                          onClick={() => removerCategoria(cat)}
                          aria-label={`Remover categoria ${cat}`}
                          className="text-ink-secondary transition-colors hover:text-red-400"
                        >
                          <X className="h-3.5 w-3.5 stroke-[1.5]" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-hairline pt-4 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Rótulo do detalhe do produto
                    </label>
                    <input
                      type="text"
                      value={rotuloEspecificacao}
                      onChange={(e) => setRotuloEspecificacao(e.target.value)}
                      placeholder="Ex.: Material, Tecido, Marca, Modelo..."
                      className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] font-light text-ink-secondary">
                      Nome do campo auxiliar no cadastro de produtos (ex.: &ldquo;Material&rdquo;
                      para joias ou &ldquo;Tecido / Marca&rdquo; para moda).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                        Etiqueta da seção catálogo
                      </label>
                      <input
                        type="text"
                        value={secaoColecaoBadge}
                        onChange={(e) => setSecaoColecaoBadge(e.target.value)}
                        className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                        Título da seção catálogo
                      </label>
                      <input
                        type="text"
                        value={secaoColecaoTitulo}
                        onChange={(e) => setSecaoColecaoTitulo(e.target.value)}
                        className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ABA 4: DIFERENCIAIS & RODAPÉ */}
            {abaAtiva === 'diferenciais' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif text-lg font-normal text-ink-primary">
                    Seção de Confiança &amp; Rodapé
                  </h2>
                  <p className="mt-0.5 text-xs font-light text-ink-secondary">
                    Adapte os 4 pilares de garantia e a assinatura inferior ao seu segmento
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Etiqueta superior
                    </label>
                    <input
                      type="text"
                      value={diferenciaisBadge}
                      onChange={(e) => setDiferenciaisBadge(e.target.value)}
                      className="w-full border border-hairline bg-onyx px-3.5 py-2 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                      Título da seção
                    </label>
                    <input
                      type="text"
                      value={diferenciaisTitulo}
                      onChange={(e) => setDiferenciaisTitulo(e.target.value)}
                      className="w-full border border-hairline bg-onyx px-3.5 py-2 text-sm text-ink-primary focus:border-silver focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Texto de apoio
                  </label>
                  <input
                    type="text"
                    value={diferenciaisSubtitulo}
                    onChange={(e) => setDiferenciaisSubtitulo(e.target.value)}
                    className="w-full border border-hairline bg-onyx px-3.5 py-2 text-sm text-ink-primary focus:border-silver focus:outline-none"
                  />
                </div>

                <div className="space-y-3">
                  {diferenciais.map((item, idx) => (
                    <div key={idx} className="space-y-2.5 border border-hairline bg-onyx p-3.5">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <select
                          aria-label={`Ícone do diferencial ${idx + 1}`}
                          value={item.icone}
                          onChange={(e) =>
                            atualizarDiferencial(idx, 'icone', e.target.value)
                          }
                          className="border border-hairline bg-graphite px-2.5 py-2 text-xs text-ink-primary focus:border-silver focus:outline-none sm:col-span-4"
                        >
                          {OPCOES_ICONE.map((op) => (
                            <option key={op.valor} value={op.valor} className="bg-graphite">
                              {op.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={item.titulo}
                          onChange={(e) => atualizarDiferencial(idx, 'titulo', e.target.value)}
                          placeholder={`Título do pilar ${idx + 1}`}
                          className="border border-hairline bg-graphite px-3 py-2 text-xs text-ink-primary focus:border-silver focus:outline-none sm:col-span-8"
                        />
                      </div>
                      <input
                        type="text"
                        value={item.descricao}
                        onChange={(e) =>
                          atualizarDiferencial(idx, 'descricao', e.target.value)
                        }
                        placeholder="Descrição curta do diferencial"
                        className="w-full border border-hairline bg-graphite px-3 py-2 text-xs text-ink-secondary focus:border-silver focus:text-ink-primary focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="border-t border-hairline pt-4">
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Linha de destaque no rodapé
                  </label>
                  <input
                    type="text"
                    value={rodapeLinha}
                    onChange={(e) => setRodapeLinha(e.target.value)}
                    placeholder="Ex.: Atendimento Direto | Troca Fácil | Entrega Rápida"
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={salvando}
              className="flex w-full items-center justify-center gap-2 bg-silver-light px-4 py-3 text-xs font-semibold uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary disabled:opacity-50"
            >
              <Check className="h-4 w-4 stroke-[2]" />
              <span>{salvando ? 'Salvando...' : 'Salvar Alterações e Publicar'}</span>
            </button>
          </div>
        </form>

        {/* Prévia ao Vivo */}
        <section className="overflow-hidden border border-hairline bg-graphite xl:col-span-6 xl:sticky xl:top-24">
          <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
            <div>
              <h2 className="font-serif text-lg font-normal text-ink-primary">
                Prévia ao Vivo
              </h2>
              <p className="text-xs font-light text-ink-secondary">
                Reflexo imediato da vitrine pública com suas alterações
              </p>
            </div>
            <span className="font-mono text-xs text-ink-secondary">
              /{slug || 'sua-loja'}
            </span>
          </div>

          <div
            style={{
              ...variaveisPreview,
              backgroundColor: 'var(--cor-fundo)',
              color: 'var(--cor-texto)',
            }}
            className="space-y-6 p-6 transition-colors duration-200"
          >
            {/* Mini Navbar */}
            <div className="flex items-center justify-between border-b border-hairline pb-4">
              <div className="leading-none">
                <span className="block font-serif text-xl font-medium tracking-editorial">
                  {nome || 'Sua Loja'}
                </span>
                {subtituloMarca && (
                  <span
                    className="mt-1 block text-[9px] font-light uppercase tracking-[0.28em]"
                    style={{ color: 'var(--cor-secundaria)' }}
                  >
                    {subtituloMarca}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4 text-[10px] uppercase tracking-luxury opacity-80">
                <span>Coleção</span>
                {categorias.slice(0, 2).map((cat) => (
                  <span key={cat} className="hidden sm:inline">
                    {cat}
                  </span>
                ))}
                <ShoppingBag className="h-4 w-4 stroke-[1.5]" />
              </div>
            </div>

            {/* Mini Hero */}
            <div className="relative overflow-hidden border border-hairline p-6">
              {heroImagem ? (
                <img
                  src={heroImagem}
                  alt="Prévia do banner"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover opacity-55"
                />
              ) : (
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 80% 30%, rgba(192,192,192,0.14), transparent 55%)',
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-onyx via-onyx/80 to-onyx/25" />
              <div className="relative z-10 max-w-sm space-y-3">
                {heroBadge && (
                  <p
                    className="text-[10px] uppercase tracking-[0.28em]"
                    style={{ color: 'var(--cor-secundaria)' }}
                  >
                    {heroBadge}
                  </p>
                )}
                <h3 className="font-serif text-2xl font-normal leading-tight">
                  {heroTitulo || nome}{' '}
                  {heroDestaque && (
                    <span className="block italic" style={{ color: 'var(--cor-primaria)' }}>
                      {heroDestaque}
                    </span>
                  )}
                </h3>
                {heroSubtitulo && (
                  <p className="line-clamp-2 text-[11px] font-light opacity-75">
                    {heroSubtitulo}
                  </p>
                )}
                <span
                  className="inline-block px-4 py-2 text-[10px] font-medium uppercase tracking-luxury"
                  style={{
                    backgroundColor: 'var(--cor-primaria)',
                    color: 'var(--cor-fundo)',
                  }}
                >
                  {heroCta || 'Ver Catálogo'}
                </span>
              </div>
            </div>

            {/* Mini Catálogo + Categorias */}
            <div>
              <p
                className="text-[9px] uppercase tracking-[0.26em]"
                style={{ color: 'var(--cor-secundaria)' }}
              >
                {secaoColecaoBadge || 'Catálogo'}
              </p>
              <p className="mt-1 font-serif text-lg">{secaoColecaoTitulo || 'Nossos Produtos'}</p>

              <div className="mt-3 grid grid-cols-2 gap-3.5">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden border border-hairline bg-graphite"
                  >
                    <ImagemJoia
                      src={nicho === 'joias' ? IMAGENS_ESTUDIO_PRESETS[idx].url : ''}
                      alt={`Prévia item ${idx + 1}`}
                      className="aspect-[4/3] w-full"
                    />
                    <div className="p-3">
                      <p
                        className="text-[9px] uppercase tracking-[0.2em]"
                        style={{ color: 'var(--cor-secundaria)' }}
                      >
                        {categorias[idx] || 'Destaque'}
                      </p>
                      <p className="mt-1 truncate font-serif text-sm">
                        {idx === 0 ? 'Produto Destaque 01' : 'Produto Destaque 02'}
                      </p>
                      <p className="mt-1.5 font-mono text-xs tabular-nums">
                        {formatarMoeda(idx === 0 ? 249.9 : 389)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mini Diferenciais */}
            {diferenciais.length > 0 && (
              <div className="grid grid-cols-2 gap-px border border-hairline bg-hairline">
                {diferenciais.slice(0, 2).map((item, idx) => {
                  const Icone = MAPA_ICONES_PREVIEW[item.icone] || Award;
                  return (
                    <div key={idx} className="bg-graphite p-3.5">
                      <Icone className="h-4 w-4 stroke-[1.5] text-silver" />
                      <p className="mt-2 truncate font-serif text-xs text-ink-primary">
                        {item.titulo}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[10px] font-light text-ink-secondary">
                        {item.descricao}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {podeExcluirLoja && loja && (
        <section className="border border-red-500/30 bg-red-500/5 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-red-300">Zona de perigo</h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-secondary">
                Excluir a loja remove permanentemente sua vitrine, produtos, pedidos e contas
                administrativas. Esta ação não pode ser desfeita.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmacaoExclusao('');
                setErroExclusao('');
                setModalExclusaoAberto(true);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 border border-red-500/50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-luxury text-red-300 transition-colors hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" />
              Excluir loja
            </button>
          </div>
        </section>
      )}

      {modalExclusaoAberto && loja && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="excluir-loja-titulo"
        >
          <form
            onSubmit={handleExcluirLoja}
            className="w-full max-w-md space-y-5 border border-red-500/30 bg-graphite p-6 shadow-2xl"
          >
            <div>
              <h2 id="excluir-loja-titulo" className="font-serif text-xl text-ink-primary">
                Excluir {loja.nome}?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                Isso apagará permanentemente a loja e todos os seus dados. Para confirmar, digite
                o endereço da loja: <span className="font-mono text-red-300">{loja.slug}</span>
              </p>
            </div>

            <input
              autoFocus
              type="text"
              value={confirmacaoExclusao}
              onChange={(e) => setConfirmacaoExclusao(e.target.value)}
              aria-label="Digite o endereço da loja para confirmar a exclusão"
              className="w-full border border-hairline bg-onyx px-3.5 py-2.5 font-mono text-sm text-ink-primary focus:border-red-400 focus:outline-none"
            />
            {erroExclusao && <p className="text-xs text-red-300">{erroExclusao}</p>}

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={excluindoLoja}
                onClick={() => setModalExclusaoAberto(false)}
                className="border border-hairline px-4 py-2 text-[11px] uppercase tracking-luxury text-ink-secondary transition-colors hover:border-silver hover:text-ink-primary disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={excluindoLoja || confirmacaoExclusao !== loja.slug}
                className="bg-red-600 px-4 py-2 text-[11px] font-semibold uppercase tracking-luxury text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {excluindoLoja ? 'Excluindo...' : 'Excluir permanentemente'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
