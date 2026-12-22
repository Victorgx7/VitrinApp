# Guia Completo de Estudo e Arquitetura — Plataforma SaaS GabyPratas

Este documento foi escrito como um **guia de estudo completo** explicando cada camada, arquivo, função, regra de negócio, decisão de segurança e fluxo de dados do projeto.

---

## 1. Visão Geral da Arquitetura

O projeto é uma aplicação **Full-Stack Multi-Tenant (SaaS)** construída com **React 19 + Vite + Tailwind CSS v4** no front-end e **Node.js + Express** no back-end, preparada para rodar com **PostgreSQL / Supabase** ou em **modo memória** (sem precisar configurar banco para testar).

O sistema atende **duas audiências completamente separadas**:
1. **Clientes finais (Vitrine Pública — `/` e `/[slug]`):** navegam pelo catálogo, filtram produtos, montam a sacola e geram um pré-pedido enviado ao WhatsApp da loja. Não possuem acesso algum ao painel administrativo.
2. **Lojistas (Painel Administrativo — `/admin/*`):** fazem login com e-mail e senha (ou criam uma nova loja em `/admin/cadastro`), gerenciam apenas o catálogo, pedidos, estoque e aparência da **sua própria loja**.

### Fluxo Geral da Aplicação

```text
[ Navegador do Usuário ]
        │
        ├── Vitrine Pública (/ ou /gabypratas ou /outra-loja)
        │       └── chama apenas GET /api/public/:slug
        │                     e POST /api/public/:slug/vendas
        │
        └── Painel Admin (/admin, /admin/produtos, /admin/vendas, /admin/aparencia)
                ├── Sem login → exibe AdminLogin (/admin/login ou /admin/cadastro)
                │       └── chama /api/auth/status, /api/auth/setup, /api/auth/login, /api/auth/register
                └── Com login → envia header "Authorization: Bearer <token>"
                        └── Express valida token em exigirAdminAutenticado()
                                └── extrai req.adminSession.loja_id
                                        └── chama src/lib/db.js filtrando por loja_id
                                                ├── Se DATABASE_URL existir → PostgreSQL
                                                └── Se não existir → estadoMemoria (RAM)
```

---

## 2. Mapa Completo de Pastas e Arquivos

```text
/
├── index.html                        # HTML base, fontes Google (Playfair Display, Montserrat, JetBrains Mono)
├── package.json                      # Dependências e scripts (dev, build, start, lint)
├── vite.config.ts                    # Configuração do Vite + plugin React + Tailwind v4
├── .env.example                      # Modelo de variáveis de ambiente (DATABASE_URL, ADMIN_PASSWORD, SESSION_SECRET)
├── schema.sql                        # Estrutura SQL completa para PostgreSQL / Supabase + seed da GabyPratas
├── server.ts                         # Servidor Express: rotas de API + integração com Vite (dev) ou dist/ (prod)
├── README.md                         # Resumo operacional rápido do projeto
├── DOCUMENTACAO.md                   # Este guia completo de estudo
└── src/
    ├── main.tsx                      # Ponto de entrada do React (monta <App /> no #root)
    ├── index.css                     # Tokens visuais Tailwind v4, variáveis CSS dinâmicas e estilo do <dialog> da sacola
    ├── App.tsx                       # Orquestrador SPA: roteamento, autenticação em memória e estado global do painel
    ├── types/
    │   └── loja.ts                   # Tipos TypeScript, presets de nicho SaaS e formatadores pt-BR
    ├── lib/
    │   ├── auth.js                   # Criptografia de senhas (scrypt), tokens HMAC-SHA256 e resolução de loja_id
    │   ├── db.js                     # Camada isolada de dados (PostgreSQL + fallback em memória)
    │   └── api.ts                    # Cliente HTTP do front-end (fetch + token em memória)
    ├── assets/images/                # Imagens locais de estúdio geradas para a Loja #1 (GabyPratas)
    ├── components/
    │   ├── AdminLayout.tsx           # Casca do painel: sidebar fixa, seletor multi-tenant, topbar, alertas e toasts
    │   ├── ProdutoModal.tsx          # 3 modais: criar/editar produto, ver detalhes e confirmar exclusão
    │   ├── GraficoDesempenho.tsx     # Gráfico SVG interativo de receita confirmada (7, 30 ou 90 dias)
    │   ├── ImagemJoia.tsx            # Componente de imagem com fallback elegante caso a URL falhe
    │   └── vitrine/
    │       ├── VitrineHeader.tsx     # Navbar fixa com blur, categorias dinâmicas da loja, busca e sacola
    │       ├── HeroBanner.tsx        # Banner principal editável por loja
    │       ├── FilterBar.tsx         # Barra horizontal de filtros (especificações + categorias)
    │       ├── ProductCard.tsx       # Card 4:5 com zoom editorial, parcelamento e botão de sacola
    │       ├── CartDrawer.tsx        # Sacola lateral nativa (<dialog>) + checkout para WhatsApp
    │       ├── TrustSection.tsx      # Grade de 4 diferenciais configuráveis por loja
    │       └── VitrineFooter.tsx     # Rodapé configurável + cadeado discreto para acesso do lojista
    └── pages/
        ├── VitrinePublica.tsx        # Página pública /[slug]: injeta tema CSS e conecta toda a vitrine
        ├── AdminLogin.tsx            # Tela de login multi-lojista, ativação da Loja #1 e criação de novas lojas
        ├── AdminVisaoGeral.tsx       # Dashboard principal (/admin): KPIs, tabela rápida, vendas recentes e gráfico
        ├── AdminProdutos.tsx         # Gestão completa de catálogo e estoque (/admin/produtos)
        ├── AdminVendas.tsx           # Gestão de pedidos WhatsApp com baixa/estorno automático (/admin/vendas)
        └── AdminAparencia.tsx        # Editor visual em 4 abas + prévia ao vivo da vitrine (/admin/aparencia)
```

---

## 3. Banco de Dados (`schema.sql`)

O banco foi modelado no padrão **Shared Database, Shared Schema with Tenant Discriminator (`loja_id`)** — o padrão mais adotado em plataformas SaaS iniciais e intermediárias, porque permite criar milhares de lojas sem criar um banco de dados separado para cada cliente.

### As 5 Tabelas

1. **`lojas` (Tenants / Inquilinos)**
   - Guarda a identidade e o conteúdo da vitrine de cada loja.
   - `slug` (`UNIQUE`): é o endereço público da loja na URL (`gabypratas` → `/gabypratas`).
   - `nicho`, `subtitulo_marca`, `rotulo_especificacao`: adaptam o sistema para qualquer segmento (joias, moda, cosméticos, calçados, eletrônicos, geral).
   - `cor_primaria`, `cor_secundaria`, `cor_fundo`, `cor_texto`: alimentam as variáveis CSS na vitrine.
   - `categorias` (`JSONB`): array de categorias da loja (ex.: `["Anéis", "Colares", ...]`).
   - `hero_*`, `secao_colecao_*`, `diferenciais_*`, `diferenciais` (`JSONB`), `rodape_linha`: todo o texto e imagem da vitrine salvos por loja.

2. **`usuarios_admin` (Contas dos Lojistas)**
   - Cada usuário pertence obrigatoriamente a uma loja (`loja_id REFERENCES lojas(id) ON DELETE CASCADE`).
   - `email` (`UNIQUE`): usado para login.
   - `senha_hash`: nunca guarda a senha em texto puro — armazena `salt:hash` gerado via `scrypt`.
   - `papel`: `CHECK (papel IN ('dono', 'admin', 'operador'))` — já preparado para futura gestão de equipe dentro da mesma loja.

3. **`produtos`**
   - Sempre vinculado a `loja_id` (com `ON DELETE CASCADE`).
   - Coluna `material`: armazena a especificação auxiliar do produto (no front-end o rótulo exibido muda conforme `loja.rotulo_especificacao`, como *"Material"*, *"Tecido / Linha"* ou *"Marca"*).
   - `preco` (`NUMERIC(12,2)` com `CHECK (preco >= 0)`): tipo exato para valores monetários (evita erros de ponto flutuante).
   - `estoque` (`INTEGER CHECK (estoque >= 0)`): nunca fica negativo.
   - `ativo`: controla se o item aparece ou fica oculto na vitrine pública.
   - Índices `idx_produtos_loja_id` e `idx_produtos_loja_ativo` aceleram as buscas filtradas por loja.

4. **`vendas`**
   - Sempre vinculado a `loja_id`.
   - `status`: `pendente`, `pago`, `enviado` ou `cancelado`.
   - `estoque_baixado` (`BOOLEAN`): flag fundamental para a regra de negócio do WhatsApp — garante que o estoque só é descontado **uma única vez** quando o pedido é confirmado, e que só é devolvido se já tiver sido baixado antes.

5. **`venda_itens`**
   - Liga cada pedido (`venda_id`) aos produtos comprados (`produto_id`), salvando `quantidade` e `preco_unitario` (o preço no momento da compra, para que futuras alterações de preço no catálogo não distorçam o histórico financeiro).
   - Usa `ON DELETE CASCADE` para `venda_id` (apagar pedido apaga seus itens) e `ON DELETE RESTRICT` para `produto_id` (evita quebra de histórico se o produto tiver vendas no PostgreSQL).

---

## 4. Autenticação e Segurança (`src/lib/auth.js`)

Este arquivo concentra toda a criptografia e controle de sessão do servidor.

### Como funciona cada função

- **`gerarHashSenha(senha)` e `verificarHashSenha(senhaInformada, senhaHashArmazenado)`**
  - Usa o módulo nativo `crypto.scryptSync` do Node.js com um `salt` aleatório de 16 bytes por senha.
  - Mesmo que dois lojistas escolham a mesma senha, os hashes salvos serão completamente diferentes.
  - A comparação usa `compararSeguro()` (`crypto.timingSafeEqual`), que compara os bytes em tempo constante para evitar ataques de temporização (*timing attacks*).

- **`emitirTokenSessaoAdmin(usuario)` e `verificarTokenSessaoAdmin(token)`**
  - Monta um payload JSON contendo `{ sub, usuario_id, loja_id, nome, email, papel, exp }` (válido por 12 horas), codifica em `base64url` e gera uma assinatura digital **HMAC-SHA256** usando `SESSION_SECRET`.
  - Formato do token: `<payload_base64url>.<assinatura_hmac>`.
  - Quando o navegador envia o token de volta, o servidor recalcula a assinatura HMAC. Se alguém tentar alterar o `loja_id` dentro do token para invadir outra loja, a assinatura não bate e o servidor rejeita com `401 Unauthorized`.

- **`extrairTokenBearer(req)`**
  - Lê o cabeçalho HTTP `Authorization: Bearer <token>`.

- **`getLojaIdAtual(req)` e `getUsuarioAdminAtual(req)`**
  - **Ponto mais importante da arquitetura multi-tenant:** o `loja_id` **nunca** vem do corpo (`req.body`) ou da URL enviada pelo cliente. Ele é lido **exclusivamente** de `req.adminSession.loja_id`, que foi preenchido após a verificação criptográfica do token.

- **Variáveis de ambiente suportadas**
  - `ADMIN_PASSWORD`: senha mestra opcional para a Loja #1 (`GabyPratas`). Se estiver definida, prevalece no login da Loja #1 e bloqueia a rota de primeiro acesso `/api/auth/setup`.
  - `SESSION_SECRET`: chave usada para assinar tokens. Se não configurada, o servidor gera uma chave aleatória em memória via `crypto.randomBytes(32)` a cada boot.

---

## 5. Camada de Dados Isolada (`src/lib/db.js`)

Todo acesso ao banco fica isolado aqui — o restante do código nunca escreve SQL diretamente.

### Modo Dual: PostgreSQL + Fallback em Memória

- **`obterPoolPostgres()`:** verifica se `process.env.DATABASE_URL` existe. Se sim, importa `pg` dinamicamente e cria um `Pool` de conexões. Se não existir, retorna `null` e todas as funções operam sobre o objeto `estadoMemoria` (que já vem populado com a **GabyPratas**, 6 produtos e 10 pedidos de exemplo).
- **Por que isso é ótimo para estudar e desenvolver?** Você consegue testar o sistema inteiro imediatamente, e quando quiser ir para produção, basta adicionar `DATABASE_URL` e rodar `schema.sql` — sem reescrever uma linha de rota ou front-end.

### Sanitização e Validação de Entrada

- **`sanitizarSlug(valor)` + `SLUGS_RESERVADOS`:** remove acentos, força minúsculas, troca espaços por hífen e bloqueia palavras reservadas (`admin`, `api`, `auth`, `login`, `cadastro`, `assets`, etc.) para que nenhuma loja consiga sequestrar rotas do sistema.
- **`sanitizarUrlImagem(url)`:** aceita apenas caminhos locais começando com `/` ou URLs válidas `http://` / `https://`. Bloqueia esquemas perigosos como `javascript:` ou `data:`.
- **`normalizarLoja(registro)`:** garante que toda loja retornada (seja do Postgres ou memória) tenha todas as propriedades preenchidas com fallback seguro a partir de `PRESETS_NICHO_SERVIDOR`.

### Onboarding Atômico (`registrarNovaLojaComAdmin`)

Quando um novo lojista preenche o formulário **Criar Nova Loja**:
1. Verifica se o `slug` é válido e não existe outra loja com o mesmo endereço (retorna erro `SLUG_EM_USO` → HTTP `409`).
2. Verifica se o `email` já está cadastrado (retorna erro `EMAIL_EM_USO` → HTTP `409`).
3. Carrega o preset do nicho escolhido (`joias`, `moda`, `cosmeticos`, `calcados`, `eletronicos` ou `geral`) para preencher automaticamente categorias, banner, diferenciais e rótulo de especificação.
4. No PostgreSQL, executa tudo dentro de uma transação (`BEGIN` → `INSERT lojas` → `INSERT usuarios_admin` → `COMMIT`; se qualquer passo falhar, faz `ROLLBACK`).

### Regra de Ouro do Estoque no WhatsApp (`criarVenda` e `atualizarStatusVenda`)

1. **Pré-pedido na vitrine:** chega com `status = 'pendente'` e `estoque_baixado = false`. Nenhum item é descontado ainda (evita que curiosos que não concluem no WhatsApp zerem o estoque da loja).
2. **Confirmação de pagamento (`pago` ou `enviado`):**
   - No Postgres, usa transação com `SELECT * FROM vendas WHERE id = $1 AND loja_id = $2 FOR UPDATE` (evita concorrência/dupla baixa).
   - Se `deveTerBaixa && !novoEstoqueBaixado`: percorre `venda_itens`, subtrai `quantidade` de `produtos.estoque` (`GREATEST(0, estoque - qtd)`) e marca `estoque_baixado = true`.
3. **Cancelamento ou retorno para pendente (`cancelado` / `pendente`):**
   - Se `!deveTerBaixa && novoEstoqueBaixado`: devolve automaticamente as quantidades para `produtos.estoque` e marca `estoque_baixado = false`.

### KPIs e Série do Gráfico (`obterResumoDashboard`)

- Filtra vendas pelo período selecionado (`7`, `30` ou `90` dias).
- **Faturamento Total**, **Pedidos Realizados** e **Ticket Médio** consideram **apenas vendas confirmadas (`pago` e `enviado`)** — pedidos pendentes ou cancelados não inflam o faturamento!
- Divide o período em baldes temporais (7 baldes para 7 dias; 6 baldes para 30 ou 90 dias) para alimentar o gráfico SVG.
- Monta os alertas de **estoque baixo** (`estoque <= 5`) e **pedidos pendentes** exibidos no sino de notificações da topbar.

---

## 6. Servidor Express e Rotas de API (`server.ts`)

O `server.ts` unifica API + Front-end na porta `3000`:
- Em **desenvolvimento** (`NODE_ENV !== 'production'`), acopla o servidor do Vite em `middlewareMode: true` (`app.use(vite.middlewares)`).
- Em **produção**, serve os arquivos estáticos compilados em `dist/` e redireciona rotas SPA (`*`) para `dist/index.html`.

### Grupo 1 — Autenticação e Onboarding (`/api/auth/*`)

| Rota | Método | O que faz |
| :--- | :---: | :--- |
| `/api/auth/status` | `GET` | Verifica se o token Bearer atual é válido e se a Loja #1 ainda precisa da configuração de primeiro acesso (`precisaConfigurarSenha`). |
| `/api/auth/setup` | `POST` | Rota de uso único: cria o primeiro usuário `dono` da Loja #1 (GabyPratas) se nenhum existir e se `ADMIN_PASSWORD` não estiver definida. Trava automaticamente depois. |
| `/api/auth/register` | `POST` | Cria uma nova loja + conta de proprietário com senha `scrypt` e já devolve o token Bearer pronto para entrar no painel. |
| `/api/auth/login` | `POST` | Autentica qualquer lojista por `email` + `senha` em `usuarios_admin` (ou aceita `ADMIN_PASSWORD` para a Loja #1). Retorna mensagem genérica `"E-mail ou senha inválidos."` em caso de falha para não vazar quais e-mails existem. |

### Grupo 2 — API Administrativa (`/api/admin/*`)

Todas as rotas desse roteador passam pelo middleware **`exigirAdminAutenticado`**: sem token válido → `401 Unauthorized`.

| Rota | Método | O que faz |
| :--- | :---: | :--- |
| `/api/admin/dashboard?dias=30` | `GET` | Retorna loja, usuário, 4 KPIs, vendas recentes, série do gráfico e alertas do `loja_id` autenticado. |
| `/api/admin/loja` | `GET` / `PATCH` | Lê ou atualiza nome, slug, nicho, cores (validadas com regex `#RRGGBB`), banner, categorias, diferenciais e rodapé da loja autenticada. |
| `/api/admin/produtos` | `GET` / `POST` | Lista produtos (com filtros de status, busca e categoria) ou cria novo produto no `loja_id` autenticado. |
| `/api/admin/produtos/:id` | `GET` / `PUT` / `DELETE` | Busca, edita ou exclui produto verificando sempre `id` **e** `loja_id` (um lojista nunca consegue alterar produto de outra loja). |
| `/api/admin/vendas` | `GET` / `POST` | Lista pedidos ou cria pedido manual no `loja_id` autenticado. |
| `/api/admin/vendas/:id` | `PATCH` / `DELETE` | Muda o status (disparando baixa ou estorno de estoque) ou exclui pedido da loja autenticada. |

### Grupo 3 — API Pública da Vitrine (`/api/public/*`)

Sem autenticação — expõe **apenas** informações públicas da vitrine (nunca expõe usuários, senhas ou pedidos de outros clientes).

| Rota | Método | O que faz |
| :--- | :---: | :--- |
| `/api/public/:slug` | `GET` | Busca a loja pelo `slug` e retorna sua configuração visual + apenas os produtos com `ativo = true`. |
| `/api/public/:slug/vendas` | `POST` | Registra o pré-pedido da sacola sempre com `status = 'pendente'` (sem baixar estoque) e devolve o `#ID` do pedido para montar o link do WhatsApp. |

---

## 7. Front-End: Orquestração, Cliente HTTP e Tipos

### `src/lib/api.ts`
- Mantém `let tokenAdminMemoria: string | null = null;` **apenas em memória JS** (nunca grava em `localStorage` ou `sessionStorage`, protegendo contra roubo de token por scripts maliciosos).
- A função interna `requisitar(url, opcoes, enviarAuth)` adiciona automaticamente `Content-Type: application/json`, anexa `Authorization: Bearer ...` quando `enviarAuth = true` e converte erros da API em `Error` com propriedade `.status` (usada no `App.tsx` para detectar `401` e deslogar automaticamente).

### `src/types/loja.ts`
- Define todas as interfaces TypeScript (`Loja`, `Produto`, `Venda`, `VendaItem`, `UsuarioAdmin`, `ResumoDashboard`, `DiferencialLoja`, `PresetNicho`).
- Centraliza `PRESETS_NICHO`: os 6 modelos prontos de segmento com categorias, sugestões de especificação, textos de banner, 4 diferenciais e linha de rodapé.
- Contém os formatadores brasileiros: `formatarMoeda` (`R$ 249,90`), `formatarParcelamento` (`ou 3x de R$ 83,30 sem juros`), `formatarDataCurta`, `formatarDataHora` e `formatarWhatsAppExibicao`.

### `src/App.tsx` (O Cérebro do Front-End)
- **Roteamento SPA leve:** usa `window.location.pathname` + `window.history.pushState` + listener `popstate`.
  - `/` normaliza automaticamente para `/gabypratas`.
  - Qualquer rota que **não** comece com `/admin` renderiza `<VitrinePublica slug={...} />`.
  - Qualquer rota `/admin` ou `/admin/*`:
    1. Consulta `/api/auth/status` enquanto mostra `"Verificando credenciais..."`.
    2. Se não estiver autenticado (ou se estiver em `/admin/login` ou `/admin/cadastro`), renderiza `<AdminLogin />`.
    3. Se estiver autenticado, renderiza `<AdminLayout>` envolvendo a página correspondente (`/admin`, `/admin/produtos`, `/admin/vendas` ou `/admin/aparencia`).
- **Sincronização de estado:** quando o lojista cria/edita/exclui produto, dá baixa em uma venda ou salva a aparência, `App.tsx` chama `carregarDadosAdmin(periodo)`, atualizando instantaneamente KPIs, gráfico, alertas, tabelas e notificações toast.

---

## 8. Estilização e Design System (`index.html` e `src/index.css`)

### Tipografia (`index.html`)
Carrega 3 famílias do Google Fonts:
- **Playfair Display (`font-serif`):** títulos editoriais, nome da marca e nomes de produtos.
- **Montserrat (`font-sans`):** navegação, descrições, labels e botões.
- **JetBrains Mono (`font-mono tabular-nums`):** preços, quantidades de estoque, datas, códigos `#ID` e hexadecimais — `tabular-nums` alinha perfeitamente colunas numéricas em tabelas e KPIs.

### Paleta e Variáveis CSS (`src/index.css`)
- Bloco `@theme` do Tailwind CSS v4 define tokens utilitários como `bg-onyx` (`#0A0A0A`), `bg-graphite` (`#141414`), `border-hairline` (`#2A2A2A`), `text-silver` (`#C0C0C0`), `text-silver-light` (`#E5E5E5`), `text-champagne` (`#D4AF37`), `text-ink-primary` (`#F2F2F2`) e `text-ink-secondary` (`#9E9E9E`).
- **Tema dinâmico multi-tenant:** em `VitrinePublica.tsx` e na prévia de `AdminAparencia.tsx`, o container raiz injeta via `style`:
  - `--cor-primaria` (botões principais, destaque itálico do hero, abas ativas)
  - `--cor-secundaria` (subtítulo da marca, etiquetas/kickers)
  - `--cor-fundo` (fundo da vitrine)
  - `--cor-texto` (tipografia principal)
- **Animação da Sacola (`dialog.cart-drawer`):** usa o elemento HTML nativo `<dialog>` com `showModal()`, `::backdrop` com `backdrop-filter: blur(6px)` e `@starting-style` + `transition-behavior: allow-discrete` para deslizar suavemente da direita sem bibliotecas externas, travando o scroll do `body` via `body:has(dialog.cart-drawer[open])`.

---

## 9. Explicação de Cada Página e Componente

### Vitrine Pública (`src/pages/VitrinePublica.tsx` + `src/components/vitrine/*`)
- **`VitrinePublica.tsx`:** carrega `GET /api/public/:slug`, monta os filtros combinando `loja.categorias` + especificações dos produtos, mantém o estado local da sacola (`sacola`) e exibe um botão discreto `"Voltar ao Painel Admin"` **somente** quando `adminAutenticado === true`.
- **`VitrineHeader.tsx`:** navbar fixa (`fixed inset-x-0 top-0`), escurece o backdrop blur após `scrollY > 24`, exibe até 4 categorias configuradas pela loja (além de `"Coleção"`) com sublinhado animado (`scale-x-100`), busca expansível (desktop e mobile), menu hambúrguer mobile e ícone da sacola com contador.
- **`HeroBanner.tsx`:** renderiza a fotografia `loja.hero_imagem` com gradientes escuros para legibilidade (ou um degradê radial sofisticado se a loja não tiver foto de capa), além de badge, título, destaque em itálico, subtítulo e botões configuráveis.
- **`FilterBar.tsx`:** barra de abas com rolagem horizontal no mobile (`no-scrollbar`) e contador tabular de itens encontrados.
- **`ProductCard.tsx`:** card com foto `aspect-[4/5]`, efeito de zoom suave (`group-hover:scale-105`), etiqueta de especificação ou `"Esgotado"`, alerta `"Últimas X"` quando `estoque <= 5`, preço + parcelamento em 3x e feedback visual `"Adicionado"` por 1,8s ao clicar.
- **`CartDrawer.tsx`:** controla a sacola lateral. Ao enviar o formulário, chama `POST /api/public/:slug/vendas`, recebe o `#ID` do pré-pedido criado como `pendente`, monta o link `https://wa.me/<whatsapp_loja>?text=...` já com todos os itens e exibe o botão **"Abrir Conversa no WhatsApp"**.
- **`TrustSection.tsx`:** mapeia os nomes de ícone (`award`, `sparkles`, `shield`, `truck`, `star`, `check`, `clock`, `heart`) para ícones `lucide-react` e renderiza os diferenciais cadastrados pela loja.
- **`VitrineFooter.tsx`:** exibe marca, subtítulo, linha de destaque, links de âncora e um cadeado discreto no canto direito que leva para `/admin`.

### Painel Administrativo (`src/pages/Admin*.tsx` + `src/components/*`)
- **`AdminLogin.tsx`:** gerencia 3 cenários em uma única interface limpa:
  1. **Primeiro acesso da Loja #1:** ativa nome, e-mail e senha do dono da GabyPratas (`/api/auth/setup`).
  2. **Login de qualquer lojista:** e-mail + senha (`/api/auth/login`).
  3. **Criar Nova Loja (SaaS):** cria nova loja com geração automática de slug + escolha de nicho (`/api/auth/register`).
- **`AdminLayout.tsx`:** sidebar responsiva (fixa no desktop, gaveta no mobile), seletor de loja mostrando `Loja #ID` + botão `"Criar nova loja (SaaS)"`, barra superior com busca global, filtro de período (`7`, `30`, `90` dias), central de alertas (estoque baixo + pedidos pendentes), botão `+ Novo Produto`, perfil do lojista com botão de logout e sistema de notificações toast.
- **`AdminVisaoGeral.tsx`:** exibe os 4 cards de KPI, tabela resumida de produtos com filtros (`Todos`, `Ativos`, `Sem Estoque`), lista de vendas recentes, resumo da paleta ativa e o `<GraficoDesempenho />`.
- **`AdminProdutos.tsx`:** resumo de catálogo (itens cadastrados, unidades em estoque, valor imobilizado), filtros por status + categorias dinâmicas da loja, ordenação (recentes, maior/menor preço, menor estoque) e ações rápidas (visualizar, editar, excluir).
- **`ProdutoModal.tsx`:** contém `ProdutoFormModal` (lê categorias e `rotulo_especificacao` da loja + sugestões via `<datalist>`), `ProdutoDetalhesModal` e `ConfirmarExclusaoModal`.
- **`AdminVendas.tsx`:** mostra receita confirmada e contagem por status, lista todos os pedidos com link direto para chamar o cliente no WhatsApp, seletor de status em cada linha, indicador `"Baixa no estoque aplicada" / "Sem baixa no estoque"`, botão rápido **"Dar Baixa"** em pedidos pendentes e modal de **"Pedido Manual"**.
- **`AdminAparencia.tsx`:** editor em 4 abas (**Marca & Tema**, **Banner**, **Categorias**, **Diferenciais**) com botão **"Aplicar Textos do Nicho"** e coluna direita fixa (`sticky`) mostrando a **Prévia ao Vivo** reagindo em tempo real a cada tecla digitada.
- **`GraficoDesempenho.tsx`:** gráfico SVG puro (sem bibliotecas pesadas), com linha de receita, área com gradiente prata e tooltip interativo ao passar o mouse ou clicar em qualquer ponto.
- **`ImagemJoia.tsx`:** componente utilitário que renderiza a imagem com `referrerPolicy="no-referrer"` e substitui automaticamente por um container elegante com ícone caso a URL esteja vazia ou falhe ao carregar.

---

## 10. Fluxos Práticos Passo a Passo

### Fluxo A — Compra pelo WhatsApp e Baixa Automática
1. O cliente acessa `/gabypratas`, adiciona 2 itens à sacola e clica em **Finalizar Pedido pelo WhatsApp**.
2. O front-end envia `POST /api/public/gabypratas/vendas`.
3. O servidor cria a venda `#1051` com `status = 'pendente'` e `estoque_baixado = false`. O estoque **não muda** ainda.
4. O cliente clica no botão gerado e abre o WhatsApp da loja com o código `#1051`, itens e total preenchidos.
5. Após receber o Pix/pagamento no WhatsApp, o lojista entra em `/admin/vendas`, encontra o `#1051` e clica em **Dar Baixa** (ou muda o status para `Pago`).
6. O servidor executa `PATCH /api/admin/vendas/1051`, reduz o estoque de cada item automaticamente, marca `estoque_baixado = true` e recalcula os KPIs e o gráfico.
7. Se o cliente desistir e o lojista mudar o pedido para `Cancelado`, os itens voltam automaticamente ao estoque.

### Fluxo B — Reutilizando o SaaS para Outro Nicho
1. Um novo cliente acessa `/admin/cadastro` (ou clica em **Criar Nova Loja** na tela de login).
2. Preenche nome (ex.: *Atelier Solis*), slug (`atelier-solis`), segmento (**Moda & Vestuário**), WhatsApp, e-mail e senha.
3. O servidor cria a Loja #2 no banco com categorias de moda (*Vestidos, Camisas, Calças...*), rótulo *Tecido / Linha*, textos de banner e diferenciais próprios — sem acesso a nenhum dado da Loja #1.
4. O novo lojista ajusta as cores/banner em **Aparência & Tema**, cadastra suas roupas em **Produtos** e compartilha `seusite.com/atelier-solis` com seus clientes.

---

## 11. Próximos Passos para Escalar como SaaS Comercial (Roadmap de Estudo)

Quando quiser transformar este projeto em um produto comercial completo, a arquitetura atual já facilita evoluir nestes 4 pilares:
1. **Banco persistente em produção:** conectar um PostgreSQL (Supabase, Neon ou Cloud SQL) via `DATABASE_URL` e executar `schema.sql`.
2. **Upload real de imagens:** integrar um storage de arquivos (Supabase Storage, Cloudflare R2 ou S3) para o lojista enviar fotos do celular/computador em vez de colar URLs.
3. **Cobrança e planos (Billing):** adicionar uma coluna `plano` e `assinatura_status` na tabela `lojas` conectada via webhook ao Stripe, Mercado Pago ou Asaas.
4. **Domínio personalizado por loja:** adicionar `dominio_customizado` na tabela `lojas` e resolver a loja pelo header `Host` da requisição além do `/:slug`.
