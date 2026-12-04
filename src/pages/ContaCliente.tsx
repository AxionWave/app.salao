import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HubShell } from '@/components/portal/HubShell';
import { Alert, Button, Input, PhoneInput } from '@/components/ui';
import { mensagemErroHttp } from '@/exceptions';
import { telefoneValido } from '@/lib/telefone';
import { portalService, salvarSessao, sessaoSalva, type ContaCliente } from '@/services/portal.service';

export default function ContaClientePage() {
    const nav = useNavigate();
    const [conta, setConta] = useState<ContaCliente | null>(null);
    const [nome, setNome] = useState('');
    const [telefone, setTelefone] = useState('');
    const [senha, setSenha] = useState('');
    const [senha2, setSenha2] = useState('');
    const [erroDados, setErroDados] = useState('');
    const [erroSenha, setErroSenha] = useState('');
    const [okDados, setOkDados] = useState('');
    const [okSenha, setOkSenha] = useState('');
    const [salvandoDados, setSalvandoDados] = useState(false);
    const [salvandoSenha, setSalvandoSenha] = useState(false);
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        if (!sessaoSalva()) {
            nav('/entrar', { replace: true });
            return;
        }
        let vivo = true;
        portalService
            .obterContaHub()
            .then((c) => {
                if (!vivo) return;
                setConta(c);
                setNome(c.nome ?? '');
                setTelefone(c.telefone ?? '');
                const s = sessaoSalva();
                if (s) {
                    const next = { ...s, conta: c };
                    salvarSessao(next);
                }
            })
            .catch((e) => {
                if (!vivo) return;
                if ((e as { response?: { status?: number } })?.response?.status === 401) {
                    salvarSessao(null);
                    nav('/entrar', { replace: true });
                    return;
                }
                setErroDados(mensagemErroHttp(e));
            })
            .finally(() => {
                if (vivo) setCarregando(false);
            });
        return () => {
            vivo = false;
        };
    }, [nav]);

    const salvarDados = async () => {
        setSalvandoDados(true);
        setErroDados('');
        setOkDados('');
        try {
            const c = await portalService.atualizarContaHub(nome.trim(), telefone);
            setConta(c);
            const s = sessaoSalva();
            if (s) salvarSessao({ ...s, conta: c });
            setOkDados('Dados salvos.');
        } catch (e) {
            if ((e as { response?: { status?: number } })?.response?.status === 401) {
                salvarSessao(null);
                nav('/entrar', { replace: true });
                return;
            }
            setErroDados(mensagemErroHttp(e));
        } finally {
            setSalvandoDados(false);
        }
    };

    const salvarSenha = async () => {
        setSalvandoSenha(true);
        setErroSenha('');
        setOkSenha('');
        if (senha !== senha2) {
            setErroSenha('As senhas não são iguais.');
            setSalvandoSenha(false);
            return;
        }
        try {
            await portalService.definirSenha(senha);
            setSenha('');
            setSenha2('');
            setOkSenha('Senha atualizada.');
        } catch (e) {
            if ((e as { response?: { status?: number } })?.response?.status === 401) {
                salvarSessao(null);
                nav('/entrar', { replace: true });
                return;
            }
            setErroSenha(mensagemErroHttp(e));
        } finally {
            setSalvandoSenha(false);
        }
    };

    return (
        <HubShell
            titulo="Minha conta"
            subtitulo="Atualize seus dados e a senha usada em todas as empresas."
            variante="lista"
        >
            <p className="mb-6">
                <Link to="/empresas" className="text-sm font-medium underline" style={{ color: 'var(--copper)' }}>
                    ← Voltar às empresas
                </Link>
            </p>

            {carregando ? (
                <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                    Carregando…
                </p>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                    <section
                        className="rounded-2xl border p-5 sm:p-6"
                        style={{
                            borderColor: 'var(--line)',
                            background: 'color-mix(in oklab, var(--panel) 92%, transparent)',
                        }}
                    >
                        <h3 className="font-display text-lg font-semibold" style={{ color: 'var(--ink)' }}>
                            Seus dados
                        </h3>
                        <p className="mt-1 text-sm" style={{ color: 'var(--muted-foreground)' }}>
                            E-mail:{' '}
                            <strong style={{ color: 'var(--ink)' }}>{conta?.email}</strong>. Para usar outro, saia e
                            entre com ele.
                        </p>
                        {erroDados && (
                            <div className="mt-4">
                                <Alert titulo="Atenção">{erroDados}</Alert>
                            </div>
                        )}
                        {okDados && (
                            <p className="mt-3 text-sm" style={{ color: 'var(--ok)' }}>
                                {okDados}
                            </p>
                        )}
                        <form
                            className="mt-5 flex flex-col gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void salvarDados();
                            }}
                        >
                            <Input
                                id="hub-conta-nome"
                                label="Nome"
                                autoComplete="name"
                                required
                                maxLength={120}
                                value={nome}
                                onChange={(e) => setNome(e.target.value)}
                            />
                            <PhoneInput label="Telefone (WhatsApp)" required value={telefone} onChange={setTelefone} />
                            <Button
                                type="submit"
                                disabled={salvandoDados || nome.trim().length < 2 || !telefoneValido(telefone)}
                            >
                                {salvandoDados ? 'Salvando…' : 'Salvar dados'}
                            </Button>
                        </form>
                    </section>

                    <section
                        className="rounded-2xl border p-5 sm:p-6"
                        style={{
                            borderColor: 'var(--line)',
                            background: 'color-mix(in oklab, var(--panel) 92%, transparent)',
                        }}
                    >
                        <h3 className="font-display text-lg font-semibold" style={{ color: 'var(--ink)' }}>
                            Senha
                        </h3>
                        <p className="mt-1 text-sm" style={{ color: 'var(--muted-foreground)' }}>
                            Defina ou troque a senha do login Lyra. Mínimo 8 caracteres, sem espaços.
                        </p>
                        {erroSenha && (
                            <div className="mt-4">
                                <Alert titulo="Atenção">{erroSenha}</Alert>
                            </div>
                        )}
                        {okSenha && (
                            <p className="mt-3 text-sm" style={{ color: 'var(--ok)' }}>
                                {okSenha}
                            </p>
                        )}
                        <form
                            className="mt-5 flex flex-col gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void salvarSenha();
                            }}
                        >
                            <Input
                                id="hub-conta-senha"
                                label="Nova senha"
                                type="password"
                                autoComplete="new-password"
                                required
                                minLength={8}
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                            />
                            <Input
                                id="hub-conta-senha2"
                                label="Confirmar senha"
                                type="password"
                                autoComplete="new-password"
                                required
                                minLength={8}
                                value={senha2}
                                onChange={(e) => setSenha2(e.target.value)}
                            />
                            <Button type="submit" disabled={salvandoSenha || senha.length < 8 || senha2.length < 8}>
                                {salvandoSenha ? 'Salvando…' : 'Salvar senha'}
                            </Button>
                        </form>
                    </section>
                </div>
            )}
        </HubShell>
    );
}
