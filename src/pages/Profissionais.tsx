import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAbrirNovoDaQuery } from '@/lib/queryNovo';
import PageLayout from '@/components/layout/PageLayout';
import PageCard from '@/components/layout/PageCard';
import ExpedienteAgenda, {
    erroExpediente,
    expedienteDeIntervalos,
    expedientePadrao,
    intervalosDoExpediente,
    resumoExpediente,
    type ExpedienteDia,
} from '@/components/ExpedienteAgenda';
import { Alert, Badge, Button, Input, Modal, PhoneInput, Switch, Table } from '@/components/ui';
import RecorteImagem, { type FormatoRecorte } from '@/components/ui/RecorteImagem';
import { authService } from '@core/services';
import { mensagemErroHttp, tituloDeMensagem } from '@/exceptions';
import { somenteDigitos, telefoneValido } from '@/lib/telefone';
import { pessoaService, type Pessoa } from '@/services/pessoa.service';
import { perfilAcessoService, ehClienteAdmin, ehFuncionarioLyra, type PerfilAcesso } from '@/services/perfilAcesso.service';
import {
    arquivoService,
    MAX_BYTES_IMAGEM_PUBLICA,
    MAX_BYTES_ORIGINAL,
    TIPOS_IMAGEM_PUBLICA,
} from '@/services/arquivo.service';
import {
    profissionalService,
    type ImpactoProfissional,
    type Profissional,
    type SalvarProfissional,
} from '@/services/profissional.service';
import AvisoImpacto from '@/components/profissionais/AvisoImpacto';
import { isoData } from '@/lib/agenda';
import { hojeNaEmpresa } from '@/lib/fuso';
import { useTermos } from '@/contexts/TermosContext';

const PAGE_SIZE = 10;
const FORMATO_FOTO: FormatoRecorte[] = [{ id: 'avatar', rotulo: 'Foto', proporcao: 1, larguraSaida: 512 }];
const inputFotoId = 'profissional-foto-input';
const CORES = [
    { id: 'copper', label: 'Cobre' },
    { id: 'ember', label: 'Âmbar' },
    { id: 'ok', label: 'Verde' },
    { id: 'warn', label: 'Ouro' },
    { id: 'destructive', label: 'Vermelho' },
] as const;

type FiltroAtivo = 'todos' | 'ativos' | 'inativos';
function formatarCpf(digits: string): string {
    const d = somenteDigitos(digits).slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
    if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function validarCpf(cpf: string): boolean {
    const n = somenteDigitos(cpf);
    if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false;
    let soma = 0;
    for (let i = 1; i <= 9; i++) soma += Number(n[i - 1]) * (11 - i);
    let resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== Number(n[9])) return false;
    soma = 0;
    for (let i = 1; i <= 10; i++) soma += Number(n[i - 1]) * (12 - i);
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    return resto === Number(n[10]);
}

function isoDate(valor?: string): string {
    if (!valor) return '';
    return valor.slice(0, 10);
}

export default function ProfissionaisPage() {
    const termos = useTermos();
    const empresaId = Number(authService.getStoredUserInfo()?.empresaId || 0);
    const [itens, setItens] = useState<Profissional[]>([]);
    const [total, setTotal] = useState(0);
    const [pagina, setPagina] = useState(1);
    const [busca, setBusca] = useState('');
    const [filtroAtivo, setFiltroAtivo] = useState<FiltroAtivo>('todos');
    const [carregando, setCarregando] = useState(true);
    const [erroLista, setErroLista] = useState('');
    const [formAberto, setFormAberto] = useState(false);
    const [editando, setEditando] = useState<Profissional | null>(null);
    const [pessoaAtual, setPessoaAtual] = useState<Pessoa | null>(null);
    const [carregandoPessoa, setCarregandoPessoa] = useState(false);
    const [erroPessoa, setErroPessoa] = useState('');
    /** Pessoa criada no Core numa tentativa que falhou no Lyra: a próxima tentativa reaproveita. */
    const [pessoaCriadaId, setPessoaCriadaId] = useState<number | null>(null);
    const pedidoPessoa = useRef(0);
    const [nome, setNome] = useState('');
    const [cpf, setCpf] = useState('');
    const [nascimento, setNascimento] = useState('');
    const [telefone, setTelefone] = useState('');
    const [podeLogar, setPodeLogar] = useState(false);
    const [email, setEmail] = useState('');
    const [perfilId, setPerfilId] = useState<number | ''>('');
    const [perfis, setPerfis] = useState<PerfilAcesso[]>([]);
    const [perfisErro, setPerfisErro] = useState('');
    const [cor, setCor] = useState('copper');
    const [fotoToken, setFotoToken] = useState<string | null>(null);
    const [paraRecortar, setParaRecortar] = useState<File | null>(null);
    const [enviandoFoto, setEnviandoFoto] = useState(false);
    const [ativo, setAtivo] = useState(true);
    const [dias, setDias] = useState<Record<number, ExpedienteDia>>(expedientePadrao);
    const [formErro, setFormErro] = useState('');
    const [salvando, setSalvando] = useState(false);
    /** Agendamentos que o expediente ou a desativação deixam de fora; salvar de novo com a mesma chave confirma. */
    const [impacto, setImpacto] = useState<{ chave: string; dados: ImpactoProfissional } | null>(null);
    const [desativando, setDesativando] = useState<{
        p: Profissional;
        impacto: ImpactoProfissional;
        /** `undefined` enquanto o Core responde; `null` sem pessoa ou sem resposta. */
        pessoa: Pessoa | null | undefined;
    } | null>(null);
    const [desligarLogin, setDesligarLogin] = useState(true);
    const [confirmandoDesativar, setConfirmandoDesativar] = useState(false);
    const [erroDesativar, setErroDesativar] = useState('');

    const chaveImpacto = JSON.stringify({ ativo, disponibilidades: intervalosDoExpediente(dias) });
    const impactoAtual = impacto?.chave === chaveImpacto ? impacto.dados : null;
    const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const cpfDigitos = somenteDigitos(cpf);
    const telDigitos = somenteDigitos(telefone);
    const loginOk = !podeLogar || (email.trim().includes('@') && typeof perfilId === 'number');
    const podeSalvar =
        nome.trim().length > 0 &&
        validarCpf(cpf) &&
        nascimento.length > 0 &&
        telefoneValido(telefone) &&
        intervalosDoExpediente(dias).length > 0 &&
        !erroExpediente(dias) &&
        !carregandoPessoa &&
        !erroPessoa &&
        loginOk;

    const carregar = useCallback(async () => {
        setCarregando(true);
        setErroLista('');
        try {
            const data = await profissionalService.listar({
                search: busca.trim() || undefined,
                ativo: filtroAtivo === 'todos' ? undefined : filtroAtivo === 'ativos',
                page: pagina,
                pageSize: PAGE_SIZE,
            });
            const ultima = Math.max(1, Math.ceil(data.total / data.pageSize));
            if (data.items.length === 0 && data.total > 0 && pagina > ultima) {
                setPagina(ultima);
                return;
            }
            setItens(data.items);
            setTotal(data.total);
        } catch (e) {
            setErroLista(mensagemErroHttp(e));
            setItens([]);
            setTotal(0);
        } finally {
            setCarregando(false);
        }
    }, [busca, filtroAtivo, pagina]);

    useEffect(() => {
        void carregar();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- busca só recarrega no Filtrar
    }, [pagina, filtroAtivo]);

    useEffect(() => {
        if (!formAberto) return;
        setPerfisErro('');
        void perfilAcessoService
            .listarLyra(empresaId || undefined)
            .then((lista) => {
                const equipe = lista.filter((p) => !ehClienteAdmin(p.nome));
                setPerfis(equipe);
                setPerfilId((atual) => {
                    if (atual !== '' && equipe.some((p) => p.id === atual)) return atual;
                    if (editando) return atual;
                    const func = equipe.find((p) => ehFuncionarioLyra(p.nome));
                    return func?.id ?? equipe[0]?.id ?? '';
                });
                if (!equipe.length) {
                    setPerfisErro('Nenhum perfil Lyra encontrado para esta empresa.');
                }
            })
            .catch((e) => {
                setPerfis([]);
                setPerfisErro(mensagemErroHttp(e));
            });
    }, [formAberto, empresaId, editando]);

    const fecharForm = () => {
        if (salvando) return;
        setFormAberto(false);
    };

    const limparPessoa = () => {
        pedidoPessoa.current += 1;
        setPessoaAtual(null);
        setCarregandoPessoa(false);
        setErroPessoa('');
        setPessoaCriadaId(null);
        setCpf('');
        setNascimento('');
        setTelefone('');
        setPodeLogar(false);
        setEmail('');
        setPerfilId('');
    };

    const abrirNovo = () => {
        setEditando(null);
        limparPessoa();
        setNome('');
        setCor('copper');
        setFotoToken(null);
        setParaRecortar(null);
        setAtivo(true);
        setDias(expedientePadrao());
        setFormErro('');
        setImpacto(null);
        setFormAberto(true);
    };

    useAbrirNovoDaQuery(!carregando, abrirNovo);

    const abrirEditar = async (p: Profissional) => {
        limparPessoa();
        setEditando(p);
        setNome(p.nome);
        setCor(p.cor);
        setFotoToken(p.fotoToken);
        setParaRecortar(null);
        setAtivo(p.ativo);
        setDias(expedienteDeIntervalos(p.disponibilidades));
        setFormErro('');
        setImpacto(null);
        setFormAberto(true);
        if (p.pessoaId) {
            const pedido = pedidoPessoa.current;
            setCarregandoPessoa(true);
            try {
                const pessoa = await pessoaService.obter(p.pessoaId);
                if (pedido !== pedidoPessoa.current) return;
                setPessoaAtual(pessoa);
                setNome(pessoa.nomeCompleto || p.nome);
                setCpf(pessoa.cpf ? formatarCpf(pessoa.cpf) : '');
                setNascimento(isoDate(pessoa.dataNascimento));
                setTelefone(pessoa.telefone ?? '');
                setPodeLogar(!!pessoa.podeLogar);
                setEmail(pessoa.emailLogin || pessoa.email || '');
                setPerfilId(pessoa.perfilAcessoId ?? '');
                const perfilDaPessoa = pessoa.perfilAcessoId;
                if (perfilDaPessoa) {
                    setPerfis((lista) => {
                        if (lista.some((p) => p.id === perfilDaPessoa)) return lista;
                        return [
                            {
                                id: perfilDaPessoa,
                                nome: pessoa.perfilAcessoNome || `Perfil #${perfilDaPessoa}`,
                            },
                            ...lista,
                        ];
                    });
                }
            } catch (e) {
                if (pedido !== pedidoPessoa.current) return;
                setErroPessoa(`Não foi possível carregar os dados pessoais (${mensagemErroHttp(e)}). Feche e abra de novo para editar.`);
            } finally {
                if (pedido === pedidoPessoa.current) setCarregandoPessoa(false);
            }
        }
    };

    const payloadPessoa = (): Pessoa => {
        const emailLogin = email.trim();
        // Senha inicial = CPF só quando o login nasce agora; reenviar redefiniria a senha da pessoa.
        const loginNovo = podeLogar && !pessoaAtual?.podeLogar;
        return {
            ...pessoaAtual,
            nomeCompleto: nome.trim(),
            cpf: cpfDigitos,
            telefone: telDigitos,
            dataNascimento: nascimento,
            email: emailLogin || undefined,
            emailLogin: podeLogar ? emailLogin : undefined,
            podeLogar: podeLogar && !!emailLogin,
            estaAtivo: true,
            perfilAcessoId: podeLogar && typeof perfilId === 'number' ? perfilId : undefined,
            senha: loginNovo ? cpfDigitos : undefined,
        };
    };

    const salvar = async () => {
        if (!podeSalvar) {
            setFormErro('Preencha nome, CPF válido, nascimento, telefone e expediente.');
            return;
        }
        if (podeLogar && !email.trim().includes('@')) {
            setFormErro('Informe um e-mail para o login.');
            return;
        }
        if (podeLogar && typeof perfilId !== 'number') {
            setFormErro('Selecione o perfil de acesso.');
            return;
        }
        setSalvando(true);
        setFormErro('');
        try {
            if (editando && impacto?.chave !== chaveImpacto) {
                const dados = await profissionalService.impacto(editando.id, {
                    ativo,
                    disponibilidades: intervalosDoExpediente(dias),
                });
                if (dados.total > 0) {
                    setImpacto({ chave: chaveImpacto, dados });
                    return;
                }
            }
            let pessoaId = editando?.pessoaId ?? pessoaCriadaId ?? 0;
            if (pessoaId) {
                await pessoaService.atualizar(pessoaId, payloadPessoa(), empresaId || undefined);
            } else {
                const pessoa = await pessoaService.criar(payloadPessoa(), empresaId || undefined);
                if (!pessoa.id) throw new Error('Core não devolveu o id da pessoa.');
                pessoaId = pessoa.id;
                setPessoaCriadaId(pessoa.id);
            }
            const payload: SalvarProfissional = {
                nome: nome.trim(),
                pessoaId,
                cor,
                fotoToken,
                ativo,
                disponibilidades: intervalosDoExpediente(dias),
            };
            if (editando) {
                await profissionalService.atualizar(editando.id, payload);
            } else {
                await profissionalService.criar(payload);
            }
            setFormAberto(false);
            if (!editando && pagina !== 1) setPagina(1);
            else await carregar();
        } catch (e) {
            setFormErro(mensagemErroHttp(e));
        } finally {
            setSalvando(false);
        }
    };

    const alternarAtivo = async (p: Profissional) => {
        setErroLista('');
        try {
            if (p.ativo) {
                const dados = await profissionalService.impacto(p.id, { ativo: false });
                setDesligarLogin(true);
                setErroDesativar('');
                setDesativando({ p, impacto: dados, pessoa: p.pessoaId ? undefined : null });
                if (p.pessoaId) {
                    const definir = (pessoa: Pessoa | null) =>
                        setDesativando((atual) => (atual?.p.id === p.id ? { ...atual, pessoa } : atual));
                    pessoaService
                        .obter(p.pessoaId)
                        .then(definir)
                        .catch(() => definir(null));
                }
                return;
            }
            await profissionalService.alterarAtivo(p.id, true);
            await carregar();
        } catch (e) {
            setErroLista(mensagemErroHttp(e));
        }
    };

    const emailUsuario = (authService.getStoredUserInfo()?.email ?? '').trim().toLowerCase();
    const loginDoDesativado = desativando?.pessoa?.podeLogar ? desativando.pessoa : null;
    const ehOProprioUsuario =
        !!loginDoDesativado && (loginDoDesativado.emailLogin ?? '').trim().toLowerCase() === emailUsuario;

    const confirmarDesativar = async () => {
        if (!desativando) return;
        setConfirmandoDesativar(true);
        setErroDesativar('');
        try {
            await profissionalService.alterarAtivo(desativando.p.id, false);
            if (loginDoDesativado && desligarLogin && !ehOProprioUsuario && desativando.p.pessoaId) {
                await pessoaService.atualizar(
                    desativando.p.pessoaId,
                    {
                        ...loginDoDesativado,
                        podeLogar: false,
                        emailLogin: undefined,
                        perfilAcessoId: undefined,
                        senha: undefined,
                        estaAtivo: true,
                    },
                    empresaId || undefined
                );
            }
            setDesativando(null);
            await carregar();
        } catch (e) {
            setErroDesativar(mensagemErroHttp(e));
            await carregar();
        } finally {
            setConfirmandoDesativar(false);
        }
    };

    const aplicarFiltro = () => {
        if (pagina !== 1) setPagina(1);
        else void carregar();
    };

    const vazioLista = useMemo(
        () => !carregando && itens.length === 0 && !erroLista,
        [carregando, itens.length, erroLista]
    );

    const de = total === 0 ? 0 : (pagina - 1) * PAGE_SIZE + 1;
    const ate = Math.min(pagina * PAGE_SIZE, total);
    const hoje = isoData(hojeNaEmpresa());

    return (
        <PageLayout
            titulo={termos.recurso.plural}
            subtitulo="Equipe"
            acoes={
                <Button size="sm" onClick={abrirNovo}>
                    {termos.novo('recurso')}
                </Button>
            }
        >
            <PageCard>
                <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end">
                    <div className="flex items-end gap-2 lg:contents">
                    <Input
                        label="Buscar"
                        placeholder="Nome"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') aplicarFiltro();
                        }}
                    />
                    <Button variant="secondary" className="shrink-0" onClick={aplicarFiltro}>
                        Filtrar
                    </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {([
                            ['todos', 'Todos'],
                            ['ativos', 'Ativos'],
                            ['inativos', 'Inativos'],
                        ] as const).map(([id, label]) => (
                            <Button
                                key={id}
                                size="sm"
                                variant={filtroAtivo === id ? 'primary' : 'secondary'}
                                onClick={() => {
                                    setFiltroAtivo(id);
                                    setPagina(1);
                                }}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                </div>

                {erroLista && (
                    <div className="mb-4">
                        <Alert titulo={tituloDeMensagem(erroLista)}>{erroLista}</Alert>
                    </div>
                )}

                {carregando && (
                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        Carregando equipe…
                    </p>
                )}

                {vazioLista && (
                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        {busca.trim() || filtroAtivo !== 'todos'
                            ? `${termos.nenhum('recurso')} ${termos.adj('recurso', 'encontrado')} com esse filtro.`
                            : `${termos.nenhum('recurso')} ${termos.adj('recurso', 'cadastrado')}. Use «${termos.novo('recurso')}» para começar.`}
                    </p>
                )}

                {!carregando && itens.length > 0 && (
                    <>
                        <Table>
                            <Table.Header>
                                <Table.Row>
                                    <Table.Cell>Nome</Table.Cell>
                                    <Table.Cell>Expediente</Table.Cell>
                                    <Table.Cell>Status</Table.Cell>
                                    <Table.Cell></Table.Cell>
                                </Table.Row>
                            </Table.Header>
                            <Table.Body>
                                {itens.map((p) => (
                                    <Table.Row key={p.id} className={p.ativo ? '' : 'opacity-60'}>
                                        <Table.Cell>
                                            <span className="inline-flex items-center gap-2.5 font-medium" style={{ color: 'var(--ink)' }}>
                                                {p.fotoToken ? (
                                                    <img
                                                        src={arquivoService.urlPublica(p.fotoToken)}
                                                        alt=""
                                                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                                                        style={{ border: '1px solid var(--line)' }}
                                                    />
                                                ) : (
                                                    <span
                                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                                                        style={{ background: `var(--${p.cor})` }}
                                                        aria-hidden
                                                    >
                                                        {p.nome.trim().charAt(0).toUpperCase() || '?'}
                                                    </span>
                                                )}
                                                {p.nome}
                                            </span>
                                        </Table.Cell>
                                        <Table.Cell rotulo="Expediente">{resumoExpediente(p.disponibilidades)}</Table.Cell>
                                        <Table.Cell rotulo="Status">
                                            <Badge variant={p.ativo ? 'ok' : 'faint'} size="sm">
                                                {p.ativo ? 'Ativo' : 'Inativo'}
                                            </Badge>
                                        </Table.Cell>
                                        <Table.Cell>
                                            <div className="flex justify-end gap-2">
                                                <Button size="sm" variant="secondary" onClick={() => void abrirEditar(p)}>
                                                    Editar
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant={p.ativo ? 'ghost' : 'secondary'}
                                                    onClick={() => void alternarAtivo(p)}
                                                >
                                                    {p.ativo ? 'Desativar' : 'Ativar'}
                                                </Button>
                                            </div>
                                        </Table.Cell>
                                    </Table.Row>
                                ))}
                            </Table.Body>
                        </Table>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                                {de}–{ate} de {total}
                            </p>
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    disabled={pagina <= 1}
                                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                                >
                                    Anterior
                                </Button>
                                <span className="text-sm tabular-nums" style={{ color: 'var(--ink)' }}>
                                    {pagina} / {totalPaginas}
                                </span>
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    disabled={pagina >= totalPaginas}
                                    onClick={() => setPagina((p) => p + 1)}
                                >
                                    Próxima
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </PageCard>

            <Modal
                aberto={formAberto}
                titulo={editando ? termos.editar('recurso') : termos.novo('recurso')}
                eyebrow="Equipe"
                subtitulo={
                    editando
                        ? 'Dados pessoais ficam na ficha da pessoa. Aqui, expediente e cor da agenda.'
                        : `Cria a pessoa e o cadastro de ${termos.um('recurso')} no Lyra. Padrão: seg–sáb 09:00–19:00.`
                }
                variante="lateral"
                largura="34rem"
                onClose={fecharForm}
                rodape={
                    <>
                        <Button variant="ghost" onClick={fecharForm} disabled={salvando}>
                            Cancelar
                        </Button>
                        <Button onClick={() => void salvar()} disabled={salvando || !podeSalvar}>
                            {salvando ? 'Salvando…' : impactoAtual ? 'Salvar mesmo assim' : 'Salvar'}
                        </Button>
                    </>
                }
            >
                {carregandoPessoa && (
                    <p className="mb-3 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                        Carregando dados pessoais…
                    </p>
                )}
                {erroPessoa && (
                    <div className="mb-3">
                        <Alert titulo="Dados pessoais">{erroPessoa}</Alert>
                    </div>
                )}
                <div className="mb-5 flex items-center gap-4">
                    <div
                        className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full text-2xl font-semibold text-white"
                        style={{
                            background: fotoToken ? 'var(--card)' : `var(--${cor})`,
                            border: '1px solid var(--line)',
                        }}
                    >
                        {fotoToken ? (
                            <img src={arquivoService.urlPublica(fotoToken)} alt="" className="h-full w-full object-cover" />
                        ) : (
                            (nome.trim().charAt(0).toUpperCase() || '?')
                        )}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="mb-1.5 text-sm font-medium" style={{ color: 'var(--ink)' }}>
                            Foto
                        </p>
                        <p className="mb-2 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                            Aparece no agendamento online. PNG, JPG, WebP ou GIF.
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={enviandoFoto || salvando}
                                onClick={() => document.getElementById(inputFotoId)?.click()}
                            >
                                {enviandoFoto ? 'Enviando…' : fotoToken ? 'Trocar' : 'Enviar foto'}
                            </Button>
                            {fotoToken && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    disabled={enviandoFoto || salvando}
                                    onClick={() => setFotoToken(null)}
                                >
                                    Remover
                                </Button>
                            )}
                        </div>
                        <input
                            id={inputFotoId}
                            type="file"
                            accept={TIPOS_IMAGEM_PUBLICA.join(',')}
                            className="hidden"
                            onChange={(e) => {
                                const arquivo = e.target.files?.[0];
                                e.target.value = '';
                                if (!arquivo) return;
                                if (!TIPOS_IMAGEM_PUBLICA.includes(arquivo.type)) {
                                    setFormErro('Use uma imagem PNG, JPG, WebP ou GIF.');
                                    return;
                                }
                                if (arquivo.size > MAX_BYTES_ORIGINAL) {
                                    setFormErro('A imagem é muito grande (máximo 15 MB).');
                                    return;
                                }
                                setFormErro('');
                                setParaRecortar(arquivo);
                            }}
                        />
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label="Nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
                    <Input
                        label="CPF"
                        required
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        value={cpf}
                        onChange={(e) => setCpf(formatarCpf(e.target.value))}
                        error={cpfDigitos.length === 11 && !validarCpf(cpf) ? 'CPF inválido' : undefined}
                    />
                    <Input
                        label="Data de nascimento"
                        required
                        type="date"
                        max={hoje}
                        value={nascimento}
                        onChange={(e) => setNascimento(e.target.value)}
                    />
                    <PhoneInput
                        label="Telefone"
                        required
                        value={telefone}
                        onChange={setTelefone}
                    />
                </div>
                <div className="mt-5">
                    <Switch
                        checked={podeLogar}
                        onChange={(v) => {
                            setPodeLogar(v);
                            if (v) {
                                setPerfilId((atual) => {
                                    if (atual !== '') return atual;
                                    const func = perfis.find((p) => ehFuncionarioLyra(p.nome));
                                    return func?.id ?? '';
                                });
                            }
                        }}
                        label="Pode fazer login"
                        descricao="E-mail + perfil Lyra. Senha inicial = CPF (só números); no primeiro acesso o Lyra pede outra."
                    />
                </div>
                {podeLogar && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <Input
                            label="E-mail de login"
                            required
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <div className="w-full">
                            <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--ink)' }}>
                                Perfil de acesso <span style={{ color: 'var(--destructive)' }}>*</span>
                            </label>
                            <select
                                className="lyra-input"
                                value={perfilId}
                                onChange={(e) => setPerfilId(e.target.value ? Number(e.target.value) : '')}
                            >
                                <option value="">Selecione</option>
                                {perfis.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.nome}
                                    </option>
                                ))}
                            </select>
                            {perfisErro && (
                                <p className="mt-1.5 text-xs" style={{ color: 'var(--destructive)' }} role="alert">
                                    {perfisErro}
                                </p>
                            )}
                        </div>
                    </div>
                )}
                <div className="mt-5">
                    <p className="mb-1.5 text-sm font-medium" style={{ color: 'var(--ink)' }}>
                        Cor na agenda
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {CORES.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm"
                                style={{
                                    border: `1px solid ${cor === c.id ? 'var(--ring)' : 'var(--line)'}`,
                                    background: cor === c.id ? 'color-mix(in oklab, var(--copper) 14%, transparent)' : 'var(--card)',
                                    color: 'var(--ink)',
                                }}
                                onClick={() => setCor(c.id)}
                            >
                                <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--${c.id})` }} />
                                {c.label}
                            </button>
                        ))}
                    </div>
                </div>
                <ExpedienteAgenda
                    key={editando?.id ?? 'novo'}
                    dias={dias}
                    onChange={setDias}
                    cor={cor}
                />
                <div className="mt-5">
                    <Switch
                        checked={ativo}
                        onChange={setAtivo}
                        label="Ativo na agenda"
                        descricao="Inativos continuam na lista e podem ser editados."
                    />
                </div>
                {!ativo && podeLogar && (
                    <p className="mt-2 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                        O login continua ligado. Se a pessoa não deve mais entrar no sistema, desligue “Pode fazer login”.
                    </p>
                )}
                {impactoAtual && (
                    <div className="mt-4">
                        <AvisoImpacto
                            impacto={impactoAtual}
                            titulo={ativo ? 'Ficam fora do novo expediente' : `Ficam sem ${termos.um('recurso')}`}
                        />
                    </div>
                )}
                {formErro && (
                    <div className="mt-3">
                        <Alert titulo={tituloDeMensagem(formErro)}>{formErro}</Alert>
                    </div>
                )}
            </Modal>

            {paraRecortar && (
                <RecorteImagem
                    arquivo={paraRecortar}
                    formatos={FORMATO_FOTO}
                    titulo="Ajustar foto"
                    descricao="Enquadre o rosto no círculo."
                    onCancelar={() => setParaRecortar(null)}
                    onConfirmar={async (imagem) => {
                        if (imagem.size > MAX_BYTES_IMAGEM_PUBLICA) {
                            setFormErro('A imagem ajustada passou de 2 MB. Tente diminuir o zoom.');
                            setParaRecortar(null);
                            return;
                        }
                        setEnviandoFoto(true);
                        setFormErro('');
                        try {
                            const enviado = await arquivoService.enviarImagemPublica(imagem, {
                                moduloOrigem: 'profissionais',
                                referenciaExterna: editando ? String(editando.id) : undefined,
                                descricao: `Foto de ${nome.trim() || 'profissional'}`,
                            });
                            setFotoToken(enviado.token);
                            setParaRecortar(null);
                        } catch (e) {
                            setFormErro(mensagemErroHttp(e));
                            setParaRecortar(null);
                        } finally {
                            setEnviandoFoto(false);
                        }
                    }}
                />
            )}

            <Modal
                aberto={desativando !== null}
                titulo={desativando ? `Desativar ${desativando.p.nome}?` : ''}
                eyebrow="Equipe"
                subtitulo={`Sai da agenda para horários novos. O que já estava marcado continua visível na grade.`}
                largura="32rem"
                onClose={() => !confirmandoDesativar && setDesativando(null)}
                rodape={
                    <>
                        <Button variant="ghost" onClick={() => setDesativando(null)} disabled={confirmandoDesativar}>
                            Voltar
                        </Button>
                        <Button variant="danger" onClick={() => void confirmarDesativar()} disabled={confirmandoDesativar}>
                            {confirmandoDesativar ? 'Desativando…' : 'Desativar'}
                        </Button>
                    </>
                }
            >
                {desativando && desativando.impacto.total > 0 ? (
                    <AvisoImpacto
                        impacto={desativando.impacto}
                        titulo={`${termos.agendamento.plural} ${termos.adj('agendamento', 'futuros')}`}
                    />
                ) : (
                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        {`${termos.nenhum('agendamento')} ${termos.adj('agendamento', 'futuro')} em aberto.`}
                    </p>
                )}
                {desativando?.pessoa === undefined && (
                    <p className="mt-4 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                        Verificando o login da pessoa…
                    </p>
                )}
                {loginDoDesativado && (
                    <div className="mt-4">
                        {ehOProprioUsuario ? (
                            <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                                Este é o seu login; ele continua ligado.
                            </p>
                        ) : (
                            <Switch
                                checked={desligarLogin}
                                onChange={setDesligarLogin}
                                label="Desligar o login"
                                descricao={`${loginDoDesativado.emailLogin ?? 'A pessoa'} deixa de entrar no sistema. Dá para ligar de novo editando o cadastro.`}
                            />
                        )}
                    </div>
                )}
                {erroDesativar && (
                    <div className="mt-3">
                        <Alert titulo={tituloDeMensagem(erroDesativar)}>{erroDesativar}</Alert>
                    </div>
                )}
            </Modal>
        </PageLayout>
    );
}
