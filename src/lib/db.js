/**
 * Camada isolada de acesso a dados (PostgreSQL + Fallback em Memória).
 *
 * Regras de negócio & Multi-Tenant SaaS:
 * - Todas as operações administrativas filtram estritamente por `loja_id`.
 * - Cada lojista possui sua conta em `usuarios_admin` vinculada ao seu `loja_id`.
 * - Cada loja personaliza cores, categorias, banner, diferenciais e rótulo de especificação.
 * - Pedidos criados pela vitrine nascem com `status = 'pendente'` e `estoque_baixado = false`.
 * - Quando o lojista muda o status para `pago` ou `enviado`, o estoque é baixado uma única vez;
 *   ao cancelar um pedido já baixado, o estoque é estornado automaticamente.
 */

let pgPool = null;
let tentouConectarPg = false;

export const SLUGS_RESERVADOS = new Set([
  'admin',
  'api',
  'auth',
  'login',
  'cadastro',
  'assets',
  'src',
  'public',
  'static',
  'health',
  'robots.txt',
  'favicon.ico',
]);

const ICONES_VALIDOS = new Set([
  'award',
  'sparkles',
  'shield',
  'truck',
  'star',
  'check',
  'clock',
  'heart',
]);

const PRESETS_NICHO_SERVIDOR = {
  joias: {
    subtitulo_marca: 'Prata 925',
    rotulo_especificacao: 'Material',
    categorias: ['Anéis', 'Colares', 'Brincos', 'Pulseiras', 'Conjuntos', 'Pingentes', 'Tornozeleiras'],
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
    hero_imagem: '/src/assets/images/hero_noir_prata_1797913141587.jpg',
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
  moda: {
    subtitulo_marca: 'Moda Autoral',
    rotulo_especificacao: 'Tecido / Linha',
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
  cosmeticos: {
    subtitulo_marca: 'Skincare & Perfumaria',
    rotulo_especificacao: 'Marca / Ativo',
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
        descricao: 'Produtos 100% originais, lacrados e com validade rigorosamente conferida.',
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
  calcados: {
    subtitulo_marca: 'Couro & Design',
    rotulo_especificacao: 'Acabamento',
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
      'Materiais duráveis, palmilhas anatômicas e conferência de numeração antes do envio.',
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
  eletronicos: {
    subtitulo_marca: 'Tech & Áudio',
    rotulo_especificacao: 'Marca / Modelo',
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
  geral: {
    subtitulo_marca: 'Loja Oficial',
    rotulo_especificacao: 'Marca / Detalhe',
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
};

function obterPresetServidor(nicho) {
  return PRESETS_NICHO_SERVIDOR[nicho] || PRESETS_NICHO_SERVIDOR.geral;
}

async function obterPoolPostgres() {
  if (!process.env.DATABASE_URL) {
    return null;
  }
  if (pgPool) {
    return pgPool;
  }
  if (tentouConectarPg) {
    return null;
  }
  tentouConectarPg = true;
  try {
    const pg = await import('pg');
    const Pool = pg.Pool || pg.default?.Pool;
    if (Pool) {
      pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
      });
      return pgPool;
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizarSlug(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function sanitizarUrlImagem(url) {
  const limpa = String(url || '').trim();
  if (!limpa) return '';
  if (limpa.startsWith('/')) return limpa;
  try {
    const parsed = new URL(limpa);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizarCategorias(lista, fallback) {
  if (!Array.isArray(lista)) return fallback;
  const limpas = lista
    .map((item) => String(item || '').trim().slice(0, 48))
    .filter(Boolean);
  const unicas = Array.from(new Set(limpas)).slice(0, 12);
  return unicas.length > 0 ? unicas : fallback;
}

function sanitizarDiferenciais(lista, fallback) {
  if (!Array.isArray(lista)) return fallback;
  const limpos = lista
    .slice(0, 4)
    .map((item) => ({
      icone: ICONES_VALIDOS.has(item?.icone) ? item.icone : 'award',
      titulo: String(item?.titulo || '').trim().slice(0, 80),
      descricao: String(item?.descricao || '').trim().slice(0, 220),
    }))
    .filter((item) => item.titulo.length > 0);
  return limpos.length > 0 ? limpos : fallback;
}

function normalizarLoja(registro) {
  if (!registro) return null;
  const preset = obterPresetServidor(registro.nicho || 'joias');
  const categoriasRaw =
    typeof registro.categorias === 'string'
      ? JSON.parse(registro.categorias || '[]')
      : registro.categorias;
  const diferenciaisRaw =
    typeof registro.diferenciais === 'string'
      ? JSON.parse(registro.diferenciais || '[]')
      : registro.diferenciais;

  return {
    id: Number(registro.id),
    slug: registro.slug,
    nome: registro.nome,
    nicho: registro.nicho || 'joias',
    subtitulo_marca: registro.subtitulo_marca ?? preset.subtitulo_marca,
    rotulo_especificacao: registro.rotulo_especificacao || preset.rotulo_especificacao,
    whatsapp: registro.whatsapp || '',
    logo_url: registro.logo_url || '',
    cor_primaria: registro.cor_primaria || preset.cor_primaria,
    cor_secundaria: registro.cor_secundaria || preset.cor_secundaria,
    cor_fundo: registro.cor_fundo || preset.cor_fundo,
    cor_texto: registro.cor_texto || preset.cor_texto,
    categorias: sanitizarCategorias(categoriasRaw, preset.categorias),
    hero_badge: registro.hero_badge ?? preset.hero_badge,
    hero_titulo: registro.hero_titulo ?? preset.hero_titulo,
    hero_destaque: registro.hero_destaque ?? preset.hero_destaque,
    hero_subtitulo: registro.hero_subtitulo ?? preset.hero_subtitulo,
    hero_cta: registro.hero_cta ?? preset.hero_cta,
    hero_cta_secundario: registro.hero_cta_secundario ?? preset.hero_cta_secundario,
    hero_imagem: registro.hero_imagem ?? preset.hero_imagem,
    secao_colecao_badge: registro.secao_colecao_badge ?? preset.secao_colecao_badge,
    secao_colecao_titulo: registro.secao_colecao_titulo ?? preset.secao_colecao_titulo,
    diferenciais_badge: registro.diferenciais_badge ?? preset.diferenciais_badge,
    diferenciais_titulo: registro.diferenciais_titulo ?? preset.diferenciais_titulo,
    diferenciais_subtitulo: registro.diferenciais_subtitulo ?? preset.diferenciais_subtitulo,
    diferenciais: sanitizarDiferenciais(diferenciaisRaw, preset.diferenciais),
    rodape_linha: registro.rodape_linha ?? preset.rodape_linha,
    criado_em: registro.criado_em,
  };
}

function diasAtras(dias, horas = 0) {
  const agora = Date.now();
  return new Date(agora - dias * 86400000 - horas * 3600000).toISOString();
}

const estadoMemoria = {
  proximaLojaId: 2,
  proximoUsuarioId: 1,
  proximoProdutoId: 7,
  proximaVendaId: 1051,
  proximoItemId: 15,
  lojas: [
    {
      id: 1,
      slug: 'gabypratas',
      nome: 'GabyPratas',
      nicho: 'joias',
      whatsapp: '5511998423190',
      logo_url: '',
      ...PRESETS_NICHO_SERVIDOR.joias,
      criado_em: diasAtras(120),
    },
  ],
  usuariosAdmin: [],
  produtos: [
    {
      id: 1,
      loja_id: 1,
      nome: 'Anel Solitário Lumière',
      categoria: 'Anéis',
      material: 'Prata 925',
      preco: 249.9,
      estoque: 14,
      ativo: true,
      imagem: '/src/assets/images/produto_anel_prata_1797913143185.jpg',
      criado_em: diasAtras(45),
    },
    {
      id: 2,
      loja_id: 1,
      nome: 'Colar Veneziana Hexágono',
      categoria: 'Colares',
      material: 'Prata 925',
      preco: 319.0,
      estoque: 4,
      ativo: true,
      imagem: '/src/assets/images/produto_colar_veneziana_1797913143232.jpg',
      criado_em: diasAtras(38),
    },
    {
      id: 3,
      loja_id: 1,
      nome: 'Pulseira Riviera Zircônia',
      categoria: 'Pulseiras',
      material: 'Prata 925',
      preco: 489.0,
      estoque: 3,
      ativo: true,
      imagem: '/src/assets/images/produto_pulseira_riviera_1797913145173.jpg',
      criado_em: diasAtras(32),
    },
    {
      id: 4,
      loja_id: 1,
      nome: 'Brinco Argola Escultural',
      categoria: 'Brincos',
      material: 'Prata 925',
      preco: 198.0,
      estoque: 18,
      ativo: true,
      imagem: '/src/assets/images/produto_brinco_argola_1797913143151.jpg',
      criado_em: diasAtras(25),
    },
    {
      id: 5,
      loja_id: 1,
      nome: 'Choker Elos Ovais',
      categoria: 'Colares',
      material: 'Prata 925',
      preco: 389.0,
      estoque: 0,
      ativo: true,
      imagem: '/src/assets/images/produto_choker_elos_1797913144596.jpg',
      criado_em: diasAtras(20),
    },
    {
      id: 6,
      loja_id: 1,
      nome: 'Conjunto Minimalist Obsidiana',
      categoria: 'Conjuntos',
      material: 'Prata 925',
      preco: 649.0,
      estoque: 7,
      ativo: true,
      imagem: '/src/assets/images/hero_noir_prata_1797913141587.jpg',
      criado_em: diasAtras(14),
    },
  ],
  vendas: [
    {
      id: 1050,
      loja_id: 1,
      cliente: 'Camila Ferraz',
      whatsapp: '5511971204498',
      total: 319.0,
      status: 'pendente',
      estoque_baixado: false,
      criado_em: diasAtras(0, 3),
      itens: [
        {
          id: 14,
          venda_id: 1050,
          produto_id: 2,
          produto_nome: 'Colar Veneziana Hexágono',
          quantidade: 1,
          preco_unitario: 319.0,
        },
      ],
    },
    {
      id: 1049,
      loja_id: 1,
      cliente: 'Mariana Albuquerque',
      whatsapp: '5511987654321',
      total: 489.0,
      status: 'pago',
      estoque_baixado: true,
      criado_em: diasAtras(1, 5),
      itens: [
        {
          id: 13,
          venda_id: 1049,
          produto_id: 3,
          produto_nome: 'Pulseira Riviera Zircônia',
          quantidade: 1,
          preco_unitario: 489.0,
        },
      ],
    },
    {
      id: 1048,
      loja_id: 1,
      cliente: 'Beatriz Nogueira',
      whatsapp: '5521994321180',
      total: 568.9,
      status: 'enviado',
      estoque_baixado: true,
      criado_em: diasAtras(3, 2),
      itens: [
        {
          id: 11,
          venda_id: 1048,
          produto_id: 1,
          produto_nome: 'Anel Solitário Lumière',
          quantidade: 1,
          preco_unitario: 249.9,
        },
        {
          id: 12,
          venda_id: 1048,
          produto_id: 2,
          produto_nome: 'Colar Veneziana Hexágono',
          quantidade: 1,
          preco_unitario: 319.0,
        },
      ],
    },
    {
      id: 1047,
      loja_id: 1,
      cliente: 'Larissa Mendonça',
      whatsapp: '5531991108844',
      total: 649.0,
      status: 'pago',
      estoque_baixado: true,
      criado_em: diasAtras(5, 6),
      itens: [
        {
          id: 10,
          venda_id: 1047,
          produto_id: 6,
          produto_nome: 'Conjunto Minimalist Obsidiana',
          quantidade: 1,
          preco_unitario: 649.0,
        },
      ],
    },
    {
      id: 1046,
      loja_id: 1,
      cliente: 'Isabela Monteiro',
      whatsapp: '5511964532201',
      total: 396.0,
      status: 'enviado',
      estoque_baixado: true,
      criado_em: diasAtras(9, 4),
      itens: [
        {
          id: 9,
          venda_id: 1046,
          produto_id: 4,
          produto_nome: 'Brinco Argola Escultural',
          quantidade: 2,
          preco_unitario: 198.0,
        },
      ],
    },
    {
      id: 1045,
      loja_id: 1,
      cliente: 'Fernanda Cavalcanti',
      whatsapp: '5511955430019',
      total: 878.0,
      status: 'pago',
      estoque_baixado: true,
      criado_em: diasAtras(14, 1),
      itens: [
        {
          id: 7,
          venda_id: 1045,
          produto_id: 3,
          produto_nome: 'Pulseira Riviera Zircônia',
          quantidade: 1,
          preco_unitario: 489.0,
        },
        {
          id: 8,
          venda_id: 1045,
          produto_id: 5,
          produto_nome: 'Choker Elos Ovais',
          quantidade: 1,
          preco_unitario: 389.0,
        },
      ],
    },
    {
      id: 1044,
      loja_id: 1,
      cliente: 'Renata Siqueira',
      whatsapp: '5541998761234',
      total: 249.9,
      status: 'cancelado',
      estoque_baixado: false,
      criado_em: diasAtras(19, 3),
      itens: [
        {
          id: 6,
          venda_id: 1044,
          produto_id: 1,
          produto_nome: 'Anel Solitário Lumière',
          quantidade: 1,
          preco_unitario: 249.9,
        },
      ],
    },
    {
      id: 1043,
      loja_id: 1,
      cliente: 'Sophia Duarte',
      whatsapp: '5511988112299',
      total: 1138.0,
      status: 'enviado',
      estoque_baixado: true,
      criado_em: diasAtras(24, 5),
      itens: [
        {
          id: 4,
          venda_id: 1043,
          produto_id: 6,
          produto_nome: 'Conjunto Minimalist Obsidiana',
          quantidade: 1,
          preco_unitario: 649.0,
        },
        {
          id: 5,
          venda_id: 1043,
          produto_id: 3,
          produto_nome: 'Pulseira Riviera Zircônia',
          quantidade: 1,
          preco_unitario: 489.0,
        },
      ],
    },
    {
      id: 1042,
      loja_id: 1,
      cliente: 'Gabriela Peixoto',
      whatsapp: '5521982347765',
      total: 517.0,
      status: 'pago',
      estoque_baixado: true,
      criado_em: diasAtras(42, 2),
      itens: [
        {
          id: 2,
          venda_id: 1042,
          produto_id: 2,
          produto_nome: 'Colar Veneziana Hexágono',
          quantidade: 1,
          preco_unitario: 319.0,
        },
        {
          id: 3,
          venda_id: 1042,
          produto_id: 4,
          produto_nome: 'Brinco Argola Escultural',
          quantidade: 1,
          preco_unitario: 198.0,
        },
      ],
    },
    {
      id: 1041,
      loja_id: 1,
      cliente: 'Juliana Rezende',
      whatsapp: '5511977318842',
      total: 749.7,
      status: 'enviado',
      estoque_baixado: true,
      criado_em: diasAtras(68, 4),
      itens: [
        {
          id: 1,
          venda_id: 1041,
          produto_id: 1,
          produto_nome: 'Anel Solitário Lumière',
          quantidade: 3,
          preco_unitario: 249.9,
        },
      ],
    },
  ],
};

// ============================================================================
// FUNÇÕES DE USUÁRIOS ADMINISTRATIVOS & ONBOARDING SAAS MULTI-TENANT
// ============================================================================

export async function contarUsuariosLoja(lojaId) {
  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows } = await pool.query(
      'SELECT COUNT(*)::int AS total FROM usuarios_admin WHERE loja_id = $1',
      [lojaId]
    );
    return rows[0]?.total || 0;
  }
  return estadoMemoria.usuariosAdmin.filter((u) => u.loja_id === Number(lojaId)).length;
}

export async function buscarUsuarioAdminPorEmail(email) {
  const emailNormalizado = String(email || '').trim().toLowerCase();
  if (!emailNormalizado) return null;

  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows } = await pool.query(
      `SELECT id, loja_id, nome, email, senha_hash, papel, criado_em
       FROM usuarios_admin
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [emailNormalizado]
    );
    return rows[0] || null;
  }

  const usuario = estadoMemoria.usuariosAdmin.find(
    (u) => u.email.toLowerCase() === emailNormalizado
  );
  return usuario ? { ...usuario } : null;
}

export async function criarUsuarioAdmin({ loja_id, nome, email, senha_hash, papel = 'dono' }) {
  const emailNormalizado = String(email || '').trim().toLowerCase();
  const nomeLimpo = String(nome || '').trim();
  const papelValido = ['dono', 'admin', 'operador'].includes(papel) ? papel : 'dono';

  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows } = await pool.query(
      `INSERT INTO usuarios_admin (loja_id, nome, email, senha_hash, papel)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, loja_id, nome, email, papel, criado_em`,
      [loja_id, nomeLimpo, emailNormalizado, senha_hash, papelValido]
    );
    return rows[0];
  }

  const existente = estadoMemoria.usuariosAdmin.find(
    (u) => u.email.toLowerCase() === emailNormalizado
  );
  if (existente) {
    const erro = new Error('Este e-mail já está cadastrado.');
    erro.code = 'EMAIL_EM_USO';
    throw erro;
  }

  const novo = {
    id: estadoMemoria.proximoUsuarioId++,
    loja_id: Number(loja_id),
    nome: nomeLimpo,
    email: emailNormalizado,
    senha_hash,
    papel: papelValido,
    criado_em: new Date().toISOString(),
  };
  estadoMemoria.usuariosAdmin.push(novo);
  return {
    id: novo.id,
    loja_id: novo.loja_id,
    nome: novo.nome,
    email: novo.email,
    papel: novo.papel,
    criado_em: novo.criado_em,
  };
}

export async function registrarNovaLojaComAdmin({
  nomeLoja,
  slug,
  nicho = 'geral',
  whatsapp = '',
  nomeAdmin,
  email,
  senhaHash,
}) {
  const slugLimpo = sanitizarSlug(slug || nomeLoja);
  if (!slugLimpo || slugLimpo.length < 2 || SLUGS_RESERVADOS.has(slugLimpo)) {
    const erro = new Error('Escolha um endereço (slug) válido para a loja.');
    erro.code = 'SLUG_INVALIDO';
    throw erro;
  }

  const emailNormalizado = String(email || '').trim().toLowerCase();
  const nichoValido = PRESETS_NICHO_SERVIDOR[nicho] ? nicho : 'geral';
  const preset = obterPresetServidor(nichoValido);

  const pool = await obterPoolPostgres();
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows: slugCheck } = await client.query(
        'SELECT id FROM lojas WHERE LOWER(slug) = $1 LIMIT 1',
        [slugLimpo]
      );
      if (slugCheck.length > 0) {
        const erro = new Error('Este endereço de vitrine já está em uso por outra loja.');
        erro.code = 'SLUG_EM_USO';
        throw erro;
      }

      const { rows: emailCheck } = await client.query(
        'SELECT id FROM usuarios_admin WHERE LOWER(email) = $1 LIMIT 1',
        [emailNormalizado]
      );
      if (emailCheck.length > 0) {
        const erro = new Error('Este e-mail já possui uma conta administrativa.');
        erro.code = 'EMAIL_EM_USO';
        throw erro;
      }

      const { rows: lojaRows } = await client.query(
        `INSERT INTO lojas (
          slug, nome, nicho, subtitulo_marca, rotulo_especificacao, whatsapp, logo_url,
          cor_primaria, cor_secundaria, cor_fundo, cor_texto, categorias,
          hero_badge, hero_titulo, hero_destaque, hero_subtitulo, hero_cta, hero_cta_secundario, hero_imagem,
          secao_colecao_badge, secao_colecao_titulo,
          diferenciais_badge, diferenciais_titulo, diferenciais_subtitulo, diferenciais, rodape_linha
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, '',
          $7, $8, $9, $10, $11::jsonb,
          $12, $13, $14, $15, $16, $17, $18,
          $19, $20,
          $21, $22, $23, $24::jsonb, $25
        )
        RETURNING *`,
        [
          slugLimpo,
          String(nomeLoja).trim(),
          nichoValido,
          preset.subtitulo_marca,
          preset.rotulo_especificacao,
          String(whatsapp || '').trim(),
          preset.cor_primaria,
          preset.cor_secundaria,
          preset.cor_fundo,
          preset.cor_texto,
          JSON.stringify(preset.categorias),
          preset.hero_badge,
          preset.hero_titulo,
          preset.hero_destaque,
          preset.hero_subtitulo,
          preset.hero_cta,
          preset.hero_cta_secundario,
          preset.hero_imagem,
          preset.secao_colecao_badge,
          preset.secao_colecao_titulo,
          preset.diferenciais_badge,
          preset.diferenciais_titulo,
          preset.diferenciais_subtitulo,
          JSON.stringify(preset.diferenciais),
          preset.rodape_linha,
        ]
      );
      const novaLoja = normalizarLoja(lojaRows[0]);

      const { rows: userRows } = await client.query(
        `INSERT INTO usuarios_admin (loja_id, nome, email, senha_hash, papel)
         VALUES ($1, $2, $3, $4, 'dono')
         RETURNING id, loja_id, nome, email, papel, criado_em`,
        [novaLoja.id, String(nomeAdmin).trim(), emailNormalizado, senhaHash]
      );

      await client.query('COMMIT');
      return { loja: novaLoja, usuario: userRows[0] };
    } catch (erro) {
      await client.query('ROLLBACK');
      throw erro;
    } finally {
      client.release();
    }
  }

  if (estadoMemoria.lojas.some((l) => l.slug.toLowerCase() === slugLimpo)) {
    const erro = new Error('Este endereço de vitrine já está em uso por outra loja.');
    erro.code = 'SLUG_EM_USO';
    throw erro;
  }

  if (estadoMemoria.usuariosAdmin.some((u) => u.email.toLowerCase() === emailNormalizado)) {
    const erro = new Error('Este e-mail já possui uma conta administrativa.');
    erro.code = 'EMAIL_EM_USO';
    throw erro;
  }

  const novaLoja = {
    id: estadoMemoria.proximaLojaId++,
    slug: slugLimpo,
    nome: String(nomeLoja).trim(),
    nicho: nichoValido,
    whatsapp: String(whatsapp || '').trim(),
    logo_url: '',
    ...preset,
    categorias: [...preset.categorias],
    diferenciais: preset.diferenciais.map((d) => ({ ...d })),
    criado_em: new Date().toISOString(),
  };
  estadoMemoria.lojas.push(novaLoja);

  const novoUsuario = {
    id: estadoMemoria.proximoUsuarioId++,
    loja_id: novaLoja.id,
    nome: String(nomeAdmin).trim(),
    email: emailNormalizado,
    senha_hash: senhaHash,
    papel: 'dono',
    criado_em: new Date().toISOString(),
  };
  estadoMemoria.usuariosAdmin.push(novoUsuario);

  return {
    loja: normalizarLoja(novaLoja),
    usuario: {
      id: novoUsuario.id,
      loja_id: novoUsuario.loja_id,
      nome: novoUsuario.nome,
      email: novoUsuario.email,
      papel: novoUsuario.papel,
      criado_em: novoUsuario.criado_em,
    },
  };
}

// ============================================================================
// FUNÇÕES DE LOJA (TENANT)
// ============================================================================

export async function buscarLojaPorId(lojaId) {
  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows } = await pool.query('SELECT * FROM lojas WHERE id = $1 LIMIT 1', [lojaId]);
    return normalizarLoja(rows[0] || null);
  }
  const loja = estadoMemoria.lojas.find((l) => l.id === Number(lojaId));
  return normalizarLoja(loja || null);
}

export async function atualizarLoja(lojaId, dados) {
  const atual = await buscarLojaPorId(lojaId);
  if (!atual) return null;

  const novoSlug = dados.slug !== undefined ? sanitizarSlug(dados.slug) : atual.slug;
  if (dados.slug !== undefined) {
    if (!novoSlug || novoSlug.length < 2 || SLUGS_RESERVADOS.has(novoSlug)) {
      const erro = new Error('Escolha um slug válido (mínimo 2 caracteres, sem palavras reservadas).');
      erro.code = 'SLUG_INVALIDO';
      throw erro;
    }
  }

  const mesclado = {
    nome:
      dados.nome !== undefined && String(dados.nome).trim()
        ? String(dados.nome).trim().slice(0, 160)
        : atual.nome,
    slug: novoSlug || atual.slug,
    nicho: dados.nicho !== undefined ? String(dados.nicho).trim().slice(0, 60) : atual.nicho,
    subtitulo_marca:
      dados.subtitulo_marca !== undefined
        ? String(dados.subtitulo_marca).trim().slice(0, 120)
        : atual.subtitulo_marca,
    rotulo_especificacao:
      dados.rotulo_especificacao !== undefined && String(dados.rotulo_especificacao).trim()
        ? String(dados.rotulo_especificacao).trim().slice(0, 80)
        : atual.rotulo_especificacao,
    whatsapp: dados.whatsapp !== undefined ? String(dados.whatsapp).trim().slice(0, 30) : atual.whatsapp,
    logo_url: dados.logo_url !== undefined ? sanitizarUrlImagem(dados.logo_url) : atual.logo_url,
    cor_primaria: dados.cor_primaria ? String(dados.cor_primaria).trim() : atual.cor_primaria,
    cor_secundaria: dados.cor_secundaria ? String(dados.cor_secundaria).trim() : atual.cor_secundaria,
    cor_fundo: dados.cor_fundo ? String(dados.cor_fundo).trim() : atual.cor_fundo,
    cor_texto: dados.cor_texto ? String(dados.cor_texto).trim() : atual.cor_texto,
    categorias:
      dados.categorias !== undefined
        ? sanitizarCategorias(dados.categorias, atual.categorias)
        : atual.categorias,
    hero_badge:
      dados.hero_badge !== undefined ? String(dados.hero_badge).trim().slice(0, 120) : atual.hero_badge,
    hero_titulo:
      dados.hero_titulo !== undefined ? String(dados.hero_titulo).trim().slice(0, 160) : atual.hero_titulo,
    hero_destaque:
      dados.hero_destaque !== undefined
        ? String(dados.hero_destaque).trim().slice(0, 160)
        : atual.hero_destaque,
    hero_subtitulo:
      dados.hero_subtitulo !== undefined
        ? String(dados.hero_subtitulo).trim().slice(0, 420)
        : atual.hero_subtitulo,
    hero_cta:
      dados.hero_cta !== undefined ? String(dados.hero_cta).trim().slice(0, 80) : atual.hero_cta,
    hero_cta_secundario:
      dados.hero_cta_secundario !== undefined
        ? String(dados.hero_cta_secundario).trim().slice(0, 80)
        : atual.hero_cta_secundario,
    hero_imagem:
      dados.hero_imagem !== undefined ? sanitizarUrlImagem(dados.hero_imagem) : atual.hero_imagem,
    secao_colecao_badge:
      dados.secao_colecao_badge !== undefined
        ? String(dados.secao_colecao_badge).trim().slice(0, 120)
        : atual.secao_colecao_badge,
    secao_colecao_titulo:
      dados.secao_colecao_titulo !== undefined
        ? String(dados.secao_colecao_titulo).trim().slice(0, 160)
        : atual.secao_colecao_titulo,
    diferenciais_badge:
      dados.diferenciais_badge !== undefined
        ? String(dados.diferenciais_badge).trim().slice(0, 120)
        : atual.diferenciais_badge,
    diferenciais_titulo:
      dados.diferenciais_titulo !== undefined
        ? String(dados.diferenciais_titulo).trim().slice(0, 160)
        : atual.diferenciais_titulo,
    diferenciais_subtitulo:
      dados.diferenciais_subtitulo !== undefined
        ? String(dados.diferenciais_subtitulo).trim().slice(0, 360)
        : atual.diferenciais_subtitulo,
    diferenciais:
      dados.diferenciais !== undefined
        ? sanitizarDiferenciais(dados.diferenciais, atual.diferenciais)
        : atual.diferenciais,
    rodape_linha:
      dados.rodape_linha !== undefined
        ? String(dados.rodape_linha).trim().slice(0, 220)
        : atual.rodape_linha,
  };

  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows: conflito } = await pool.query(
      'SELECT id FROM lojas WHERE LOWER(slug) = $1 AND id <> $2 LIMIT 1',
      [mesclado.slug.toLowerCase(), lojaId]
    );
    if (conflito.length > 0) {
      const erro = new Error('Este slug já está sendo usado por outra loja.');
      erro.code = 'SLUG_EM_USO';
      throw erro;
    }

    const { rows } = await pool.query(
      `UPDATE lojas
       SET nome = $1, slug = $2, nicho = $3, subtitulo_marca = $4, rotulo_especificacao = $5,
           whatsapp = $6, logo_url = $7, cor_primaria = $8, cor_secundaria = $9,
           cor_fundo = $10, cor_texto = $11, categorias = $12::jsonb,
           hero_badge = $13, hero_titulo = $14, hero_destaque = $15, hero_subtitulo = $16,
           hero_cta = $17, hero_cta_secundario = $18, hero_imagem = $19,
           secao_colecao_badge = $20, secao_colecao_titulo = $21,
           diferenciais_badge = $22, diferenciais_titulo = $23, diferenciais_subtitulo = $24,
           diferenciais = $25::jsonb, rodape_linha = $26
       WHERE id = $27
       RETURNING *`,
      [
        mesclado.nome,
        mesclado.slug,
        mesclado.nicho,
        mesclado.subtitulo_marca,
        mesclado.rotulo_especificacao,
        mesclado.whatsapp,
        mesclado.logo_url,
        mesclado.cor_primaria,
        mesclado.cor_secundaria,
        mesclado.cor_fundo,
        mesclado.cor_texto,
        JSON.stringify(mesclado.categorias),
        mesclado.hero_badge,
        mesclado.hero_titulo,
        mesclado.hero_destaque,
        mesclado.hero_subtitulo,
        mesclado.hero_cta,
        mesclado.hero_cta_secundario,
        mesclado.hero_imagem,
        mesclado.secao_colecao_badge,
        mesclado.secao_colecao_titulo,
        mesclado.diferenciais_badge,
        mesclado.diferenciais_titulo,
        mesclado.diferenciais_subtitulo,
        JSON.stringify(mesclado.diferenciais),
        mesclado.rodape_linha,
        lojaId,
      ]
    );
    return normalizarLoja(rows[0] || null);
  }

  const conflitoMem = estadoMemoria.lojas.find(
    (l) => l.slug.toLowerCase() === mesclado.slug.toLowerCase() && l.id !== Number(lojaId)
  );
  if (conflitoMem) {
    const erro = new Error('Este slug já está sendo usado por outra loja.');
    erro.code = 'SLUG_EM_USO';
    throw erro;
  }

  const idx = estadoMemoria.lojas.findIndex((l) => l.id === Number(lojaId));
  if (idx === -1) return null;

  estadoMemoria.lojas[idx] = {
    ...estadoMemoria.lojas[idx],
    ...mesclado,
  };
  return normalizarLoja(estadoMemoria.lojas[idx]);
}

export async function buscarLojaPublicaPorSlug(slug) {
  const slugLimpo = String(slug || '').trim().toLowerCase();
  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows: lojas } = await pool.query('SELECT * FROM lojas WHERE LOWER(slug) = $1 LIMIT 1', [
      slugLimpo,
    ]);
    if (!lojas[0]) return null;
    const loja = normalizarLoja(lojas[0]);
    const { rows: produtos } = await pool.query(
      `SELECT id, loja_id, nome, categoria, material, preco::float AS preco, estoque, ativo, imagem, criado_em
       FROM produtos
       WHERE loja_id = $1 AND ativo = TRUE
       ORDER BY estoque DESC, criado_em DESC`,
      [loja.id]
    );
    return { loja, produtos };
  }

  const loja = estadoMemoria.lojas.find((l) => l.slug.toLowerCase() === slugLimpo);
  if (!loja) return null;
  const produtos = estadoMemoria.produtos
    .filter((p) => p.loja_id === loja.id && p.ativo)
    .sort((a, b) => (b.estoque > 0 ? 1 : 0) - (a.estoque > 0 ? 1 : 0) || b.id - a.id)
    .map((p) => ({ ...p }));

  return { loja: normalizarLoja(loja), produtos };
}

// ============================================================================
// FUNÇÕES DE PRODUTOS (CRUD MULTI-TENANT)
// ============================================================================

export async function listarProdutos(lojaId, { filtro = 'todos', busca = '', categoria = '' } = {}) {
  const pool = await obterPoolPostgres();
  if (pool) {
    const condicoes = ['loja_id = $1'];
    const params = [lojaId];

    if (filtro === 'ativos') {
      condicoes.push('ativo = TRUE AND estoque > 0');
    } else if (filtro === 'sem_estoque') {
      condicoes.push('estoque = 0');
    }

    if (categoria) {
      params.push(categoria);
      condicoes.push(`categoria = $${params.length}`);
    }

    if (busca) {
      params.push(`%${busca}%`);
      condicoes.push(`(nome ILIKE $${params.length} OR categoria ILIKE $${params.length})`);
    }

    const { rows } = await pool.query(
      `SELECT id, loja_id, nome, categoria, material, preco::float AS preco, estoque, ativo, imagem, criado_em
       FROM produtos
       WHERE ${condicoes.join(' AND ')}
       ORDER BY criado_em DESC`,
      params
    );
    return rows;
  }

  let lista = estadoMemoria.produtos.filter((p) => p.loja_id === Number(lojaId));

  if (filtro === 'ativos') {
    lista = lista.filter((p) => p.ativo && p.estoque > 0);
  } else if (filtro === 'sem_estoque') {
    lista = lista.filter((p) => p.estoque === 0);
  }

  if (categoria && categoria !== 'Todas') {
    lista = lista.filter((p) => p.categoria.toLowerCase() === categoria.toLowerCase());
  }

  if (busca) {
    const termo = busca.toLowerCase();
    lista = lista.filter(
      (p) =>
        p.nome.toLowerCase().includes(termo) || p.categoria.toLowerCase().includes(termo)
    );
  }

  return lista
    .slice()
    .sort((a, b) => new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime())
    .map((p) => ({ ...p }));
}

export async function buscarProdutoPorId(lojaId, id) {
  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows } = await pool.query(
      `SELECT id, loja_id, nome, categoria, material, preco::float AS preco, estoque, ativo, imagem, criado_em
       FROM produtos
       WHERE id = $1 AND loja_id = $2
       LIMIT 1`,
      [id, lojaId]
    );
    return rows[0] || null;
  }

  const produto = estadoMemoria.produtos.find(
    (p) => p.id === Number(id) && p.loja_id === Number(lojaId)
  );
  return produto ? { ...produto } : null;
}

export async function criarProduto(lojaId, dados) {
  const novoRegistro = {
    nome: String(dados.nome || '').trim(),
    categoria: String(dados.categoria || 'Destaques').trim(),
    material: String(dados.material || '').trim(),
    preco: Number(dados.preco),
    estoque: Math.max(0, Math.floor(Number(dados.estoque ?? 0))),
    ativo: dados.ativo !== undefined ? Boolean(dados.ativo) : true,
    imagem: sanitizarUrlImagem(dados.imagem),
  };

  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows } = await pool.query(
      `INSERT INTO produtos (loja_id, nome, categoria, material, preco, estoque, ativo, imagem)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, loja_id, nome, categoria, material, preco::float AS preco, estoque, ativo, imagem, criado_em`,
      [
        lojaId,
        novoRegistro.nome,
        novoRegistro.categoria,
        novoRegistro.material,
        novoRegistro.preco,
        novoRegistro.estoque,
        novoRegistro.ativo,
        novoRegistro.imagem,
      ]
    );
    return rows[0];
  }

  const criado = {
    id: estadoMemoria.proximoProdutoId++,
    loja_id: Number(lojaId),
    ...novoRegistro,
    criado_em: new Date().toISOString(),
  };
  estadoMemoria.produtos.unshift(criado);
  return { ...criado };
}

export async function atualizarProduto(lojaId, id, dados) {
  const atual = await buscarProdutoPorId(lojaId, id);
  if (!atual) return null;

  const atualizado = {
    nome: dados.nome !== undefined ? String(dados.nome).trim() : atual.nome,
    categoria: dados.categoria !== undefined ? String(dados.categoria).trim() : atual.categoria,
    material: dados.material !== undefined ? String(dados.material).trim() : atual.material || '',
    preco: dados.preco !== undefined ? Number(dados.preco) : atual.preco,
    estoque:
      dados.estoque !== undefined ? Math.max(0, Math.floor(Number(dados.estoque))) : atual.estoque,
    ativo: dados.ativo !== undefined ? Boolean(dados.ativo) : atual.ativo,
    imagem: dados.imagem !== undefined ? sanitizarUrlImagem(dados.imagem) : atual.imagem,
  };

  const pool = await obterPoolPostgres();
  if (pool) {
    const { rows } = await pool.query(
      `UPDATE produtos
       SET nome = $1, categoria = $2, material = $3, preco = $4, estoque = $5, ativo = $6, imagem = $7
       WHERE id = $8 AND loja_id = $9
       RETURNING id, loja_id, nome, categoria, material, preco::float AS preco, estoque, ativo, imagem, criado_em`,
      [
        atualizado.nome,
        atualizado.categoria,
        atualizado.material,
        atualizado.preco,
        atualizado.estoque,
        atualizado.ativo,
        atualizado.imagem,
        id,
        lojaId,
      ]
    );
    return rows[0] || null;
  }

  const idx = estadoMemoria.produtos.findIndex(
    (p) => p.id === Number(id) && p.loja_id === Number(lojaId)
  );
  if (idx === -1) return null;
  estadoMemoria.produtos[idx] = { ...estadoMemoria.produtos[idx], ...atualizado };
  return { ...estadoMemoria.produtos[idx] };
}

export async function excluirProduto(lojaId, id) {
  const pool = await obterPoolPostgres();
  if (pool) {
    const { rowCount } = await pool.query(
      'DELETE FROM produtos WHERE id = $1 AND loja_id = $2',
      [id, lojaId]
    );
    return rowCount > 0;
  }

  const idx = estadoMemoria.produtos.findIndex(
    (p) => p.id === Number(id) && p.loja_id === Number(lojaId)
  );
  if (idx === -1) return false;
  estadoMemoria.produtos.splice(idx, 1);
  return true;
}

// ============================================================================
// FUNÇÕES DE VENDAS & BAIXA INTELIGENTE DE ESTOQUE (WHATSAPP)
// ============================================================================

export async function listarVendas(lojaId, { status = '', busca = '', dias = 0 } = {}) {
  const pool = await obterPoolPostgres();
  if (pool) {
    const condicoes = ['v.loja_id = $1'];
    const params = [lojaId];

    if (status && status !== 'todos') {
      params.push(status);
      condicoes.push(`v.status = $${params.length}`);
    }
    if (busca) {
      params.push(`%${busca}%`);
      condicoes.push(`(v.cliente ILIKE $${params.length} OR v.whatsapp ILIKE $${params.length})`);
    }
    if (dias > 0) {
      params.push(Number(dias));
      condicoes.push(`v.criado_em >= NOW() - ($${params.length} || ' days')::INTERVAL`);
    }

    const { rows: vendas } = await pool.query(
      `SELECT v.id, v.loja_id, v.cliente, v.whatsapp, v.total::float AS total, v.status, v.estoque_baixado, v.criado_em
       FROM vendas v
       WHERE ${condicoes.join(' AND ')}
       ORDER BY v.criado_em DESC`,
      params
    );

    if (vendas.length === 0) return [];

    const vendaIds = vendas.map((v) => v.id);
    const { rows: itens } = await pool.query(
      `SELECT vi.id, vi.venda_id, vi.produto_id, p.nome AS produto_nome, vi.quantidade, vi.preco_unitario::float AS preco_unitario
       FROM venda_itens vi
       LEFT JOIN produtos p ON p.id = vi.produto_id
       WHERE vi.venda_id = ANY($1::int[])`,
      [vendaIds]
    );

    return vendas.map((v) => ({
      ...v,
      itens: itens.filter((i) => i.venda_id === v.id),
    }));
  }

  let lista = estadoMemoria.vendas.filter((v) => v.loja_id === Number(lojaId));

  if (status && status !== 'todos') {
    lista = lista.filter((v) => v.status === status);
  }

  if (dias > 0) {
    const limite = Date.now() - Number(dias) * 86400000;
    lista = lista.filter((v) => new Date(v.criado_em).getTime() >= limite);
  }

  if (busca) {
    const termo = busca.toLowerCase();
    lista = lista.filter(
      (v) =>
        v.cliente.toLowerCase().includes(termo) ||
        String(v.id).includes(termo) ||
        v.whatsapp.toLowerCase().includes(termo) ||
        v.itens.some((i) => i.produto_nome.toLowerCase().includes(termo))
    );
  }

  return lista
    .slice()
    .sort((a, b) => new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime())
    .map((v) => ({ ...v, itens: v.itens.map((i) => ({ ...i })) }));
}

export async function criarVenda(lojaId, dados) {
  const cliente = String(dados.cliente || '').trim() || 'Cliente WhatsApp';
  const whatsapp = String(dados.whatsapp || '').trim();
  const statusValido = ['pendente', 'pago', 'enviado', 'cancelado'].includes(dados.status)
    ? dados.status
    : 'pendente';
  const baixarAgora = statusValido === 'pago' || statusValido === 'enviado';
  const itensEntrada = Array.isArray(dados.itens) ? dados.itens : [];

  const pool = await obterPoolPostgres();
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      let totalCalculado = 0;
      const itensResolvidos = [];

      for (const item of itensEntrada) {
        const { rows } = await client.query(
          'SELECT id, nome, preco::float AS preco, estoque FROM produtos WHERE id = $1 AND loja_id = $2',
          [item.produto_id, lojaId]
        );
        const prod = rows[0];
        if (!prod) continue;
        const qtd = Math.max(1, Math.floor(Number(item.quantidade || 1)));
        const precoUnit = Number(prod.preco);
        totalCalculado += precoUnit * qtd;
        itensResolvidos.push({
          produto_id: prod.id,
          produto_nome: prod.nome,
          quantidade: qtd,
          preco_unitario: precoUnit,
        });
        if (baixarAgora) {
          await client.query(
            'UPDATE produtos SET estoque = GREATEST(0, estoque - $1) WHERE id = $2 AND loja_id = $3',
            [qtd, prod.id, lojaId]
          );
        }
      }

      const totalFinal = itensResolvidos.length > 0 ? totalCalculado : Number(dados.total || 0);
      const { rows: vendaRows } = await client.query(
        `INSERT INTO vendas (loja_id, cliente, whatsapp, total, status, estoque_baixado)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, loja_id, cliente, whatsapp, total::float AS total, status, estoque_baixado, criado_em`,
        [lojaId, cliente, whatsapp, totalFinal, statusValido, baixarAgora]
      );
      const venda = vendaRows[0];

      for (const item of itensResolvidos) {
        await client.query(
          `INSERT INTO venda_itens (venda_id, produto_id, quantidade, preco_unitario)
           VALUES ($1, $2, $3, $4)`,
          [venda.id, item.produto_id, item.quantidade, item.preco_unitario]
        );
      }

      await client.query('COMMIT');
      return { ...venda, itens: itensResolvidos };
    } catch (erro) {
      await client.query('ROLLBACK');
      throw erro;
    } finally {
      client.release();
    }
  }

  let totalCalculado = 0;
  const itensResolvidos = [];

  for (const item of itensEntrada) {
    const prod = estadoMemoria.produtos.find(
      (p) => p.id === Number(item.produto_id) && p.loja_id === Number(lojaId)
    );
    if (!prod) continue;
    const qtd = Math.max(1, Math.floor(Number(item.quantidade || 1)));
    const precoUnit = Number(prod.preco);
    totalCalculado += precoUnit * qtd;
    if (baixarAgora) {
      prod.estoque = Math.max(0, prod.estoque - qtd);
    }
    itensResolvidos.push({
      id: estadoMemoria.proximoItemId++,
      venda_id: estadoMemoria.proximaVendaId,
      produto_id: prod.id,
      produto_nome: prod.nome,
      quantidade: qtd,
      preco_unitario: precoUnit,
    });
  }

  const novaVenda = {
    id: estadoMemoria.proximaVendaId++,
    loja_id: Number(lojaId),
    cliente,
    whatsapp,
    total: Number((itensResolvidos.length > 0 ? totalCalculado : Number(dados.total || 0)).toFixed(2)),
    status: statusValido,
    estoque_baixado: baixarAgora,
    criado_em: new Date().toISOString(),
    itens: itensResolvidos,
  };

  estadoMemoria.vendas.unshift(novaVenda);
  return { ...novaVenda, itens: novaVenda.itens.map((i) => ({ ...i })) };
}

export async function atualizarStatusVenda(lojaId, id, novoStatus) {
  if (!['pendente', 'pago', 'enviado', 'cancelado'].includes(novoStatus)) {
    return null;
  }

  const deveTerBaixa = novoStatus === 'pago' || novoStatus === 'enviado';

  const pool = await obterPoolPostgres();
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: atuais } = await client.query(
        'SELECT * FROM vendas WHERE id = $1 AND loja_id = $2 FOR UPDATE',
        [id, lojaId]
      );
      const vendaAtual = atuais[0];
      if (!vendaAtual) {
        await client.query('ROLLBACK');
        return null;
      }

      const { rows: itens } = await client.query(
        'SELECT produto_id, quantidade FROM venda_itens WHERE venda_id = $1',
        [id]
      );

      let novoEstoqueBaixado = Boolean(vendaAtual.estoque_baixado);

      if (deveTerBaixa && !novoEstoqueBaixado) {
        for (const item of itens) {
          await client.query(
            'UPDATE produtos SET estoque = GREATEST(0, estoque - $1) WHERE id = $2 AND loja_id = $3',
            [item.quantidade, item.produto_id, lojaId]
          );
        }
        novoEstoqueBaixado = true;
      }

      if (!deveTerBaixa && novoEstoqueBaixado) {
        for (const item of itens) {
          await client.query(
            'UPDATE produtos SET estoque = estoque + $1 WHERE id = $2 AND loja_id = $3',
            [item.quantidade, item.produto_id, lojaId]
          );
        }
        novoEstoqueBaixado = false;
      }

      const { rows: atualizadas } = await client.query(
        `UPDATE vendas SET status = $1, estoque_baixado = $2
         WHERE id = $3 AND loja_id = $4
         RETURNING id, loja_id, cliente, whatsapp, total::float AS total, status, estoque_baixado, criado_em`,
        [novoStatus, novoEstoqueBaixado, id, lojaId]
      );
      await client.query('COMMIT');
      return atualizadas[0] || null;
    } catch (erro) {
      await client.query('ROLLBACK');
      throw erro;
    } finally {
      client.release();
    }
  }

  const idx = estadoMemoria.vendas.findIndex(
    (v) => v.id === Number(id) && v.loja_id === Number(lojaId)
  );
  if (idx === -1) return null;

  const vendaAtual = estadoMemoria.vendas[idx];
  let novoEstoqueBaixado = Boolean(vendaAtual.estoque_baixado);

  if (deveTerBaixa && !novoEstoqueBaixado) {
    for (const item of vendaAtual.itens) {
      const prod = estadoMemoria.produtos.find(
        (p) => p.id === item.produto_id && p.loja_id === Number(lojaId)
      );
      if (prod) {
        prod.estoque = Math.max(0, prod.estoque - item.quantidade);
      }
    }
    novoEstoqueBaixado = true;
  } else if (!deveTerBaixa && novoEstoqueBaixado) {
    for (const item of vendaAtual.itens) {
      const prod = estadoMemoria.produtos.find(
        (p) => p.id === item.produto_id && p.loja_id === Number(lojaId)
      );
      if (prod) {
        prod.estoque = prod.estoque + item.quantidade;
      }
    }
    novoEstoqueBaixado = false;
  }

  estadoMemoria.vendas[idx] = {
    ...vendaAtual,
    status: novoStatus,
    estoque_baixado: novoEstoqueBaixado,
  };
  return { ...estadoMemoria.vendas[idx] };
}

export async function excluirVenda(lojaId, id) {
  const pool = await obterPoolPostgres();
  if (pool) {
    const { rowCount } = await pool.query('DELETE FROM vendas WHERE id = $1 AND loja_id = $2', [
      id,
      lojaId,
    ]);
    return rowCount > 0;
  }

  const idx = estadoMemoria.vendas.findIndex(
    (v) => v.id === Number(id) && v.loja_id === Number(lojaId)
  );
  if (idx === -1) return false;
  estadoMemoria.vendas.splice(idx, 1);
  return true;
}

// ============================================================================
// RESUMO DE KPIs E SÉRIE DO GRÁFICO DE DESEMPENHO
// ============================================================================

export async function obterResumoDashboard(lojaId, dias = 30) {
  const periodo = [7, 30, 90].includes(Number(dias)) ? Number(dias) : 30;
  const [loja, produtos, vendasPeriodo] = await Promise.all([
    buscarLojaPorId(lojaId),
    listarProdutos(lojaId),
    listarVendas(lojaId, { dias: periodo }),
  ]);

  const vendasConfirmadas = vendasPeriodo.filter(
    (v) => v.status === 'pago' || v.status === 'enviado'
  );
  const faturamentoTotal = vendasConfirmadas.reduce((acc, v) => acc + Number(v.total), 0);
  const pedidosRealizados = vendasConfirmadas.length;
  const ticketMedio = pedidosRealizados > 0 ? faturamentoTotal / pedidosRealizados : 0;
  const estoqueBaixoItens = produtos.filter((p) => p.estoque <= 5);
  const pedidosPendentes = vendasPeriodo.filter((v) => v.status === 'pendente');

  const numBaldes = periodo === 7 ? 7 : 6;
  const tamanhoBaldeMs = (periodo * 86400000) / numBaldes;
  const agora = Date.now();
  const serieGrafico = [];

  for (let i = numBaldes - 1; i >= 0; i--) {
    const fim = agora - i * tamanhoBaldeMs;
    const inicio = fim - tamanhoBaldeMs;
    const dataFim = new Date(fim);
    const label = dataFim.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    });

    const vendasBalde = vendasConfirmadas.filter((v) => {
      const ts = new Date(v.criado_em).getTime();
      return ts >= inicio && ts <= fim;
    });

    const valor = Number(
      vendasBalde.reduce((acc, v) => acc + Number(v.total), 0).toFixed(2)
    );

    serieGrafico.push({
      label: label.replace('.', ''),
      valor,
      pedidos: vendasBalde.length,
    });
  }

  return {
    periodo,
    loja,
    kpis: {
      faturamentoTotal: Number(faturamentoTotal.toFixed(2)),
      pedidosRealizados,
      ticketMedio: Number(ticketMedio.toFixed(2)),
      estoqueBaixo: estoqueBaixoItens.length,
    },
    vendasRecentes: vendasPeriodo.slice(0, 5),
    serieGrafico,
    alertas: {
      estoqueBaixo: estoqueBaixoItens.map((p) => ({
        id: p.id,
        nome: p.nome,
        estoque: p.estoque,
      })),
      pedidosPendentes: pedidosPendentes.map((v) => ({
        id: v.id,
        cliente: v.cliente,
        total: v.total,
      })),
    },
  };
}
