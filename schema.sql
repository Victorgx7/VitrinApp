-- ============================================================================
-- SCHEMA SQL — SASS_ecommerce (Plataforma SaaS Multi-Tenant de Vitrine & Gestão Comercial)
-- Compatível com PostgreSQL 14+ / Supabase
-- ============================================================================

-- 1. Tabela de Lojas (Tenants) — Personalização completa por nicho e marca
CREATE TABLE IF NOT EXISTS lojas (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  nome VARCHAR(160) NOT NULL,
  nicho VARCHAR(60) NOT NULL DEFAULT 'joias',
  subtitulo_marca VARCHAR(120) NOT NULL DEFAULT '',
  rotulo_especificacao VARCHAR(80) NOT NULL DEFAULT 'Especificação',
  whatsapp VARCHAR(30) NOT NULL DEFAULT '',
  logo_url TEXT DEFAULT '',
  cor_primaria VARCHAR(20) NOT NULL DEFAULT '#E5E5E5',
  cor_secundaria VARCHAR(20) NOT NULL DEFAULT '#C0C0C0',
  cor_fundo VARCHAR(20) NOT NULL DEFAULT '#0A0A0A',
  cor_texto VARCHAR(20) NOT NULL DEFAULT '#F2F2F2',
  categorias JSONB NOT NULL DEFAULT '["Destaques", "Lançamentos"]'::jsonb,
  hero_badge VARCHAR(120) NOT NULL DEFAULT 'Coleção Atemporal',
  hero_titulo VARCHAR(160) NOT NULL DEFAULT 'Curadoria exclusiva.',
  hero_destaque VARCHAR(160) NOT NULL DEFAULT 'Estilo em cada detalhe.',
  hero_subtitulo TEXT NOT NULL DEFAULT '',
  hero_cta VARCHAR(80) NOT NULL DEFAULT 'Ver Catálogo',
  hero_cta_secundario VARCHAR(80) NOT NULL DEFAULT 'Nossos Diferenciais',
  hero_imagem TEXT DEFAULT '',
  secao_colecao_badge VARCHAR(120) NOT NULL DEFAULT 'Curadoria Exclusiva',
  secao_colecao_titulo VARCHAR(160) NOT NULL DEFAULT 'Nossa Coleção',
  diferenciais_badge VARCHAR(120) NOT NULL DEFAULT 'Nossa Garantia',
  diferenciais_titulo VARCHAR(160) NOT NULL DEFAULT 'Excelência em cada detalhe',
  diferenciais_subtitulo TEXT NOT NULL DEFAULT '',
  diferenciais JSONB NOT NULL DEFAULT '[]'::jsonb,
  rodape_linha VARCHAR(220) NOT NULL DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabela de Usuários Administrativos (Login Multi-Lojista por E-mail e Senha)
CREATE TABLE IF NOT EXISTS usuarios_admin (
  id SERIAL PRIMARY KEY,
  loja_id INTEGER NOT NULL REFERENCES lojas(id) ON DELETE CASCADE,
  nome VARCHAR(160) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  papel VARCHAR(30) NOT NULL DEFAULT 'dono'
    CHECK (papel IN ('dono', 'admin', 'operador')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_admin_loja_id ON usuarios_admin(loja_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_admin_email ON usuarios_admin(LOWER(email));

-- 3. Tabela de Produtos (sempre vinculada a loja_id)
CREATE TABLE IF NOT EXISTS produtos (
  id SERIAL PRIMARY KEY,
  loja_id INTEGER NOT NULL REFERENCES lojas(id) ON DELETE CASCADE,
  nome VARCHAR(200) NOT NULL,
  categoria VARCHAR(80) NOT NULL,
  material VARCHAR(80) NOT NULL DEFAULT '',
  preco NUMERIC(12, 2) NOT NULL CHECK (preco >= 0),
  estoque INTEGER NOT NULL DEFAULT 0 CHECK (estoque >= 0),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  imagem TEXT DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_produtos_loja_id ON produtos(loja_id);
CREATE INDEX IF NOT EXISTS idx_produtos_loja_ativo ON produtos(loja_id, ativo);

-- 4. Tabela de Vendas / Pedidos (sempre vinculada a loja_id)
CREATE TABLE IF NOT EXISTS vendas (
  id SERIAL PRIMARY KEY,
  loja_id INTEGER NOT NULL REFERENCES lojas(id) ON DELETE CASCADE,
  cliente VARCHAR(160) NOT NULL,
  whatsapp VARCHAR(30) NOT NULL DEFAULT '',
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente', 'pago', 'enviado', 'cancelado')),
  estoque_baixado BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendas_loja_id ON vendas(loja_id);
CREATE INDEX IF NOT EXISTS idx_vendas_loja_status ON vendas(loja_id, status);
CREATE INDEX IF NOT EXISTS idx_vendas_loja_criado_em ON vendas(loja_id, criado_em DESC);

-- 5. Tabela de Itens da Venda
CREATE TABLE IF NOT EXISTS venda_itens (
  id SERIAL PRIMARY KEY,
  venda_id INTEGER NOT NULL REFERENCES vendas(id) ON DELETE CASCADE,
  produto_id INTEGER NOT NULL REFERENCES produtos(id) ON DELETE RESTRICT,
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario NUMERIC(12, 2) NOT NULL CHECK (preco_unitario >= 0)
);

CREATE INDEX IF NOT EXISTS idx_venda_itens_venda_id ON venda_itens(venda_id);
CREATE INDEX IF NOT EXISTS idx_venda_itens_produto_id ON venda_itens(produto_id);

-- ============================================================================
-- SEED INICIAL — Loja 1 (GabyPratas — Joias em Prata 925)
-- ============================================================================

INSERT INTO lojas (
  id,
  slug,
  nome,
  nicho,
  subtitulo_marca,
  rotulo_especificacao,
  whatsapp,
  logo_url,
  cor_primaria,
  cor_secundaria,
  cor_fundo,
  cor_texto,
  categorias,
  hero_badge,
  hero_titulo,
  hero_destaque,
  hero_subtitulo,
  hero_cta,
  hero_cta_secundario,
  hero_imagem,
  secao_colecao_badge,
  secao_colecao_titulo,
  diferenciais_badge,
  diferenciais_titulo,
  diferenciais_subtitulo,
  diferenciais,
  rodape_linha
)
VALUES (
  1,
  'gabypratas',
  'GabyPratas',
  'joias',
  'Prata 925',
  'Material',
  '5511998423190',
  '',
  '#E5E5E5',
  '#C0C0C0',
  '#0A0A0A',
  '#F2F2F2',
  '["Anéis", "Colares", "Brincos", "Pulseiras", "Conjuntos", "Pingentes", "Tornozeleiras"]'::jsonb,
  'Coleção Atemporal',
  'Brilho silencioso.',
  'Presença eterna.',
  'Joias minimalistas em Prata 925 legítima e vitalícia, desenhadas para atravessar tendências com absoluta sofisticação.',
  'Ver Coleção',
  'Garantia & Qualidade',
  '/src/assets/images/hero_noir_prata_1797913141587.jpg',
  'Curadoria Exclusiva',
  'Nossa Coleção',
  'Nossa Garantia',
  'Excelência em cada detalhe',
  'Compromisso rigoroso com pureza dos metais, acabamento artesanal e experiência impecável do pedido ao unboxing.',
  '[
    {"icone":"award","titulo":"Prata 925 legítima","descricao":"Peças confeccionadas em prata de lei maciça com certificado de autenticidade e brilho duradouro."},
    {"icone":"sparkles","titulo":"Garantia vitalícia em nossas peças","descricao":"Garantia de por vida no teor da prata em todas as nossas peças, com suporte dedicado pós-compra."},
    {"icone":"shield","titulo":"Hipoalergênico (Níquel Free)","descricao":"Ligas livres de níquel e metais agressivos, pensadas para conforto absoluto em peles sensíveis."},
    {"icone":"truck","titulo":"Envio seguro e rápido","descricao":"Embalagem rígida discreta, rastreamento completo em todo o Brasil e proteção integral até a entrega."}
  ]'::jsonb,
  'Prata 925 | Garantia Vitalícia | Entrega Rápida'
)
ON CONFLICT (slug) DO NOTHING;

SELECT setval(pg_get_serial_sequence('lojas', 'id'), COALESCE((SELECT MAX(id) FROM lojas), 1));

INSERT INTO produtos (loja_id, nome, categoria, material, preco, estoque, ativo, imagem)
VALUES
  (1, 'Anel Solitário Lumière', 'Anéis', 'Prata 925', 249.90, 14, TRUE, '/src/assets/images/produto_anel_prata_1797913143185.jpg'),
  (1, 'Colar Veneziana Hexágono', 'Colares', 'Prata 925', 319.00, 4, TRUE, '/src/assets/images/produto_colar_veneziana_1797913143232.jpg'),
  (1, 'Pulseira Riviera Zircônia', 'Pulseiras', 'Prata 925', 489.00, 3, TRUE, '/src/assets/images/produto_pulseira_riviera_1797913145173.jpg'),
  (1, 'Brinco Argola Escultural', 'Brincos', 'Prata 925', 198.00, 18, TRUE, '/src/assets/images/produto_brinco_argola_1797913143151.jpg'),
  (1, 'Choker Elos Ovais', 'Colares', 'Prata 925', 389.00, 0, TRUE, '/src/assets/images/produto_choker_elos_1797913144596.jpg'),
  (1, 'Conjunto Minimalist Obsidiana', 'Conjuntos', 'Prata 925', 649.00, 7, TRUE, '/src/assets/images/hero_noir_prata_1797913141587.jpg');

INSERT INTO vendas (loja_id, cliente, whatsapp, total, status, estoque_baixado, criado_em)
VALUES
  (1, 'Mariana Albuquerque', '5511987654321', 489.00, 'pago', TRUE, NOW() - INTERVAL '1 day'),
  (1, 'Beatriz Nogueira', '5521994321180', 568.90, 'enviado', TRUE, NOW() - INTERVAL '3 days'),
  (1, 'Camila Ferraz', '5511971204498', 319.00, 'pendente', FALSE, NOW() - INTERVAL '4 hours');
