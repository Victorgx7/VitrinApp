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
  tamanhos JSONB NOT NULL DEFAULT '[]'::jsonb,
  preco NUMERIC(12, 2) NOT NULL CHECK (preco >= 0),
  estoque INTEGER NOT NULL DEFAULT 0 CHECK (estoque >= 0),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  imagem TEXT DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE produtos
  ADD COLUMN IF NOT EXISTS tamanhos JSONB NOT NULL DEFAULT '[]'::jsonb;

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
  preco_unitario NUMERIC(12, 2) NOT NULL CHECK (preco_unitario >= 0),
  tamanho INTEGER
);

ALTER TABLE venda_itens
  ADD COLUMN IF NOT EXISTS tamanho INTEGER;

CREATE INDEX IF NOT EXISTS idx_venda_itens_venda_id ON venda_itens(venda_id);
CREATE INDEX IF NOT EXISTS idx_venda_itens_produto_id ON venda_itens(produto_id);
