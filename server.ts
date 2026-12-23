import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  emitirTokenSessaoAdmin,
  extrairTokenBearer,
  formatarUsuarioResposta,
  gerarHashSenha,
  getLojaIdAtual,
  getUsuarioAdminAtual,
  verificarHashSenha,
  verificarTokenSessaoAdmin,
} from './src/lib/auth.js';
import {
  atualizarLoja,
  atualizarProduto,
  atualizarStatusVenda,
  buscarLojaPorId,
  buscarLojaPublicaPorSlug,
  buscarProdutoPorId,
  buscarUsuarioAdminPorEmail,
  criarProduto,
  criarVenda,
  excluirLoja,
  excluirProduto,
  excluirVenda,
  listarProdutos,
  listarVendas,
  obterResumoDashboard,
  registrarNovaLojaComAdmin,
} from './src/lib/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AdminRequest extends Request {
  adminSession?: {
    sub: string;
    usuario_id: number;
    loja_id: number;
    nome: string;
    email: string;
    papel: string;
    exp: number;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ehCategoriaTenis(categoria: unknown): boolean {
  return String(categoria || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase() === 'tenis';
}

function normalizarTamanhosProduto(categoria: unknown, tamanhos: unknown): number[] | null {
  if (!ehCategoriaTenis(categoria)) return [];
  if (!Array.isArray(tamanhos) || tamanhos.length === 0) return null;

  const tamanhosNumericos = tamanhos.map(Number);
  if (
    tamanhosNumericos.some(
      (tamanho) => !Number.isInteger(tamanho) || tamanho < 10 || tamanho > 60
    )
  ) {
    return null;
  }
  return Array.from(new Set(tamanhosNumericos)).sort((a, b) => a - b);
}

/**
 * Middleware de segurança multi-tenant: bloqueia qualquer acesso às rotas /api/admin/*
 * sem token administrativo válido verificado no servidor.
 */
function exigirAdminAutenticado(req: AdminRequest, res: Response, next: NextFunction) {
  const token = extrairTokenBearer(req);
  const sessao = verificarTokenSessaoAdmin(token);
  if (!sessao) {
    return res.status(401).json({
      erro: 'Acesso restrito. Faça login como lojista para continuar.',
    });
  }
  req.adminSession = sessao;
  return next();
}

export function criarAppApi() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // ==========================================================================
  // ROTAS DE AUTENTICAÇÃO & ONBOARDING SAAS MULTI-LOJISTA (/api/auth/*)
  // ==========================================================================

  app.get('/api/auth/status', async (req: AdminRequest, res: Response) => {
    try {
      const token = extrairTokenBearer(req);
      const sessao = verificarTokenSessaoAdmin(token);
      if (sessao) {
        const lojaExistente = await buscarLojaPorId(sessao.loja_id);
        if (lojaExistente) {
          req.adminSession = sessao;
          return res.json({
            autenticado: true,
            usuario: getUsuarioAdminAtual(req),
          });
        }
      }
      return res.json({
        autenticado: false,
        usuario: null,
      });
    } catch (erro) {
      console.error('Erro em GET /api/auth/status:', erro);
      return res.status(500).json({ erro: 'Erro ao verificar status de autenticação.' });
    }
  });

  // Cadastro SaaS (Onboarding): cria uma nova loja isolada + conta do proprietário
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { nomeLoja, slug, nicho, whatsapp, nomeAdmin, email, senha } = req.body || {};

      if (!nomeLoja || String(nomeLoja).trim().length < 2) {
        return res.status(400).json({ erro: 'Informe o nome da sua loja (mínimo 2 caracteres).' });
      }
      if (!nomeAdmin || String(nomeAdmin).trim().length < 2) {
        return res.status(400).json({ erro: 'Informe o nome do responsável pela loja.' });
      }
      const emailLimpo = String(email || '').trim().toLowerCase();
      if (!EMAIL_REGEX.test(emailLimpo)) {
        return res.status(400).json({ erro: 'Informe um e-mail válido para acesso ao painel.' });
      }
      const senhaLimpa = String(senha || '').trim();
      if (senhaLimpa.length < 6) {
        return res.status(400).json({ erro: 'Crie uma senha com pelo menos 6 caracteres.' });
      }

      const { loja, usuario } = await registrarNovaLojaComAdmin({
        nomeLoja: String(nomeLoja).trim(),
        slug: String(slug || nomeLoja),
        nicho: String(nicho || 'geral'),
        whatsapp: String(whatsapp || ''),
        nomeAdmin: String(nomeAdmin).trim(),
        email: emailLimpo,
        senhaHash: gerarHashSenha(senhaLimpa),
      });

      const token = emitirTokenSessaoAdmin(usuario);
      return res.status(201).json({
        token,
        loja,
        usuario: formatarUsuarioResposta(usuario),
      });
    } catch (erro: unknown) {
      const err = erro as { code?: string; message?: string };
      if (err?.code === 'SLUG_EM_USO' || err?.code === 'EMAIL_EM_USO') {
        return res.status(409).json({ erro: err.message });
      }
      if (err?.code === 'SLUG_INVALIDO') {
        return res.status(400).json({ erro: err.message });
      }
      console.error('Erro em POST /api/auth/register:', erro);
      return res.status(500).json({ erro: 'Não foi possível criar a nova loja agora.' });
    }
  });

  // Login Multi-Lojista (e-mail + senha, identificando automaticamente o loja_id)
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { email, senha } = req.body || {};
      const emailLimpo = String(email || '').trim().toLowerCase();
      const senhaEntrada = String(senha || '');

      if (!emailLimpo || !senhaEntrada) {
        return res.status(400).json({ erro: 'Informe seu e-mail e senha para entrar.' });
      }

      const usuarioDb = await buscarUsuarioAdminPorEmail(emailLimpo);
      if (usuarioDb && verificarHashSenha(senhaEntrada, usuarioDb.senha_hash)) {
        const token = emitirTokenSessaoAdmin(usuarioDb);
        return res.json({
          token,
          usuario: formatarUsuarioResposta(usuarioDb),
        });
      }

      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    } catch (erro) {
      console.error('Erro em POST /api/auth/login:', erro);
      return res.status(500).json({ erro: 'Erro ao validar credenciais.' });
    }
  });

  // ==========================================================================
  // ROTAS DE API ADMINISTRATIVAS — PROTEGIDAS POR exigirAdminAutenticado
  // ==========================================================================

  const adminRouter = express.Router();
  adminRouter.use(exigirAdminAutenticado);

  // GET /api/admin/dashboard?dias=30
  adminRouter.get('/dashboard', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const dias = Number(req.query.dias || 30);
      const resumo = await obterResumoDashboard(lojaId, dias);
      if (!resumo.loja) {
        return res.status(401).json({ erro: 'Sessão inválida ou loja não encontrada.' });
      }
      return res.json({
        ...resumo,
        usuario: getUsuarioAdminAtual(req),
      });
    } catch (erro) {
      console.error('Erro em GET /api/admin/dashboard:', erro);
      return res.status(500).json({ erro: 'Não foi possível carregar o resumo do painel.' });
    }
  });

  // GET /api/admin/loja
  adminRouter.get('/loja', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const loja = await buscarLojaPorId(lojaId);
      if (!loja) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }
      return res.json({ loja, usuario: getUsuarioAdminAtual(req) });
    } catch (erro) {
      console.error('Erro em GET /api/admin/loja:', erro);
      return res.status(500).json({ erro: 'Erro ao buscar configurações da loja.' });
    }
  });

  // PATCH /api/admin/loja — salva marca, cores, banner, categorias e diferenciais da loja autenticada
  adminRouter.patch('/loja', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const body = req.body || {};

      if (body.nome !== undefined && String(body.nome).trim().length < 2) {
        return res.status(400).json({ erro: 'O nome da loja deve ter pelo menos 2 caracteres.' });
      }

      const hexRegex = /^#[0-9A-Fa-f]{6}$/;
      const cores = {
        cor_primaria: body.cor_primaria,
        cor_secundaria: body.cor_secundaria,
        cor_fundo: body.cor_fundo,
        cor_texto: body.cor_texto,
      };
      for (const [chave, valor] of Object.entries(cores)) {
        if (valor !== undefined && !hexRegex.test(String(valor))) {
          return res
            .status(400)
            .json({ erro: `Cor inválida em ${chave}. Utilize o formato hexadecimal (#RRGGBB).` });
        }
      }

      const lojaAtualizada = await atualizarLoja(lojaId, {
        nome: body.nome,
        slug: body.slug,
        nicho: body.nicho,
        subtitulo_marca: body.subtitulo_marca,
        rotulo_especificacao: body.rotulo_especificacao,
        whatsapp: body.whatsapp,
        logo_url: body.logo_url,
        cor_primaria: body.cor_primaria,
        cor_secundaria: body.cor_secundaria,
        cor_fundo: body.cor_fundo,
        cor_texto: body.cor_texto,
        categorias: body.categorias,
        hero_badge: body.hero_badge,
        hero_titulo: body.hero_titulo,
        hero_destaque: body.hero_destaque,
        hero_subtitulo: body.hero_subtitulo,
        hero_cta: body.hero_cta,
        hero_cta_secundario: body.hero_cta_secundario,
        hero_imagem: body.hero_imagem,
        secao_colecao_badge: body.secao_colecao_badge,
        secao_colecao_titulo: body.secao_colecao_titulo,
        diferenciais_badge: body.diferenciais_badge,
        diferenciais_titulo: body.diferenciais_titulo,
        diferenciais_subtitulo: body.diferenciais_subtitulo,
        diferenciais: body.diferenciais,
        rodape_linha: body.rodape_linha,
      });

      if (!lojaAtualizada) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }

      return res.json({ loja: lojaAtualizada });
    } catch (erro: unknown) {
      const err = erro as { code?: string; message?: string };
      if (err?.code === 'SLUG_EM_USO') {
        return res.status(409).json({ erro: err.message });
      }
      if (err?.code === 'SLUG_INVALIDO') {
        return res.status(400).json({ erro: err.message });
      }
      console.error('Erro em PATCH /api/admin/loja:', erro);
      return res.status(500).json({ erro: 'Erro ao atualizar a aparência da loja.' });
    }
  });

  adminRouter.delete('/loja', async (req: AdminRequest, res: Response) => {
    if (req.adminSession?.papel !== 'dono') {
      return res.status(403).json({ erro: 'Somente o proprietário pode excluir a loja.' });
    }

    try {
      const lojaId = getLojaIdAtual(req);
      const loja = await buscarLojaPorId(lojaId);
      if (!loja) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }
      if (String(req.body?.confirmacao || '').trim() !== loja.slug) {
        return res.status(400).json({ erro: 'Digite o endereço da loja corretamente para confirmar.' });
      }

      const removida = await excluirLoja(lojaId);
      if (!removida) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }
      return res.json({ sucesso: true });
    } catch (erro) {
      console.error('Erro em DELETE /api/admin/loja:', erro);
      return res.status(500).json({ erro: 'Não foi possível excluir a loja.' });
    }
  });

  // GET /api/admin/produtos
  adminRouter.get('/produtos', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const filtro = String(req.query.filtro || 'todos');
      const busca = String(req.query.busca || '');
      const categoria = String(req.query.categoria || '');

      const produtos = await listarProdutos(lojaId, { filtro, busca, categoria });
      return res.json({ produtos });
    } catch (erro) {
      console.error('Erro em GET /api/admin/produtos:', erro);
      return res.status(500).json({ erro: 'Erro ao listar produtos.' });
    }
  });

  // POST /api/admin/produtos
  adminRouter.post('/produtos', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const { nome, categoria, material, tamanhos, preco, estoque, ativo, imagem } =
        req.body || {};

      if (!nome || String(nome).trim().length < 2) {
        return res.status(400).json({ erro: 'Informe o nome do produto (mínimo 2 caracteres).' });
      }
      const precoNum = Number(preco);
      if (Number.isNaN(precoNum) || precoNum <= 0) {
        return res.status(400).json({ erro: 'Informe um preço válido maior que zero.' });
      }
      const estoqueNum = Number(estoque ?? 0);
      if (Number.isNaN(estoqueNum) || estoqueNum < 0) {
        return res.status(400).json({ erro: 'O estoque deve ser zero ou positivo.' });
      }
      const tamanhosNormalizados = normalizarTamanhosProduto(categoria, tamanhos);
      if (tamanhosNormalizados === null) {
        return res.status(400).json({
          erro: 'Informe numerações válidas entre 10 e 60 para produtos da categoria Tênis.',
        });
      }

      const produto = await criarProduto(lojaId, {
        nome,
        categoria: categoria || 'Destaques',
        material: material || '',
        tamanhos: tamanhosNormalizados,
        preco: precoNum,
        estoque: estoqueNum,
        ativo: ativo !== undefined ? Boolean(ativo) : true,
        imagem: imagem || '',
      });

      return res.status(201).json({ produto });
    } catch (erro) {
      console.error('Erro em POST /api/admin/produtos:', erro);
      return res.status(500).json({ erro: 'Erro ao cadastrar produto.' });
    }
  });

  // GET /api/admin/produtos/:id
  adminRouter.get('/produtos/:id', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID de produto inválido.' });
      }
      const produto = await buscarProdutoPorId(lojaId, id);
      if (!produto) {
        return res.status(404).json({ erro: 'Produto não encontrado nesta loja.' });
      }
      return res.json({ produto });
    } catch (erro) {
      console.error('Erro em GET /api/admin/produtos/:id:', erro);
      return res.status(500).json({ erro: 'Erro ao buscar produto.' });
    }
  });

  // PUT /api/admin/produtos/:id
  adminRouter.put('/produtos/:id', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID de produto inválido.' });
      }
      const { nome, categoria, material, tamanhos, preco, estoque, ativo, imagem } =
        req.body || {};

      if (nome !== undefined && String(nome).trim().length < 2) {
        return res.status(400).json({ erro: 'Informe um nome válido para o produto.' });
      }
      if (preco !== undefined && (Number.isNaN(Number(preco)) || Number(preco) <= 0)) {
        return res.status(400).json({ erro: 'Informe um preço válido maior que zero.' });
      }
      if (estoque !== undefined && (Number.isNaN(Number(estoque)) || Number(estoque) < 0)) {
        return res.status(400).json({ erro: 'O estoque não pode ser negativo.' });
      }
      const tamanhosNormalizados =
        tamanhos === undefined ? undefined : normalizarTamanhosProduto(categoria, tamanhos);
      if (tamanhosNormalizados === null) {
        return res.status(400).json({
          erro: 'Informe numerações válidas entre 10 e 60 para produtos da categoria Tênis.',
        });
      }
      if (categoria !== undefined && ehCategoriaTenis(categoria) && tamanhos === undefined) {
        return res.status(400).json({
          erro: 'Informe as numerações disponíveis ao alterar a categoria para Tênis.',
        });
      }

      const produto = await atualizarProduto(lojaId, id, {
        nome,
        categoria,
        material,
        tamanhos: tamanhosNormalizados,
        preco,
        estoque,
        ativo,
        imagem,
      });

      if (!produto) {
        return res.status(404).json({ erro: 'Produto não encontrado nesta loja.' });
      }

      return res.json({ produto });
    } catch (erro) {
      console.error('Erro em PUT /api/admin/produtos/:id:', erro);
      return res.status(500).json({ erro: 'Erro ao atualizar produto.' });
    }
  });

  // DELETE /api/admin/produtos/:id
  adminRouter.delete('/produtos/:id', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID de produto inválido.' });
      }
      const removido = await excluirProduto(lojaId, id);
      if (!removido) {
        return res.status(404).json({ erro: 'Produto não encontrado nesta loja.' });
      }
      return res.json({ sucesso: true });
    } catch (erro) {
      console.error('Erro em DELETE /api/admin/produtos/:id:', erro);
      return res.status(500).json({ erro: 'Erro ao excluir produto.' });
    }
  });

  // GET /api/admin/vendas
  adminRouter.get('/vendas', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const status = String(req.query.status || 'todos');
      const busca = String(req.query.busca || '');
      const dias = Number(req.query.dias || 0);

      const vendas = await listarVendas(lojaId, { status, busca, dias });
      return res.json({ vendas });
    } catch (erro) {
      console.error('Erro em GET /api/admin/vendas:', erro);
      return res.status(500).json({ erro: 'Erro ao listar vendas.' });
    }
  });

  // POST /api/admin/vendas
  adminRouter.post('/vendas', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const { cliente, whatsapp, status, itens, total } = req.body || {};

      if (!cliente || String(cliente).trim().length < 2) {
        return res.status(400).json({ erro: 'Informe o nome do cliente.' });
      }
      if (!Array.isArray(itens) || itens.length === 0) {
        return res.status(400).json({ erro: 'Adicione pelo menos um item ao pedido.' });
      }

      const venda = await criarVenda(lojaId, {
        cliente,
        whatsapp: whatsapp || '',
        status: status || 'pendente',
        itens,
        total,
      });

      return res.status(201).json({ venda });
    } catch (erro) {
      console.error('Erro em POST /api/admin/vendas:', erro);
      return res.status(500).json({ erro: 'Erro ao registrar pedido.' });
    }
  });

  // PATCH /api/admin/vendas/:id
  adminRouter.patch('/vendas/:id', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const id = Number(req.params.id);
      const { status } = req.body || {};

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID do pedido inválido.' });
      }
      if (!['pendente', 'pago', 'enviado', 'cancelado'].includes(status)) {
        return res.status(400).json({ erro: 'Status inválido para o pedido.' });
      }

      const venda = await atualizarStatusVenda(lojaId, id, status);
      if (!venda) {
        return res.status(404).json({ erro: 'Pedido não encontrado nesta loja.' });
      }

      return res.json({ venda });
    } catch (erro) {
      console.error('Erro em PATCH /api/admin/vendas/:id:', erro);
      return res.status(500).json({ erro: 'Erro ao atualizar status do pedido.' });
    }
  });

  // DELETE /api/admin/vendas/:id
  adminRouter.delete('/vendas/:id', async (req: AdminRequest, res: Response) => {
    try {
      const lojaId = getLojaIdAtual(req);
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'ID do pedido inválido.' });
      }
      const removido = await excluirVenda(lojaId, id);
      if (!removido) {
        return res.status(404).json({ erro: 'Pedido não encontrado nesta loja.' });
      }
      return res.json({ sucesso: true });
    } catch (erro) {
      console.error('Erro em DELETE /api/admin/vendas/:id:', erro);
      return res.status(500).json({ erro: 'Erro ao excluir pedido.' });
    }
  });

  app.use('/api/admin', adminRouter);

  // ==========================================================================
  // ROTAS PÚBLICAS DA VITRINE (/[slug]) — SOMENTE LEITURA + PRÉ-PEDIDO WHATSAPP
  // ==========================================================================

  app.get('/api/public/:slug', async (req, res) => {
    try {
      const dados = await buscarLojaPublicaPorSlug(req.params.slug);
      if (!dados) {
        return res.status(404).json({ erro: 'Vitrine não encontrada.' });
      }
      return res.json(dados);
    } catch (erro) {
      console.error('Erro em GET /api/public/:slug:', erro);
      return res.status(500).json({ erro: 'Erro ao carregar vitrine da loja.' });
    }
  });

  app.post('/api/public/:slug/vendas', async (req, res) => {
    try {
      const dadosLoja = await buscarLojaPublicaPorSlug(req.params.slug);
      if (!dadosLoja || !dadosLoja.loja) {
        return res.status(404).json({ erro: 'Loja não encontrada.' });
      }
      const { cliente, whatsapp, itens } = req.body || {};
      if (!Array.isArray(itens) || itens.length === 0) {
        return res.status(400).json({ erro: 'Sua sacola está vazia.' });
      }

      const itensComTamanho = [];
      for (const item of itens) {
        const produto = dadosLoja.produtos.find(
          (p: { id: number; categoria: string; tamanhos?: number[]; nome: string }) =>
            p.id === Number(item?.produto_id)
        );
        if (!produto) {
          return res.status(400).json({ erro: 'Um ou mais produtos não estão disponíveis.' });
        }

        if (ehCategoriaTenis(produto.categoria)) {
          const tamanho = Number(item.tamanho);
          if (
            !Number.isInteger(tamanho) ||
            !Array.isArray(produto.tamanhos) ||
            !produto.tamanhos.includes(tamanho)
          ) {
            return res.status(400).json({
              erro: `Selecione uma numeração disponível para ${produto.nome}.`,
            });
          }
          itensComTamanho.push({ ...item, tamanho });
        } else {
          itensComTamanho.push(item);
        }
      }

      const venda = await criarVenda(dadosLoja.loja.id, {
        cliente: cliente && String(cliente).trim().length >= 2 ? cliente : 'Cliente WhatsApp',
        whatsapp: whatsapp || '',
        status: 'pendente',
        itens: itensComTamanho,
      });

      return res.status(201).json({ venda });
    } catch (erro) {
      console.error('Erro em POST /api/public/:slug/vendas:', erro);
      return res.status(500).json({ erro: 'Erro ao registrar pré-pedido na vitrine.' });
    }
  });

  return app;
}

async function iniciarServidor() {
  const app = criarAppApi();

  // ==========================================================================
  // FRONTEND VITE (DEV) OU ESTÁTICO (PRODUÇÃO)
  // ==========================================================================

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor VitrinApp ativo em http://localhost:${PORT}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  iniciarServidor();
}
