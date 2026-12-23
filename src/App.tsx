import { useCallback, useEffect, useState } from 'react';
import { api, definirTokenAdmin } from './lib/api';
import type {
  Loja,
  Produto,
  ResumoDashboard,
  StatusVenda,
  ToastMensagem,
  UsuarioAdmin,
  Venda,
} from './types/loja';
import { AdminLayout } from './components/AdminLayout';
import {
  ConfirmarExclusaoModal,
  ProdutoDetalhesModal,
  ProdutoFormModal,
} from './components/ProdutoModal';
import { AdminVisaoGeral } from './pages/AdminVisaoGeral';
import { AdminProdutos } from './pages/AdminProdutos';
import { AdminVendas } from './pages/AdminVendas';
import { AdminAparencia } from './pages/AdminAparencia';
import { AdminLogin } from './pages/AdminLogin';
import { VitrinePublica } from './pages/VitrinePublica';

function normalizarCaminho(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const limpo = pathname.replace(/\/+$/, '');
  return limpo || '/';
}

export default function App() {
  const [rotaAtual, setRotaAtual] = useState<string>(() =>
    normalizarCaminho(window.location.pathname)
  );
  const [periodo, setPeriodo] = useState<number>(30);
  const [buscaGlobal, setBuscaGlobal] = useState<string>('');

  // Autenticação multi-lojista (token em memória, sem localStorage)
  const [verificandoAuth, setVerificandoAuth] = useState(false);
  const [adminAutenticado, setAdminAutenticado] = useState(false);

  // Estado sincronizado com a API administrativa do tenant logado
  const [resumo, setResumo] = useState<ResumoDashboard | null>(null);
  const [loja, setLoja] = useState<Loja | null>(null);
  const [usuario, setUsuario] = useState<UsuarioAdmin | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [carregando, setCarregando] = useState<boolean>(false);

  // Modais globais de Produto
  const [modalProdutoAberto, setModalProdutoAberto] = useState(false);
  const [produtoEmEdicao, setProdutoEmEdicao] = useState<Produto | null>(null);
  const [produtoDetalhes, setProdutoDetalhes] = useState<Produto | null>(null);
  const [produtoParaExcluir, setProdutoParaExcluir] = useState<Produto | null>(null);
  const [salvandoProduto, setSalvandoProduto] = useState(false);
  const [excluindoProduto, setExcluindoProduto] = useState(false);

  const [toasts, setToasts] = useState<ToastMensagem[]>([]);

  const mostrarToast = useCallback((texto: string, tipo: ToastMensagem['tipo'] = 'sucesso') => {
    const id = Date.now() + Math.random();
    setToasts((atual) => [...atual, { id, tipo, texto }]);
    setTimeout(() => {
      setToasts((atual) => atual.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const navegar = useCallback((caminho: string) => {
    const destino = normalizarCaminho(caminho);
    if (window.location.pathname !== destino) {
      window.history.pushState({}, '', destino);
    }
    setRotaAtual(destino);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    function handlePopState() {
      setRotaAtual(normalizarCaminho(window.location.pathname));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const ehRotaInicioSaaS = rotaAtual === '/';
  const ehRotaAdmin = rotaAtual === '/admin' || rotaAtual.startsWith('/admin/');

  useEffect(() => {
    if (!ehRotaAdmin) {
      setVerificandoAuth(false);
      return;
    }
    let cancelado = false;
    async function checarStatus() {
      setVerificandoAuth(true);
      try {
        const status = await api.obterStatusAuth();
        if (!cancelado) {
          setAdminAutenticado(status.autenticado);
          if (status.usuario) setUsuario(status.usuario);
        }
      } catch {
        if (!cancelado) {
          setAdminAutenticado(false);
        }
      } finally {
        if (!cancelado) setVerificandoAuth(false);
      }
    }
    checarStatus();
    return () => {
      cancelado = true;
    };
  }, [ehRotaAdmin]);

  const encerrarSessao = useCallback(
    (destino = '/admin/login') => {
      definirTokenAdmin(null);
      setAdminAutenticado(false);
      setResumo(null);
      setLoja(null);
      setUsuario(null);
      setProdutos([]);
      setVendas([]);
      navegar(destino);
    },
    [navegar]
  );

  const carregarDadosAdmin = useCallback(
    async (diasSelecionados = periodo) => {
      if (!adminAutenticado) return;
      setCarregando(true);
      try {
        const [dadosResumo, dadosProdutos, dadosVendas] = await Promise.all([
          api.obterDashboard(diasSelecionados),
          api.listarProdutos(),
          api.listarVendas(),
        ]);
        setResumo(dadosResumo);
        setLoja(dadosResumo.loja);
        setUsuario(dadosResumo.usuario);
        setProdutos(dadosProdutos.produtos);
        setVendas(dadosVendas.vendas);
      } catch (err) {
        const erroComStatus = err as Error & { status?: number };
        if (erroComStatus.status === 401) {
          encerrarSessao('/admin/login');
          return;
        }
        mostrarToast(
          err instanceof Error ? err.message : 'Erro ao carregar dados do painel.',
          'erro'
        );
      } finally {
        setCarregando(false);
      }
    },
    [adminAutenticado, periodo, encerrarSessao, mostrarToast]
  );

  useEffect(() => {
    if (ehRotaAdmin && adminAutenticado) {
      carregarDadosAdmin(periodo);
    }
  }, [ehRotaAdmin, adminAutenticado, periodo, carregarDadosAdmin]);


  async function handleFazerLogin(dados: { email: string; senha: string }) {
    const res = await api.fazerLoginAdmin(dados);
    definirTokenAdmin(res.token);
    setUsuario(res.usuario);
    setAdminAutenticado(true);
    navegar('/admin');
    mostrarToast('Acesso administrativo autorizado.');
  }

  async function handleCriarNovaLoja(dados: {
    nomeLoja: string;
    slug: string;
    nicho: string;
    whatsapp: string;
    nomeAdmin: string;
    email: string;
    senha: string;
  }) {
    const res = await api.registrarNovaLoja(dados);
    definirTokenAdmin(res.token);
    setLoja(res.loja);
    setUsuario(res.usuario);
    setAdminAutenticado(true);
    navegar('/admin/aparencia');
    mostrarToast(`Loja "${res.loja.nome}" criada em /${res.loja.slug}!`);
  }

  // CRUD de Produtos
  async function handleSalvarProduto(dados: {
    nome: string;
    categoria: string;
    material: string;
    tamanhos: number[];
    preco: number;
    estoque: number;
    ativo: boolean;
    imagem: string;
  }) {
    setSalvandoProduto(true);
    try {
      if (produtoEmEdicao) {
        await api.atualizarProduto(produtoEmEdicao.id, dados);
        mostrarToast('Produto atualizado com sucesso.');
      } else {
        await api.criarProduto(dados);
        mostrarToast('Novo produto cadastrado no catálogo.');
      }
      setModalProdutoAberto(false);
      setProdutoEmEdicao(null);
      await carregarDadosAdmin(periodo);
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'Erro ao salvar produto.', 'erro');
      throw err;
    } finally {
      setSalvandoProduto(false);
    }
  }

  async function handleConfirmarExclusaoProduto() {
    if (!produtoParaExcluir) return;
    setExcluindoProduto(true);
    try {
      await api.excluirProduto(produtoParaExcluir.id);
      setProdutoParaExcluir(null);
      mostrarToast('Produto removido do catálogo.');
      await carregarDadosAdmin(periodo);
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'Erro ao excluir produto.', 'erro');
    } finally {
      setExcluindoProduto(false);
    }
  }

  // Gestão de Vendas e Baixa Automática
  async function handleAtualizarStatusVenda(id: number, status: StatusVenda) {
    try {
      await api.atualizarStatusVenda(id, status);
      const mensagem =
        status === 'pago'
          ? `Pedido #${id} marcado como pago — baixa de estoque aplicada.`
          : status === 'cancelado'
            ? `Pedido #${id} cancelado — estoque ajustado automaticamente.`
            : `Status do pedido #${id} atualizado para "${status}".`;
      mostrarToast(mensagem);
      await carregarDadosAdmin(periodo);
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'Erro ao atualizar status.', 'erro');
    }
  }

  async function handleCriarVenda(dados: {
    cliente: string;
    whatsapp: string;
    status: StatusVenda;
    itens: { produto_id: number; quantidade: number }[];
  }) {
    const { venda } = await api.criarVenda(dados);
    mostrarToast(`Pedido #${venda.id} registrado com sucesso.`);
    await carregarDadosAdmin(periodo);
  }

  async function handleExcluirVenda(id: number) {
    try {
      await api.excluirVenda(id);
      mostrarToast(`Pedido #${id} excluído.`);
      await carregarDadosAdmin(periodo);
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'Erro ao excluir pedido.', 'erro');
    }
  }

  async function handleSalvarLoja(dados: Partial<Loja>) {
    try {
      const { loja: lojaAtualizada } = await api.atualizarLoja(dados);
      setLoja(lojaAtualizada);
      mostrarToast('Identidade, textos e tema da vitrine atualizados.');
      await carregarDadosAdmin(periodo);
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'Erro ao atualizar loja.', 'erro');
    }
  }

  async function handleExcluirLoja(confirmacao: string) {
    try {
      await api.excluirLoja(confirmacao);
      mostrarToast('Loja excluída com sucesso.');
      encerrarSessao('/admin/cadastro');
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'Erro ao excluir loja.', 'erro');
      throw err;
    }
  }

  // 1. Entrada principal do SaaS (/): leva direto para criar uma nova loja
  if (ehRotaInicioSaaS) {
    return (
      <AdminLogin
        modoInicial="cadastro"
        onFazerLogin={handleFazerLogin}
        onCriarNovaLoja={handleCriarNovaLoja}
        onVoltarVitrine={loja?.slug ? () => navegar(`/${loja.slug}`) : undefined}
      />
    );
  }

  // 2. Vitrine Pública (/[slug])
  if (!ehRotaAdmin) {
    const slug = rotaAtual.replace(/^\//, '').split('/')[0];
    return (
      <VitrinePublica
        slug={slug}
        adminAutenticado={adminAutenticado}
        navegar={navegar}
        onPedidoConcluido={() => {
          if (adminAutenticado) {
            carregarDadosAdmin(periodo);
          }
        }}
      />
    );
  }

  // 3. Verificação de privilégio para qualquer rota /admin*
  if (verificandoAuth) {
    return (
      <div className="min-h-screen bg-onyx text-ink-primary flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.28em] text-ink-secondary">
          Verificando credenciais...
        </p>
      </div>
    );
  }

  if (!adminAutenticado || rotaAtual === '/admin/login' || rotaAtual === '/admin/cadastro') {
    return (
      <AdminLogin
        modoInicial={rotaAtual === '/admin/cadastro' ? 'cadastro' : 'entrar'}
        onFazerLogin={handleFazerLogin}
        onCriarNovaLoja={handleCriarNovaLoja}
        onVoltarVitrine={loja?.slug ? () => navegar(`/${loja.slug}`) : undefined}
      />
    );
  }

  // 4. Painel Administrativo Autenticado (isolado no loja_id do lojista)
  return (
    <AdminLayout
      rotaAtual={rotaAtual}
      navegar={navegar}
      loja={loja}
      usuario={usuario}
      alertas={resumo?.alertas || null}
      buscaGlobal={buscaGlobal}
      onBuscaGlobalChange={setBuscaGlobal}
      periodo={periodo}
      onPeriodoChange={setPeriodo}
      onAbrirNovoProduto={() => {
        setProdutoEmEdicao(null);
        setModalProdutoAberto(true);
      }}
      onCriarOutraLoja={() => encerrarSessao('/')}
      onSair={() => encerrarSessao('/admin/login')}
      toasts={toasts}
    >
      {rotaAtual === '/admin' && (
        <AdminVisaoGeral
          resumo={resumo}
          produtos={produtos}
          carregando={carregando}
          buscaGlobal={buscaGlobal}
          navegar={navegar}
          onVisualizarProduto={setProdutoDetalhes}
          onEditarProduto={(prod) => {
            setProdutoEmEdicao(prod);
            setModalProdutoAberto(true);
          }}
          onSolicitarExclusaoProduto={setProdutoParaExcluir}
          onAbrirNovoProduto={() => {
            setProdutoEmEdicao(null);
            setModalProdutoAberto(true);
          }}
        />
      )}

      {rotaAtual === '/admin/produtos' && (
        <AdminProdutos
          loja={loja}
          produtos={produtos}
          carregando={carregando}
          buscaGlobal={buscaGlobal}
          onAbrirNovoProduto={() => {
            setProdutoEmEdicao(null);
            setModalProdutoAberto(true);
          }}
          onVisualizarProduto={setProdutoDetalhes}
          onEditarProduto={(prod) => {
            setProdutoEmEdicao(prod);
            setModalProdutoAberto(true);
          }}
          onSolicitarExclusaoProduto={setProdutoParaExcluir}
        />
      )}

      {rotaAtual === '/admin/vendas' && (
        <AdminVendas
          vendas={vendas}
          produtos={produtos}
          carregando={carregando}
          buscaGlobal={buscaGlobal}
          onAtualizarStatus={handleAtualizarStatusVenda}
          onCriarVenda={handleCriarVenda}
          onExcluirVenda={handleExcluirVenda}
        />
      )}

      {rotaAtual === '/admin/aparencia' && (
        <AdminAparencia
          loja={loja}
          carregandoProdutos={carregando}
          temProdutoAtivo={produtos.some((produto) => produto.ativo)}
          podeExcluirLoja={usuario?.papel === 'dono'}
          navegar={navegar}
          onAbrirNovoProduto={() => {
            setProdutoEmEdicao(null);
            setModalProdutoAberto(true);
          }}
          onSalvarLoja={handleSalvarLoja}
          onExcluirLoja={handleExcluirLoja}
        />
      )}

      <ProdutoFormModal
        aberto={modalProdutoAberto}
        loja={loja}
        produtoEdicao={produtoEmEdicao}
        salvando={salvandoProduto}
        onFechar={() => {
          setModalProdutoAberto(false);
          setProdutoEmEdicao(null);
        }}
        onSalvar={handleSalvarProduto}
      />

      <ProdutoDetalhesModal
        produto={produtoDetalhes}
        rotuloEspecificacao={loja?.rotulo_especificacao}
        onFechar={() => setProdutoDetalhes(null)}
        onEditar={(prod) => {
          setProdutoEmEdicao(prod);
          setModalProdutoAberto(true);
        }}
      />

      {produtoParaExcluir && (
        <ConfirmarExclusaoModal
          titulo={`Excluir "${produtoParaExcluir.nome}"?`}
          descricao="Este produto será removido permanentemente do catálogo e deixará de aparecer na vitrine pública."
          excluindo={excluindoProduto}
          onCancelar={() => setProdutoParaExcluir(null)}
          onConfirmar={handleConfirmarExclusaoProduto}
        />
      )}
    </AdminLayout>
  );
}
