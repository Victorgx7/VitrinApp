export type StatusVenda = 'pendente' | 'pago' | 'enviado' | 'cancelado';

export type IconeDiferencial =
  | 'award'
  | 'sparkles'
  | 'shield'
  | 'truck'
  | 'star'
  | 'check'
  | 'clock'
  | 'heart';

export type NichoLoja =
  | 'joias'
  | 'moda'
  | 'cosmeticos'
  | 'calcados'
  | 'eletronicos'
  | 'geral';

export interface DiferencialLoja {
  icone: IconeDiferencial;
  titulo: string;
  descricao: string;
}

export interface Loja {
  id: number;
  slug: string;
  nome: string;
  nicho: NichoLoja | string;
  subtitulo_marca: string;
  rotulo_especificacao: string;
  whatsapp: string;
  logo_url: string;
  cor_primaria: string;
  cor_secundaria: string;
  cor_fundo: string;
  cor_texto: string;
  categorias: string[];
  hero_badge: string;
  hero_titulo: string;
  hero_destaque: string;
  hero_subtitulo: string;
  hero_cta: string;
  hero_cta_secundario: string;
  hero_imagem: string;
  secao_colecao_badge: string;
  secao_colecao_titulo: string;
  diferenciais_badge: string;
  diferenciais_titulo: string;
  diferenciais_subtitulo: string;
  diferenciais: DiferencialLoja[];
  rodape_linha: string;
  criado_em: string;
}

export interface Produto {
  id: number;
  loja_id: number;
  nome: string;
  categoria: string;
  material?: string;
  tamanhos?: number[];
  preco: number;
  estoque: number;
  ativo: boolean;
  imagem: string;
  criado_em: string;
}

export interface VendaItem {
  id: number;
  venda_id: number;
  produto_id: number;
  produto_nome: string;
  tamanho?: number | null;
  quantidade: number;
  preco_unitario: number;
}

export interface Venda {
  id: number;
  loja_id: number;
  cliente: string;
  whatsapp: string;
  total: number;
  status: StatusVenda;
  estoque_baixado?: boolean;
  criado_em: string;
  itens: VendaItem[];
}

export interface UsuarioAdmin {
  id?: number;
  loja_id: number;
  nome: string;
  cargo: string;
  email: string;
  papel?: string;
  iniciais: string;
}

export interface PontoGrafico {
  label: string;
  valor: number;
  pedidos: number;
}

export interface ResumoDashboard {
  periodo: number;
  loja: Loja;
  usuario: UsuarioAdmin;
  kpis: {
    faturamentoTotal: number;
    pedidosRealizados: number;
    ticketMedio: number;
    estoqueBaixo: number;
  };
  vendasRecentes: Venda[];
  serieGrafico: PontoGrafico[];
  alertas: {
    estoqueBaixo: { id: number; nome: string; estoque: number }[];
    pedidosPendentes: { id: number; cliente: string; total: number }[];
  };
}

export interface ToastMensagem {
  id: number;
  tipo: 'sucesso' | 'erro' | 'info';
  texto: string;
}

export interface PresetNicho {
  id: NichoLoja;
  nome: string;
  subtitulo_marca: string;
  rotulo_especificacao: string;
  sugestoes_especificacao: string[];
  categorias: string[];
  cor_primaria: string;
  cor_secundaria: string;
  cor_fundo: string;
  cor_texto: string;
  hero_badge: string;
  hero_titulo: string;
  hero_destaque: string;
  hero_subtitulo: string;
  hero_cta: string;
  hero_cta_secundario: string;
  hero_imagem: string;
  secao_colecao_badge: string;
  secao_colecao_titulo: string;
  diferenciais_badge: string;
  diferenciais_titulo: string;
  diferenciais_subtitulo: string;
  diferenciais: DiferencialLoja[];
  rodape_linha: string;
}

export const HERO_CAMPANHA_URL = '/src/assets/images/hero_noir_prata_1797913141587.jpg';

export function ehCategoriaTenis(categoria: string): boolean {
  return String(categoria || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase() === 'tenis';
}

export const PRESETS_NICHO: PresetNicho[] = [
  {
    id: 'joias',
    nome: 'Joias & Semijoias',
    subtitulo_marca: 'Prata 925',
    rotulo_especificacao: 'Material',
    sugestoes_especificacao: ['Prata 925', 'Banho de Ouro 18k', 'Ródio Branco', 'Aço Inox'],
    categorias: ['Anéis', 'Colares', 'Brincos', 'Pulseiras', 'Conjuntos', 'Pingentes'],
    cor_primaria: '#E5E5E5',
    cor_secundaria: '#C0C0C0',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
    hero_badge: 'Coleção Atemporal',
    hero_titulo: 'Brilho silencioso.',
    hero_destaque: 'Presença eterna.',
    hero_subtitulo:
      'Joias minimalistas em Prata 925 legítima e vitalícia, desenhadas para atravessar tendências com absoluta sofisticação.',
    hero_cta: 'Ver Coleção',
    hero_cta_secundario: 'Garantia & Qualidade',
    hero_imagem: HERO_CAMPANHA_URL,
    secao_colecao_badge: 'Curadoria Exclusiva',
    secao_colecao_titulo: 'Nossa Coleção',
    diferenciais_badge: 'Nossa Garantia',
    diferenciais_titulo: 'Excelência em cada detalhe',
    diferenciais_subtitulo:
      'Compromisso rigoroso com pureza dos metais, acabamento artesanal e experiência impecável do pedido ao unboxing.',
    diferenciais: [
      {
        icone: 'award',
        titulo: 'Prata 925 legítima',
        descricao:
          'Peças confeccionadas em prata de lei maciça com certificado de autenticidade e brilho duradouro.',
      },
      {
        icone: 'sparkles',
        titulo: 'Garantia vitalícia em nossas peças',
        descricao:
          'Garantia de por vida no teor da prata em todas as nossas peças, com suporte dedicado pós-compra.',
      },
      {
        icone: 'shield',
        titulo: 'Hipoalergênico (Níquel Free)',
        descricao:
          'Ligas livres de níquel e metais agressivos, pensadas para conforto absoluto em peles sensíveis.',
      },
      {
        icone: 'truck',
        titulo: 'Envio seguro e rápido',
        descricao:
          'Embalagem rígida discreta, rastreamento completo em todo o Brasil e proteção integral até a entrega.',
      },
    ],
    rodape_linha: 'Prata 925 | Garantia Vitalícia | Entrega Rápida',
  },
  {
    id: 'moda',
    nome: 'Moda & Vestuário',
    subtitulo_marca: 'Moda Autoral',
    rotulo_especificacao: 'Tecido / Linha',
    sugestoes_especificacao: ['Algodão Egípcio', 'Linho Puro', 'Alfaiataria', 'Malha Premium'],
    categorias: ['Vestidos', 'Camisas', 'Calças', 'Conjuntos', 'Casacos'],
    cor_primaria: '#E5E5E5',
    cor_secundaria: '#B5B0A8',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
    hero_badge: 'Nova Temporada',
    hero_titulo: 'Corte preciso.',
    hero_destaque: 'Caimento impecável.',
    hero_subtitulo:
      'Peças essenciais de guarda-roupa produzidas em tiragem limitada, com tecidos nobres e atendimento consultivo pelo WhatsApp.',
    hero_cta: 'Explorar Peças',
    hero_cta_secundario: 'Diferenciais',
    hero_imagem: '',
    secao_colecao_badge: 'Seleção da Temporada',
    secao_colecao_titulo: 'Catálogo de Roupas',
    diferenciais_badge: 'Atendimento & Qualidade',
    diferenciais_titulo: 'Feito para vestir bem',
    diferenciais_subtitulo:
      'Consultoria de tamanhos direto no WhatsApp, tecidos selecionados e troca facilitada em todo o Brasil.',
    diferenciais: [
      {
        icone: 'sparkles',
        titulo: 'Tecidos Selecionados',
        descricao: 'Matérias-primas confortáveis com toque macio, durabilidade e acabamento de alfaiataria.',
      },
      {
        icone: 'check',
        titulo: 'Consultoria de Medidas',
        descricao: 'Ajudamos você a escolher o caimento ideal antes de finalizar seu pedido no WhatsApp.',
      },
      {
        icone: 'shield',
        titulo: 'Primeira Troca Fácil',
        descricao: 'Processo transparente e ágil para trocas de numeração ou modelo sem burocracia.',
      },
      {
        icone: 'truck',
        titulo: 'Envio para Todo o Brasil',
        descricao: 'Despacho ágil com código de rastreio enviado diretamente no seu WhatsApp.',
      },
    ],
    rodape_linha: 'Moda Autoral | Troca Facilitada | Envio para todo o Brasil',
  },
  {
    id: 'cosmeticos',
    nome: 'Beleza & Cosméticos',
    subtitulo_marca: 'Skincare & Perfumaria',
    rotulo_especificacao: 'Marca / Ativo',
    sugestoes_especificacao: ['Vegano', 'Dermatológico', 'Eau de Parfum', 'Edição Limitada'],
    categorias: ['Skincare', 'Perfumes', 'Maquiagem', 'Cabelos', 'Kits'],
    cor_primaria: '#D4AF37',
    cor_secundaria: '#C0C0C0',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
    hero_badge: 'Ritual de Cuidado',
    hero_titulo: 'Beleza essencial.',
    hero_destaque: 'Resultados reais.',
    hero_subtitulo:
      'Fórmulas selecionadas, fragrâncias marcantes e orientação personalizada para montar sua rotina de autocuidado.',
    hero_cta: 'Ver Produtos',
    hero_cta_secundario: 'Nossos Pilares',
    hero_imagem: '',
    secao_colecao_badge: 'Curadoria de Beleza',
    secao_colecao_titulo: 'Linha Completa',
    diferenciais_badge: 'Compromisso',
    diferenciais_titulo: 'Cuidado em cada fórmula',
    diferenciais_subtitulo:
      'Produtos originais, armazenados corretamente e selecionados com foco em desempenho e segurança.',
    diferenciais: [
      {
        icone: 'award',
        titulo: 'Procedência Garantida',
        descricao: 'Trabalhamos apenas com produtos 100% originais, lacrados e com validade rigorosamente conferida.',
      },
      {
        icone: 'heart',
        titulo: 'Indicação Personalizada',
        descricao: 'Nossa equipe recomenda a combinação ideal para seu tipo de pele ou perfil olfativo.',
      },
      {
        icone: 'shield',
        titulo: 'Embalagem Protegida',
        descricao: 'Frascos acondicionados com proteção reforçada para chegarem intactos ao destino.',
      },
      {
        icone: 'truck',
        titulo: 'Entrega Expressa',
        descricao: 'Separação rápida do pedido logo após a confirmação pelo WhatsApp.',
      },
    ],
    rodape_linha: 'Produtos Originais | Atendimento Consultivo | Envio Seguro',
  },
  {
    id: 'calcados',
    nome: 'Calçados & Bolsas',
    subtitulo_marca: 'Couro & Design',
    rotulo_especificacao: 'Acabamento',
    sugestoes_especificacao: ['Couro Legítimo', 'Camurça', 'Edição Limitada', 'Conforto Anatômico'],
    categorias: ['Tênis', 'Sandálias', 'Botas', 'Bolsas', 'Acessórios'],
    cor_primaria: '#E5E5E5',
    cor_secundaria: '#C0C0C0',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
    hero_badge: 'Design & Conforto',
    hero_titulo: 'Passos firmes.',
    hero_destaque: 'Assinatura marcante.',
    hero_subtitulo:
      'Calçados e bolsas com acabamento artesanal, conforto prolongado e atendimento rápido para reserva da sua numeração.',
    hero_cta: 'Ver Modelos',
    hero_cta_secundario: 'Qualidade',
    hero_imagem: '',
    secao_colecao_badge: 'Vitrine Selecionada',
    secao_colecao_titulo: 'Modelos Disponíveis',
    diferenciais_badge: 'Por que escolher',
    diferenciais_titulo: 'Conforto que acompanha o ritmo',
    diferenciais_subtitulo:
      'Materiais duráveis, palminhas anatômicas e conferência de numeração antes do envio.',
    diferenciais: [
      {
        icone: 'award',
        titulo: 'Acabamento Superior',
        descricao: 'Costuras reforçadas e materiais selecionados para resistir ao uso diário.',
      },
      {
        icone: 'check',
        titulo: 'Confirmação de Numeração',
        descricao: 'Conferimos forma e medidas com você no WhatsApp antes de despachar.',
      },
      {
        icone: 'shield',
        titulo: 'Troca Garantida',
        descricao: 'Precisou ajustar o tamanho? Fazemos a troca de forma simples e rápida.',
      },
      {
        icone: 'truck',
        titulo: 'Entrega com Rastreio',
        descricao: 'Acompanhe seu pedido do preparo até a chegada na sua porta.',
      },
    ],
    rodape_linha: 'Acabamento Premium | Troca Garantida | Envio Rápido',
  },
  {
    id: 'eletronicos',
    nome: 'Tecnologia & Gadgets',
    subtitulo_marca: 'Tech & Áudio',
    rotulo_especificacao: 'Marca / Modelo',
    sugestoes_especificacao: ['Original Lacrado', 'Garantia 12 Meses', 'Linha Pro', 'Bluetooth 5.3'],
    categorias: ['Áudio', 'Smartwatches', 'Acessórios', 'Periféricos', 'Carregadores'],
    cor_primaria: '#E5E5E5',
    cor_secundaria: '#9E9E9E',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
    hero_badge: 'Performance & Design',
    hero_titulo: 'Tecnologia precisa.',
    hero_destaque: 'Uso sem atrito.',
    hero_subtitulo:
      'Seleção curada de dispositivos, áudio e acessórios originais com garantia, nota fiscal e suporte técnico ágil.',
    hero_cta: 'Explorar Catálogo',
    hero_cta_secundario: 'Garantia & Suporte',
    hero_imagem: '',
    secao_colecao_badge: 'Pronta Entrega',
    secao_colecao_titulo: 'Catálogo Tech',
    diferenciais_badge: 'Segurança na Compra',
    diferenciais_titulo: 'Confiança técnica de ponta a ponta',
    diferenciais_subtitulo:
      'Equipamentos testados, garantia real e atendimento direto com especialistas via WhatsApp.',
    diferenciais: [
      {
        icone: 'shield',
        titulo: 'Garantia Real',
        descricao: 'Todos os produtos contam com garantia contra defeitos e suporte pós-venda dedicado.',
      },
      {
        icone: 'clock',
        titulo: 'Envio no Mesmo Dia',
        descricao: 'Pedidos confirmados até as 15h seguem em expedição prioritária.',
      },
      {
        icone: 'star',
        titulo: 'Curadoria Testada',
        descricao: 'Selecionamos apenas marcas reconhecidas por desempenho e durabilidade.',
      },
      {
        icone: 'truck',
        titulo: 'Frete Segurado',
        descricao: 'Transporte com seguro total contra extravio ou avaria até a entrega.',
      },
    ],
    rodape_linha: 'Garantia Real | Pronta Entrega | Suporte Direto',
  },
  {
    id: 'geral',
    nome: 'Loja Geral / Outro Nicho',
    subtitulo_marca: 'Loja Oficial',
    rotulo_especificacao: 'Marca / Detalhe',
    sugestoes_especificacao: ['Linha Premium', 'Edição Especial', 'Mais Vendido', 'Pronta Entrega'],
    categorias: ['Destaques', 'Lançamentos', 'Kits', 'Acessórios'],
    cor_primaria: '#E5E5E5',
    cor_secundaria: '#C0C0C0',
    cor_fundo: '#0A0A0A',
    cor_texto: '#F2F2F2',
    hero_badge: 'Vitrine Oficial',
    hero_titulo: 'Seleção exclusiva.',
    hero_destaque: 'Atendimento direto.',
    hero_subtitulo:
      'Monte sua sacola online e finalize diretamente pelo WhatsApp com atendimento ágil, transparente e personalizado.',
    hero_cta: 'Ver Catálogo',
    hero_cta_secundario: 'Nossos Diferenciais',
    hero_imagem: '',
    secao_colecao_badge: 'Catálogo Online',
    secao_colecao_titulo: 'Nossos Produtos',
    diferenciais_badge: 'Diferenciais',
    diferenciais_titulo: 'Compromisso com você',
    diferenciais_subtitulo:
      'Qualidade verificada, agilidade no atendimento e segurança em cada etapa do seu pedido.',
    diferenciais: [
      {
        icone: 'award',
        titulo: 'Qualidade Selecionada',
        descricao: 'Produtos revisados individualmente antes do envio para garantir sua satisfação.',
      },
      {
        icone: 'clock',
        titulo: 'Atendimento Ágil',
        descricao: 'Fale direto com nossa equipe no WhatsApp para tirar dúvidas e concluir seu pedido.',
      },
      {
        icone: 'shield',
        titulo: 'Compra Segura',
        descricao: 'Transparência total no pagamento, confirmação e acompanhamento do pedido.',
      },
      {
        icone: 'truck',
        titulo: 'Entrega Garantida',
        descricao: 'Envio cuidadoso com código de rastreio atualizado até você receber.',
      },
    ],
    rodape_linha: 'Atendimento Direto | Compra Segura | Entrega Rápida',
  },
];

export function obterPresetNicho(nicho?: string): PresetNicho {
  return PRESETS_NICHO.find((p) => p.id === nicho) || PRESETS_NICHO[PRESETS_NICHO.length - 1];
}

export const CATEGORIAS_JOIAS = [
  'Anéis',
  'Colares',
  'Brincos',
  'Pulseiras',
  'Conjuntos',
  'Pingentes',
  'Tornozeleiras',
];

export const MATERIAIS_JOIAS = ['Prata 925', 'Banho de Ouro 18k', 'Ródio Branco'];

export const IMAGENS_ESTUDIO_PRESETS = [
  {
    label: 'Anel Solitário 925',
    url: '/src/assets/images/produto_anel_prata_1797913143185.jpg',
  },
  {
    label: 'Colar Veneziana',
    url: '/src/assets/images/produto_colar_veneziana_1797913143232.jpg',
  },
  {
    label: 'Pulseira Riviera',
    url: '/src/assets/images/produto_pulseira_riviera_1797913145173.jpg',
  },
  {
    label: 'Brinco Argola',
    url: '/src/assets/images/produto_brinco_argola_1797913143151.jpg',
  },
  {
    label: 'Choker Elos Ovais',
    url: '/src/assets/images/produto_choker_elos_1797913144596.jpg',
  },
  {
    label: 'Conjunto Obsidiana',
    url: '/src/assets/images/hero_noir_prata_1797913141587.jpg',
  },
];

export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(valor || 0));
}

export function formatarParcelamento(valor: number, parcelas = 3): string {
  const parcela = Number(valor || 0) / parcelas;
  return `ou ${parcelas}x de ${formatarMoeda(parcela)} sem juros`;
}

export function formatarDataCurta(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatarDataHora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatarWhatsAppExibicao(numero: string): string {
  const digitos = String(numero || '').replace(/\D/g, '');
  if (digitos.length === 13 && digitos.startsWith('55')) {
    return `+55 (${digitos.slice(2, 4)}) ${digitos.slice(4, 9)}-${digitos.slice(9)}`;
  }
  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  }
  return numero || 'Não informado';
}
