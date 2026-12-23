import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  IMAGENS_ESTUDIO_PRESETS,
  formatarDataCurta,
  formatarMoeda,
  ehCategoriaTenis,
  obterPresetNicho,
  type Loja,
  type Produto,
} from '../types/loja';
import { ImagemJoia } from './ImagemJoia';

interface ProdutoFormModalProps {
  aberto: boolean;
  loja: Loja | null;
  produtoEdicao: Produto | null;
  salvando: boolean;
  onFechar: () => void;
  onSalvar: (dados: {
    nome: string;
    categoria: string;
    material: string;
    tamanhos: number[];
    preco: number;
    estoque: number;
    ativo: boolean;
    imagem: string;
  }) => Promise<void>;
}

export function ProdutoFormModal({
  aberto,
  loja,
  produtoEdicao,
  salvando,
  onFechar,
  onSalvar,
}: ProdutoFormModalProps) {
  const categoriasDisponiveis = useMemo(() => {
    const base = loja?.categorias?.length ? loja.categorias : ['Destaques', 'Lançamentos'];
    if (produtoEdicao?.categoria && !base.includes(produtoEdicao.categoria)) {
      return [produtoEdicao.categoria, ...base];
    }
    return base;
  }, [loja?.categorias, produtoEdicao?.categoria]);

  const presetNicho = useMemo(() => obterPresetNicho(loja?.nicho), [loja?.nicho]);
  const rotuloEspecificacao = loja?.rotulo_especificacao || presetNicho.rotulo_especificacao;
  const ehNichoJoias = (loja?.nicho || 'joias') === 'joias';

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState(categoriasDisponiveis[0] || 'Destaques');
  const [material, setMaterial] = useState('');
  const [tamanhosDisponiveis, setTamanhosDisponiveis] = useState('');
  const [preco, setPreco] = useState('');
  const [estoque, setEstoque] = useState('10');
  const [ativo, setAtivo] = useState(true);
  const [imagem, setImagem] = useState('');
  const [erroLocal, setErroLocal] = useState('');

  useEffect(() => {
    if (aberto) {
      if (produtoEdicao) {
        setNome(produtoEdicao.nome);
        setCategoria(produtoEdicao.categoria);
        setMaterial(produtoEdicao.material || '');
        setTamanhosDisponiveis(produtoEdicao.tamanhos?.join(', ') || '');
        setPreco(String(produtoEdicao.preco));
        setEstoque(String(produtoEdicao.estoque));
        setAtivo(produtoEdicao.ativo);
        setImagem(produtoEdicao.imagem || '');
      } else {
        setNome('');
        setCategoria(categoriasDisponiveis[0] || 'Destaques');
        setMaterial(ehNichoJoias ? 'Prata 925' : '');
        setTamanhosDisponiveis('');
        setPreco('');
        setEstoque('10');
        setAtivo(true);
        setImagem(ehNichoJoias ? IMAGENS_ESTUDIO_PRESETS[0].url : '');
      }
      setErroLocal('');
    }
  }, [aberto, produtoEdicao, categoriasDisponiveis, ehNichoJoias]);

  if (!aberto) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErroLocal('');

    const precoNum = Number(String(preco).replace(',', '.'));
    const estoqueNum = Number(estoque);

    if (nome.trim().length < 2) {
      setErroLocal('Informe o nome completo do produto.');
      return;
    }
    if (Number.isNaN(precoNum) || precoNum <= 0) {
      setErroLocal('Informe um preço válido maior que zero.');
      return;
    }
    if (Number.isNaN(estoqueNum) || estoqueNum < 0) {
      setErroLocal('Informe uma quantidade de estoque válida (0 ou maior).');
      return;
    }

    const valoresTamanho = ehCategoriaTenis(categoria)
      ? tamanhosDisponiveis
          .split(',')
          .map((valor) => valor.trim())
          .filter(Boolean)
      : [];
    if (
      valoresTamanho.some(
        (valor) => !/^\d+$/.test(valor) || Number(valor) < 10 || Number(valor) > 60
      )
    ) {
      setErroLocal('Informe numerações inteiras entre 10 e 60, separadas por vírgulas.');
      return;
    }
    const tamanhos = Array.from(new Set(valoresTamanho.map(Number))).sort((a, b) => a - b);
    if (ehCategoriaTenis(categoria) && tamanhos.length === 0) {
      setErroLocal('Informe pelo menos uma numeração disponível para este tênis.');
      return;
    }

    try {
      await onSalvar({
        nome: nome.trim(),
        categoria: categoria.trim() || 'Destaques',
        material: material.trim(),
        tamanhos,
        preco: precoNum,
        estoque: Math.floor(estoqueNum),
        ativo,
        imagem: imagem.trim(),
      });
    } catch (err) {
      setErroLocal(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-produto"
    >
      <div className="w-full max-w-xl border border-hairline bg-graphite shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <div>
            <h2 id="titulo-modal-produto" className="font-serif text-xl font-normal text-ink-primary">
              {produtoEdicao ? 'Editar Produto' : 'Cadastrar Novo Produto'}
            </h2>
            <p className="mt-0.5 text-xs font-light text-ink-secondary">
              {produtoEdicao
                ? `Atualizando item #${produtoEdicao.id} no catálogo`
                : 'O produto aparecerá automaticamente na vitrine quando ativo'}
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar modal"
            className="inline-flex h-8 w-8 items-center justify-center border border-hairline text-ink-secondary transition-colors hover:border-silver hover:text-ink-primary"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[82vh] space-y-5 overflow-y-auto p-6">
          {erroLocal && (
            <div className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
              {erroLocal}
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <ImagemJoia
                src={imagem}
                alt={nome || 'Prévia do produto'}
                className="aspect-[4/5] w-full border border-hairline"
                iconeClassName="h-8 w-8"
              />
            </div>

            <div className="space-y-4 sm:col-span-8">
              <div>
                <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                  Nome do produto
                </label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Nome comercial do item"
                  className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Categoria
                  </label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className="w-full border border-hairline bg-onyx px-3 py-2.5 text-sm text-ink-primary focus:border-silver focus:outline-none"
                  >
                    {categoriasDisponiveis.map((cat) => (
                      <option key={cat} value={cat} className="bg-graphite">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    {rotuloEspecificacao}
                  </label>
                  <input
                    type="text"
                    list="sugestoes-especificacao"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    placeholder={presetNicho.sugestoes_especificacao[0] || 'Opcional'}
                    className="w-full border border-hairline bg-onyx px-3 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                  />
                  <datalist id="sugestoes-especificacao">
                    {presetNicho.sugestoes_especificacao.map((sug) => (
                      <option key={sug} value={sug} />
                    ))}
                  </datalist>
                </div>
              </div>

              {ehCategoriaTenis(categoria) && (
                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Numerações disponíveis
                  </label>
                  <input
                    type="text"
                    value={tamanhosDisponiveis}
                    onChange={(e) => setTamanhosDisponiveis(e.target.value)}
                    placeholder="Ex.: 35, 36, 37, 38"
                    className="w-full border border-hairline bg-onyx px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                    required
                  />
                  <p className="mt-1 text-[10px] text-ink-secondary">
                    Separe por vírgulas. O cliente poderá escolher entre esses números.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Preço (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={preco}
                    onChange={(e) => setPreco(e.target.value)}
                    placeholder="249.90"
                    className="w-full border border-hairline bg-onyx px-3 py-2.5 text-sm font-mono tabular-nums text-ink-primary placeholder:text-ink-secondary/60 focus:border-silver focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Estoque
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={estoque}
                    onChange={(e) => setEstoque(e.target.value)}
                    className="w-full border border-hairline bg-onyx px-3 py-2.5 text-sm font-mono tabular-nums text-ink-primary focus:border-silver focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
                    Vitrine
                  </label>
                  <button
                    type="button"
                    onClick={() => setAtivo((prev) => !prev)}
                    className={`w-full border px-2.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                      ativo
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-hairline bg-onyx text-ink-secondary'
                    }`}
                  >
                    {ativo ? 'Ativo' : 'Oculto'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-luxury text-ink-secondary">
              URL da imagem
            </label>
            <input
              type="text"
              value={imagem}
              onChange={(e) => setImagem(e.target.value)}
              placeholder="https://... (opcional)"
              className="w-full border border-hairline bg-onyx px-3.5 py-2 text-xs font-mono text-silver focus:border-silver focus:outline-none"
            />
            {ehNichoJoias && (
              <div className="mt-3">
                <p className="mb-2 text-[11px] font-light text-ink-secondary">
                  Fotografias de estúdio disponíveis:
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {IMAGENS_ESTUDIO_PRESETS.map((preset) => {
                    const selecionada = imagem === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setImagem(preset.url)}
                        title={preset.label}
                        className={`overflow-hidden border transition-all ${
                          selecionada
                            ? 'border-silver-light opacity-100'
                            : 'border-hairline opacity-60 hover:opacity-100'
                        }`}
                      >
                        <ImagemJoia
                          src={preset.url}
                          alt={preset.label}
                          className="aspect-square w-full"
                          iconeClassName="h-4 w-4"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-hairline pt-4">
            <button
              type="button"
              onClick={onFechar}
              className="border border-hairline px-4 py-2.5 text-[11px] uppercase tracking-luxury text-ink-secondary transition-colors hover:border-silver hover:text-ink-primary whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="bg-silver-light px-5 py-2.5 text-[11px] font-semibold uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {salvando
                ? 'Salvando...'
                : produtoEdicao
                  ? 'Salvar Alterações'
                  : 'Cadastrar Produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ProdutoDetalhesModalProps {
  produto: Produto | null;
  rotuloEspecificacao?: string;
  onFechar: () => void;
  onEditar: (produto: Produto) => void;
}

export function ProdutoDetalhesModal({
  produto,
  rotuloEspecificacao = 'Especificação',
  onFechar,
  onEditar,
}: ProdutoDetalhesModalProps) {
  if (!produto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md border border-hairline bg-graphite overflow-hidden shadow-2xl">
        <div className="relative">
          <ImagemJoia
            src={produto.imagem}
            alt={produto.nome}
            className="h-64 w-full"
            iconeClassName="h-12 w-12"
          />
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar detalhes"
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center border border-hairline bg-onyx/80 text-ink-primary hover:border-silver"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-ink-secondary">
              {produto.categoria}
              {produto.material ? ` · ${rotuloEspecificacao}: ${produto.material}` : ''} · #
              {produto.id}
            </p>
            <h3 className="mt-1.5 font-serif text-xl font-normal text-ink-primary">
              {produto.nome}
            </h3>
          </div>

          <div className="grid grid-cols-3 gap-4 border-y border-hairline py-3.5">
            <div>
              <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">Preço</p>
              <p className="mt-1 text-sm font-medium font-mono tabular-nums text-ink-primary">
                {formatarMoeda(produto.preco)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">Estoque</p>
              <p
                className={`mt-1 text-sm font-medium font-mono tabular-nums ${
                  produto.estoque === 0
                    ? 'text-red-400'
                    : produto.estoque <= 5
                      ? 'text-champagne'
                      : 'text-ink-primary'
                }`}
              >
                {produto.estoque} un.
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-luxury text-ink-secondary">Cadastro</p>
              <p className="mt-1 text-sm font-mono tabular-nums text-silver">
                {formatarDataCurta(produto.criado_em)}
              </p>
            </div>
          </div>

          {ehCategoriaTenis(produto.categoria) && produto.tamanhos?.length ? (
            <p className="text-xs text-ink-secondary">
              Numerações disponíveis:{' '}
              <span className="font-mono text-ink-primary">
                {produto.tamanhos.join(', ')}
              </span>
            </p>
          ) : null}

          <div className="flex items-center justify-between pt-1">
            <span
              className={`text-xs font-medium ${
                produto.estoque === 0
                  ? 'text-red-400'
                  : produto.ativo
                    ? 'text-emerald-400'
                    : 'text-ink-secondary'
              }`}
            >
              {produto.estoque === 0
                ? 'Sem estoque disponível'
                : produto.ativo
                  ? 'Publicado na vitrine'
                  : 'Inativo (oculto)'}
            </span>

            <button
              type="button"
              onClick={() => {
                onFechar();
                onEditar(produto);
              }}
              className="bg-silver-light px-4 py-2 text-[11px] font-semibold uppercase tracking-luxury text-onyx transition-colors hover:bg-ink-primary whitespace-nowrap shrink-0"
            >
              Editar Produto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ConfirmarExclusaoModalProps {
  titulo: string;
  descricao: string;
  excluindo: boolean;
  onCancelar: () => void;
  onConfirmar: () => Promise<void>;
}

export function ConfirmarExclusaoModal({
  titulo,
  descricao,
  excluindo,
  onCancelar,
  onConfirmar,
}: ConfirmarExclusaoModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm space-y-5 border border-hairline bg-graphite p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="shrink-0 border border-red-500/30 bg-red-500/10 p-2.5 text-red-400">
            <Trash2 className="h-4 w-4 stroke-[1.5]" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-normal text-ink-primary">{titulo}</h3>
            <p className="mt-1 text-xs font-light leading-relaxed text-ink-secondary">
              {descricao}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancelar}
            className="border border-hairline px-4 py-2 text-[11px] uppercase tracking-luxury text-ink-secondary transition-colors hover:border-silver hover:text-ink-primary whitespace-nowrap shrink-0"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={excluindo}
            onClick={onConfirmar}
            className="bg-red-600 px-4 py-2 text-[11px] font-semibold uppercase tracking-luxury text-white transition-colors hover:bg-red-500 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {excluindo ? 'Excluindo...' : 'Confirmar Exclusão'}
          </button>
        </div>
      </div>
    </div>
  );
}
