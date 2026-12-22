import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, ShieldCheck, Store } from 'lucide-react';
import { PRESETS_NICHO } from '../types/loja';

interface AdminLoginProps {
  modoInicial?: 'entrar' | 'cadastro';
  precisaConfigurarSenha: boolean;
  emailPadraoLoja1: string;
  onConfigurarSenhaInicial: (dados: {
    nome: string;
    email: string;
    senha: string;
  }) => Promise<void>;
  onFazerLogin: (dados: { email: string; senha: string }) => Promise<void>;
  onCriarNovaLoja: (dados: {
    nomeLoja: string;
    slug: string;
    nicho: string;
    whatsapp: string;
    nomeAdmin: string;
    email: string;
    senha: string;
  }) => Promise<void>;
  onVoltarVitrine: () => void;
}

function gerarSlugSeguro(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function AdminLogin({
  modoInicial = 'entrar',
  precisaConfigurarSenha,
  emailPadraoLoja1,
  onConfigurarSenhaInicial,
  onFazerLogin,
  onCriarNovaLoja,
  onVoltarVitrine,
}: AdminLoginProps) {
  const [modo, setModo] = useState<'entrar' | 'cadastro'>(modoInicial);

  // Estado: Login / Setup Loja 1
  const [nomeSetup, setNomeSetup] = useState('GabyPratas');
  const [emailLogin, setEmailLogin] = useState(emailPadraoLoja1 || 'admin@gabypratas.com.br');
  const [senhaLogin, setSenhaLogin] = useState('');
  const [confirmacaoSetup, setConfirmacaoSetup] = useState('');

  // Estado: Cadastro SaaS (Nova Loja)
  const [nomeLoja, setNomeLoja] = useState('');
  const [slugLoja, setSlugLoja] = useState('');
  const [slugEditadoManualmente, setSlugEditadoManualmente] = useState(false);
  const [nicho, setNicho] = useState('moda');
  const [whatsappLoja, setWhatsappLoja] = useState('');
  const [nomeAdmin, setNomeAdmin] = useState('');
  const [emailCadastro, setEmailCadastro] = useState('');
  const [senhaCadastro, setSenhaCadastro] = useState('');

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setModo(modoInicial);
    setErro('');
  }, [modoInicial]);

  useEffect(() => {
    if (!slugEditadoManualmente) {
      setSlugLoja(gerarSlugSeguro(nomeLoja));
    }
  }, [nomeLoja, slugEditadoManualmente]);

  async function handleSubmitEntrar(e: FormEvent) {
    e.preventDefault();
    setErro('');

    if (precisaConfigurarSenha) {
      if (senhaLogin.trim().length < 6) {
        setErro('Escolha uma senha com pelo menos 6 caracteres.');
        return;
      }
      if (senhaLogin !== confirmacaoSetup) {
        setErro('A confirmação da senha não confere.');
        return;
      }
    }

    setCarregando(true);
    try {
      if (precisaConfigurarSenha) {
        await onConfigurarSenhaInicial({
          nome: nomeSetup.trim() || 'GabyPratas',
          email: emailLogin.trim(),
          senha: senhaLogin,
        });
      } else {
        await onFazerLogin({
          email: emailLogin.trim(),
          senha: senhaLogin,
        });
      }
      setSenhaLogin('');
      setConfirmacaoSetup('');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível autenticar.');
    } finally {
      setCarregando(false);
    }
  }

  async function handleSubmitCadastro(e: FormEvent) {
    e.preventDefault();
    setErro('');

    if (nomeLoja.trim().length < 2) {
      setErro('Informe o nome da loja (mínimo 2 caracteres).');
      return;
    }
    if (gerarSlugSeguro(slugLoja).length < 2) {
      setErro('Defina um endereço (slug) válido para a vitrine.');
      return;
    }
    if (senhaCadastro.trim().length < 6) {
      setErro('Crie uma senha com pelo menos 6 caracteres.');
      return;
    }

    setCarregando(true);
    try {
      await onCriarNovaLoja({
        nomeLoja: nomeLoja.trim(),
        slug: gerarSlugSeguro(slugLoja),
        nicho,
        whatsapp: whatsappLoja.trim(),
        nomeAdmin: nomeAdmin.trim(),
        email: emailCadastro.trim(),
        senha: senhaCadastro,
      });
      setSenhaCadastro('');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível criar a loja.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen bg-onyx text-ink-primary flex flex-col items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg border border-hairline bg-graphite p-7 sm:p-10">
        {/* Cabeçalho */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center border border-hairline bg-onyx text-silver">
            {modo === 'cadastro' ? (
              <Store className="h-5 w-5 stroke-[1.5]" />
            ) : precisaConfigurarSenha ? (
              <ShieldCheck className="h-5 w-5 stroke-[1.5]" />
            ) : (
              <Lock className="h-5 w-5 stroke-[1.5]" />
            )}
          </div>

          <span className="mt-5 text-[10px] font-normal uppercase tracking-[0.28em] text-silver">
            Plataforma SaaS · Acesso Lojista
          </span>
          <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight text-ink-primary">
            {modo === 'cadastro'
              ? 'Criar Nova Loja'
              : precisaConfigurarSenha
                ? 'Ativar Conta Principal'
                : 'Painel Administrativo'}
          </h1>
          <p className="mt-2 max-w-sm text-xs font-light leading-relaxed text-ink-secondary">
            {modo === 'cadastro'
              ? 'Lance uma vitrine independente para qualquer segmento com catálogo, tema e pedidos via WhatsApp isolados.'
              : precisaConfigurarSenha
                ? 'Primeiro acesso detectado para a loja GabyPratas. Defina o e-mail e a senha do proprietário para proteger o painel.'
                : 'Entre com seu e-mail e senha de lojista. O sistema direciona automaticamente para a sua loja.'}
          </p>
        </div>

        {/* Seletor de Modo: Entrar vs Criar Nova Loja */}
        <div className="mt-7 grid grid-cols-2 border border-hairline bg-onyx p-1">
          <button
            type="button"
            onClick={() => {
              setModo('entrar');
              setErro('');
            }}
            className={`py-2.5 text-[11px] uppercase tracking-luxury transition-colors whitespace-nowrap ${
              modo === 'entrar'
                ? 'bg-silver-light font-semibold text-onyx'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {precisaConfigurarSenha ? 'Ativar Loja #1' : 'Entrar na Loja'}
          </button>
          <button
            type="button"
            onClick={() => {
              setModo('cadastro');
              setErro('');
            }}
            className={`py-2.5 text-[11px] uppercase tracking-luxury transition-colors whitespace-nowrap ${
              modo === 'cadastro'
                ? 'bg-silver-light font-semibold text-onyx'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Criar Nova Loja
          </button>
        </div>

        {erro && (
          <div className="mt-5 border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {erro}
          </div>
        )}

        {modo === 'entrar' ? (
          <form onSubmit={handleSubmitEntrar} className="mt-6 space-y-4">
            {precisaConfigurarSenha && (
              <div>
                <label
                  htmlFor="setup-nome"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                >
                  Nome do Responsável
                </label>
                <input
                  id="setup-nome"
                  type="text"
                  value={nomeSetup}
                  onChange={(e) => setNomeSetup(e.target.value)}
                  placeholder="Ex.: GabyPratas"
                  required
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
              >
                E-mail do Lojista
              </label>
              <input
                id="admin-email"
                type="email"
                value={emailLogin}
                onChange={(e) => setEmailLogin(e.target.value)}
                placeholder="admin@sualoja.com.br"
                required
                className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
              >
                {precisaConfigurarSenha ? 'Nova Senha Administrativa' : 'Senha'}
              </label>
              <input
                id="admin-password"
                type="password"
                value={senhaLogin}
                onChange={(e) => setSenhaLogin(e.target.value)}
                placeholder={precisaConfigurarSenha ? 'Mínimo de 6 caracteres' : 'Digite sua senha'}
                autoFocus={!precisaConfigurarSenha}
                required
                className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
              />
            </div>

            {precisaConfigurarSenha && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                >
                  Confirmar Senha
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  value={confirmacaoSetup}
                  onChange={(e) => setConfirmacaoSetup(e.target.value)}
                  placeholder="Repita a senha escolhida"
                  required
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="mt-2 w-full bg-silver-light py-3.5 text-xs font-semibold uppercase tracking-luxury text-onyx transition-all duration-300 ease-luxury hover:bg-ink-primary disabled:opacity-50"
            >
              {carregando
                ? 'Verificando...'
                : precisaConfigurarSenha
                  ? 'Ativar Conta e Entrar'
                  : 'Entrar no Painel'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmitCadastro} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cad-nome-loja"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                >
                  Nome da Loja
                </label>
                <input
                  id="cad-nome-loja"
                  type="text"
                  value={nomeLoja}
                  onChange={(e) => setNomeLoja(e.target.value)}
                  placeholder="Ex.: Atelier Solis"
                  required
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cad-slug"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                >
                  Endereço da Vitrine
                </label>
                <div className="flex items-center border border-hairline bg-onyx px-3 focus-within:border-silver">
                  <span className="font-mono text-xs text-ink-secondary">/</span>
                  <input
                    id="cad-slug"
                    type="text"
                    value={slugLoja}
                    onChange={(e) => {
                      setSlugEditadoManualmente(true);
                      setSlugLoja(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                    }}
                    placeholder="atelier-solis"
                    required
                    className="w-full bg-transparent py-2.5 pl-1 font-mono text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cad-nicho"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                >
                  Segmento / Nicho
                </label>
                <select
                  id="cad-nicho"
                  value={nicho}
                  onChange={(e) => setNicho(e.target.value)}
                  className="w-full border border-hairline bg-onyx px-3 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                >
                  {PRESETS_NICHO.map((item) => (
                    <option key={item.id} value={item.id} className="bg-graphite">
                      {item.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cad-whatsapp"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                >
                  WhatsApp Comercial
                </label>
                <input
                  id="cad-whatsapp"
                  type="text"
                  value={whatsappLoja}
                  onChange={(e) => setWhatsappLoja(e.target.value)}
                  placeholder="5511999990000"
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 font-mono text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-hairline pt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="cad-admin-nome"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                >
                  Seu Nome
                </label>
                <input
                  id="cad-admin-nome"
                  type="text"
                  value={nomeAdmin}
                  onChange={(e) => setNomeAdmin(e.target.value)}
                  placeholder="Ex.: Mariana Souza"
                  required
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cad-email"
                    className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                  >
                    E-mail de Acesso
                  </label>
                  <input
                    id="cad-email"
                    type="email"
                    value={emailCadastro}
                    onChange={(e) => setEmailCadastro(e.target.value)}
                    placeholder="voce@sualoja.com"
                    required
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cad-senha"
                    className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary"
                  >
                    Senha
                  </label>
                  <input
                    id="cad-senha"
                    type="password"
                    value={senhaCadastro}
                    onChange={(e) => setSenhaCadastro(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    required
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="mt-2 w-full bg-silver-light py-3.5 text-xs font-semibold uppercase tracking-luxury text-onyx transition-all duration-300 ease-luxury hover:bg-ink-primary disabled:opacity-50"
            >
              {carregando ? 'Criando Loja...' : 'Criar Loja e Abrir Painel'}
            </button>
          </form>
        )}

        <div className="mt-8 border-t border-hairline pt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onVoltarVitrine}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-luxury text-ink-secondary transition-colors hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>Voltar à Vitrine</span>
          </button>

          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary/75">
            Multi-Tenant SaaS
          </span>
        </div>
      </div>
    </div>
  );
}
