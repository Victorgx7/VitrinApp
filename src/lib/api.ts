import type {
  Loja,
  Produto,
  ResumoDashboard,
  StatusVenda,
  UsuarioAdmin,
  Venda,
} from '../types/loja';

/**
 * Token de sessão administrativa mantido estritamente em memória JS
 * (nunca persistido em localStorage ou sessionStorage).
 */
let tokenAdminMemoria: string | null = null;

export function definirTokenAdmin(token: string | null) {
  tokenAdminMemoria = token;
}

export function obterTokenAdmin(): string | null {
  return tokenAdminMemoria;
}

async function requisitar<T>(
  url: string,
  opcoes?: RequestInit,
  enviarAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opcoes?.headers as Record<string, string>) || {}),
  };

  if (enviarAuth && tokenAdminMemoria) {
    headers.Authorization = `Bearer ${tokenAdminMemoria}`;
  }

  const resposta = await fetch(url, {
    ...opcoes,
    headers,
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(dados.erro || 'Não foi possível completar a solicitação.') as Error & {
      status?: number;
    };
    erro.status = resposta.status;
    throw erro;
  }
  return dados as T;
}

export const api = {
  // Autenticação & Onboarding Multi-Lojista
  obterStatusAuth() {
    return requisitar<{
      precisaConfigurarSenha: boolean;
      emailPadraoLoja1?: string;
      autenticado: boolean;
      usuario: UsuarioAdmin | null;
    }>('/api/auth/status', undefined, true);
  },

  configurarSenhaInicial(dados: { nome: string; email: string; senha: string }) {
    return requisitar<{ token: string; usuario: UsuarioAdmin }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  fazerLoginAdmin(dados: { email: string; senha: string }) {
    return requisitar<{ token: string; usuario: UsuarioAdmin }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  registrarNovaLoja(dados: {
    nomeLoja: string;
    slug: string;
    nicho: string;
    whatsapp: string;
    nomeAdmin: string;
    email: string;
    senha: string;
  }) {
    return requisitar<{ token: string; loja: Loja; usuario: UsuarioAdmin }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  // Rotas administrativas protegidas (isoladas por loja_id no token)
  obterDashboard(dias = 30) {
    return requisitar<ResumoDashboard>(`/api/admin/dashboard?dias=${dias}`, undefined, true);
  },

  obterLoja() {
    return requisitar<{ loja: Loja; usuario: UsuarioAdmin }>('/api/admin/loja', undefined, true);
  },

  atualizarLoja(dados: Partial<Loja>) {
    return requisitar<{ loja: Loja }>(
      '/api/admin/loja',
      {
        method: 'PATCH',
        body: JSON.stringify(dados),
      },
      true
    );
  },

  listarProdutos(params?: { filtro?: string; busca?: string; categoria?: string }) {
    const query = new URLSearchParams();
    if (params?.filtro) query.set('filtro', params.filtro);
    if (params?.busca) query.set('busca', params.busca);
    if (params?.categoria) query.set('categoria', params.categoria);
    const qs = query.toString();
    return requisitar<{ produtos: Produto[] }>(
      `/api/admin/produtos${qs ? `?${qs}` : ''}`,
      undefined,
      true
    );
  },

  criarProduto(dados: {
    nome: string;
    categoria: string;
    material?: string;
    preco: number;
    estoque: number;
    ativo: boolean;
    imagem: string;
  }) {
    return requisitar<{ produto: Produto }>(
      '/api/admin/produtos',
      {
        method: 'POST',
        body: JSON.stringify(dados),
      },
      true
    );
  },

  atualizarProduto(
    id: number,
    dados: {
      nome: string;
      categoria: string;
      material?: string;
      preco: number;
      estoque: number;
      ativo: boolean;
      imagem: string;
    }
  ) {
    return requisitar<{ produto: Produto }>(
      `/api/admin/produtos/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(dados),
      },
      true
    );
  },

  excluirProduto(id: number) {
    return requisitar<{ sucesso: boolean }>(
      `/api/admin/produtos/${id}`,
      {
        method: 'DELETE',
      },
      true
    );
  },

  listarVendas(params?: { status?: string; busca?: string; dias?: number }) {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.busca) query.set('busca', params.busca);
    if (params?.dias) query.set('dias', String(params.dias));
    const qs = query.toString();
    return requisitar<{ vendas: Venda[] }>(
      `/api/admin/vendas${qs ? `?${qs}` : ''}`,
      undefined,
      true
    );
  },

  criarVenda(dados: {
    cliente: string;
    whatsapp: string;
    status: StatusVenda;
    itens: { produto_id: number; quantidade: number }[];
  }) {
    return requisitar<{ venda: Venda }>(
      '/api/admin/vendas',
      {
        method: 'POST',
        body: JSON.stringify(dados),
      },
      true
    );
  },

  atualizarStatusVenda(id: number, status: StatusVenda) {
    return requisitar<{ venda: Venda }>(
      `/api/admin/vendas/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      true
    );
  },

  excluirVenda(id: number) {
    return requisitar<{ sucesso: boolean }>(
      `/api/admin/vendas/${id}`,
      {
        method: 'DELETE',
      },
      true
    );
  },

  // Rotas públicas da vitrine
  obterVitrinePublica(slug: string) {
    return requisitar<{ loja: Loja; produtos: Produto[] }>(
      `/api/public/${encodeURIComponent(slug)}`
    );
  },

  registrarPedidoPublico(
    slug: string,
    dados: {
      cliente?: string;
      whatsapp?: string;
      itens: { produto_id: number; quantidade: number }[];
    }
  ) {
    return requisitar<{ venda: Venda }>(`/api/public/${encodeURIComponent(slug)}/vendas`, {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },
};
