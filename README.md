# VitrinApp — Plataforma SaaS Multi-Tenant de Vitrine & Gestão Comercial

Aplicação full-stack multi-tenant com **vitrine pública configurável por loja (`/[slug]`)** e **painel administrativo isolado por lojista (`/admin`)**. A Loja #1 vem pronta para a **GabyPratas** (joias em Prata 925), e qualquer novo lojista pode criar sua própria loja em qualquer segmento (Moda, Cosméticos, Calçados, Eletrônicos, Joias ou Loja Geral) com catálogo, cores, banner, categorias, diferenciais e pedidos via WhatsApp 100% independentes.

---

## Principais Funcionalidades

### Vitrine Pública (`/` e `/[slug]`)
- **Identidade 100% configurável por loja:** cores (`--cor-primaria`, `--cor-secundaria`, `--cor-fundo`, `--cor-texto`), subtítulo da marca, banner editorial (imagem, título, destaque, subtítulo e botões), categorias da navbar, seção de diferenciais e rodapé.
- **Estética Dark Luxury:** paleta padrão Ônix (`#0A0A0A`), Grafite (`#141414`), bordas finas (`#2A2A2A`), Prata (`#C0C0C0` / `#E5E5E5`) e tipografia **Playfair Display + Montserrat**.
- **Navbar fixa responsiva:** efeito *backdrop blur*, categorias dinâmicas da loja com indicador animado, busca expansível (desktop e mobile), menu mobile e sacola com contador.
- **Link público compartilhável:** cada loja tem um endereço `/<slug>` que abre somente a vitrine; o painel permite copiar o link ou compartilhá-lo pelo WhatsApp.
- **Fechamento pelo WhatsApp:** cria um pré-pedido **`pendente`** (sem travar o estoque) e gera a mensagem pronta para o WhatsApp da loja com o número único `#ID`, itens e total.

### Painel Administrativo Multi-Lojista (`/admin/*`) — Acesso Restrito
- **Login por lojista (`/admin/login`) e Criação de Novas Lojas (`/admin/cadastro`):** cada lojista entra com e-mail e senha verificados no servidor (`scrypt`) e o sistema identifica automaticamente qual `loja_id` ele gerencia. Clientes da vitrine pública não possuem acesso ao painel (`401 Unauthorized` em `/api/admin/*`).
- **Modelos de Nicho (SaaS):** ao criar uma nova loja ou trocar de segmento em **Aparência & Tema**, o sistema pré-configura categorias, textos do banner, diferenciais e rótulo de especificação do produto (ex.: *Material*, *Tecido / Linha*, *Marca / Ativo*, *Acabamento*).
- **Visão Geral (`/admin`):** 4 KPIs (Faturamento Confirmado, Pedidos Confirmados, Ticket Médio e Estoque Baixo), tabela rápida de produtos, vendas recentes, resumo da paleta ativa e gráfico de desempenho (7, 30 ou 90 dias).
- **Produtos & Estoque (`/admin/produtos`):** CRUD completo em modal usando as categorias e o rótulo de especificação configurados pela própria loja. Para produtos na categoria **Tênis**, configure as numerações disponíveis; o cliente escolhe o número na vitrine e ele acompanha o pedido pelo WhatsApp.
- **Vendas & Pedidos (`/admin/vendas`):** gestão de pedidos com atualização de status (`pendente`, `pago`, `enviado`, `cancelado`) e **baixa/estorno automático de estoque**.
- **Aparência & Tema (`/admin/aparencia`):** editor completo em abas (**Marca & Tema**, **Banner**, **Categorias** e **Diferenciais**) com **prévia ao vivo**.
- **Exclusão de loja:** somente o proprietário pode excluir a loja; a confirmação exige digitar o endereço da vitrine e remove permanentemente os dados associados.

---

## Rotas de API

### Autenticação & Onboarding SaaS
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/auth/status` | Verifica sessão ativa e se a Loja #1 precisa de configuração inicial |
| `POST` | `/api/auth/setup` | Configuração única do proprietário inicial da Loja #1 |
| `POST` | `/api/auth/register` | Cria uma nova loja isolada + conta de proprietário (`dono`) |
| `POST` | `/api/auth/login` | Autentica o lojista por e-mail e senha e retorna token Bearer vinculado ao `loja_id` |

### Administrativas *(exigem `Authorization: Bearer <token>` e filtram por `loja_id` da sessão)*
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard?dias=30` | KPIs, alertas de estoque/pedidos e série do gráfico da loja autenticada |
| `GET` / `PATCH` | `/api/admin/loja` | Consulta e atualiza marca, cores, banner, categorias, diferenciais e rodapé |
| `GET` / `POST` | `/api/admin/produtos` | Lista e cadastra produtos da loja autenticada |
| `GET` / `PUT` / `DELETE` | `/api/admin/produtos/:id` | Consulta, edita e remove um produto da loja autenticada |
| `GET` / `POST` | `/api/admin/vendas` | Lista e cria pedidos manuais da loja autenticada |
| `PATCH` / `DELETE` | `/api/admin/vendas/:id` | Atualiza status (com baixa/estorno de estoque) ou exclui pedido |

### Públicas *(somente leitura da vitrine + pré-pedido WhatsApp)*
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/public/:slug` | Retorna configuração completa da vitrine e produtos ativos |
| `POST` | `/api/public/:slug/vendas` | Registra pré-pedido `pendente` para finalização via WhatsApp |

---

## Configuração e Execução Local

1. **Instalar dependências:** `npm install`
2. **Variáveis de ambiente:** copie `.env.example` para `.env`.
   - `DATABASE_URL`: conexão PostgreSQL / Supabase *(opcional — sem ela o sistema usa fallback em memória com a GabyPratas pronta para testes)*.
   - `VITRINAPP_USE_MEMORY_DB=true`: ignora o PostgreSQL somente em desenvolvimento local; os dados de teste são temporários e somem ao reiniciar o servidor.
   - `ADMIN_PASSWORD`: senha fixa opcional para a Loja #1 em produção.
   - `SESSION_SECRET`: chave secreta opcional para assinatura de sessões (recomendado em produção).
3. **Banco de dados PostgreSQL / Supabase:** execute `schema.sql` para criar todas as tabelas (`lojas`, `usuarios_admin`, `produtos`, `vendas`, `venda_itens`) e inserir a loja inicial `gabypratas`.
4. **Rodar em desenvolvimento:** `npm run dev` (porta `3000`).
   - Vitrine principal: `http://localhost:3000/` ou `http://localhost:3000/gabypratas`
   - Acesso lojista / criar nova loja: `http://localhost:3000/admin` ou `http://localhost:3000/admin/cadastro`
5. **Produção:** `npm run build` e `npm start`.

### Deploy no Vercel

O front-end Vite é publicado como conteúdo estático; o rewrite final para `/index.html` mantém as rotas públicas `/<slug>` funcionando como SPA. As rotas `/api/*` são direcionadas por `vercel.json` para a função Node em `api/index.ts`, que encaminha cada caminho para o Express. Configure `DATABASE_URL` nas variáveis de ambiente do projeto Vercel para persistir lojas, usuários, produtos e pedidos; o modo em memória é apenas para desenvolvimento e não é persistente em funções serverless. Depois de publicar esta alteração, faça um novo deploy.
