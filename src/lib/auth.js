import crypto from 'crypto';

/**
 * Camada de autenticação multi-lojista e resolução de tenant (SaaS Multi-Tenant).
 *
 * Privilégios & Segurança:
 * - Clientes da vitrine pública não possuem sessão administrativa e recebem 401
 *   ao tentar acessar qualquer rota /api/admin/*.
 * - Cada lojista autentica-se com e-mail e senha verificados exclusivamente no servidor
 *   (hash scrypt + salt aleatório de 16 bytes + comparação em tempo constante).
 * - Para a Loja #1 (GabyPratas):
 *   1) Se `process.env.ADMIN_PASSWORD` estiver definida, ela prevalece como senha mestra.
 *   2) Em ambiente de preview sem variável configurada e sem conta criada para a Loja #1,
 *      permite configuração única de primeiro acesso (claim) que trava automaticamente.
 * - Novos lojistas podem criar sua própria loja via `/api/auth/register` e recebem
 *   automaticamente um token HMAC-SHA256 vinculado exclusivamente ao seu `loja_id`.
 */

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DURACAO_SESSAO_MS = 12 * 60 * 60 * 1000; // 12 horas

export const EMAIL_ADMIN_PADRAO_LOJA_1 = 'admin@gabypratas.com.br';

function derivarScrypt(senha, salt) {
  return crypto.scryptSync(String(senha), salt, 64).toString('hex');
}

export function compararSeguro(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function gerarHashSenha(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = derivarScrypt(String(senha), salt);
  return `${salt}:${hash}`;
}

export function verificarHashSenha(senhaInformada, senhaHashArmazenado) {
  if (!senhaHashArmazenado || typeof senhaHashArmazenado !== 'string') return false;
  const partes = senhaHashArmazenado.split(':');
  if (partes.length !== 2) return false;
  const [salt, hashEsperado] = partes;
  if (!salt || !hashEsperado) return false;
  const hashTentativa = derivarScrypt(String(senhaInformada || ''), salt);
  return compararSeguro(hashTentativa, hashEsperado);
}

export function senhaEnvAdminAtiva() {
  return (process.env.ADMIN_PASSWORD || '').trim().length > 0;
}

export function verificarSenhaEnvAdmin(senhaInformada) {
  const senhaEnv = (process.env.ADMIN_PASSWORD || '').trim();
  if (!senhaEnv) return false;
  return compararSeguro(String(senhaInformada || ''), senhaEnv);
}

export function calcularIniciais(nome) {
  const partes = String(nome || 'AD')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (partes.length === 0) return 'AD';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function formatarUsuarioResposta(usuario) {
  if (!usuario) return null;
  const lojaId = Number(usuario.loja_id || 1);
  const papelLabel =
    usuario.papel === 'operador'
      ? 'Operador'
      : usuario.papel === 'admin'
        ? 'Administrador'
        : 'Proprietário';
  return {
    id: usuario.id,
    loja_id: lojaId,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel || 'dono',
    cargo: `${papelLabel} · Loja ${String(lojaId).padStart(2, '0')}`,
    iniciais: calcularIniciais(usuario.nome),
  };
}

export function emitirTokenSessaoAdmin(usuario) {
  const lojaId = Number(usuario?.loja_id || 1);
  const payloadObj = {
    sub: String(usuario?.id || 'admin'),
    usuario_id: usuario?.id ? Number(usuario.id) : 0,
    loja_id: lojaId,
    nome: String(usuario?.nome || 'GabyPratas'),
    email: String(usuario?.email || EMAIL_ADMIN_PADRAO_LOJA_1),
    papel: String(usuario?.papel || 'dono'),
    exp: Date.now() + DURACAO_SESSAO_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const assinatura = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${assinatura}`;
}

export function verificarTokenSessaoAdmin(token) {
  if (!token || typeof token !== 'string') return null;
  const partes = token.split('.');
  if (partes.length !== 2) return null;
  const [payloadB64, assinatura] = partes;
  const esperada = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  if (!compararSeguro(assinatura, esperada)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    if (!payload.loja_id) return null;
    return payload;
  } catch {
    return null;
  }
}

export function extrairTokenBearer(req) {
  const authHeader = req?.headers?.authorization || '';
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

/**
 * Ponto centralizado multi-tenant:
 * Lê o `loja_id` exclusivamente do token assinado na sessão da requisição.
 */
export function getLojaIdAtual(req) {
  if (req?.adminSession?.loja_id) {
    return Number(req.adminSession.loja_id);
  }
  return 1;
}

export function getUsuarioAdminAtual(req) {
  if (req?.adminSession) {
    return formatarUsuarioResposta({
      id: req.adminSession.usuario_id,
      loja_id: req.adminSession.loja_id,
      nome: req.adminSession.nome,
      email: req.adminSession.email,
      papel: req.adminSession.papel,
    });
  }
  return formatarUsuarioResposta({
    id: 0,
    loja_id: 1,
    nome: 'GabyPratas',
    email: EMAIL_ADMIN_PADRAO_LOJA_1,
    papel: 'dono',
  });
}
