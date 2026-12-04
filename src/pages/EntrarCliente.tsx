import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HubShell } from '@/components/portal/HubShell';
import { Alert, Button, Input } from '@/components/ui';
import { mensagemErroHttp } from '@/exceptions';
import { portalService, salvarSessao, sessaoSalva } from '@/services/portal.service';

const ESPERA = 30;

export default function EntrarClientePage() {
    const nav = useNavigate();
    const [modo, setModo] = useState<'senha' | 'codigo'>('senha');
    const [etapa, setEtapa] = useState<'form' | 'codigo'>('form');
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [codigo, setCodigo] = useState('');
    const [reenvioEm, setReenvioEm] = useState(0);
    const [ocupado, setOcupado] = useState(false);
    const [erro, setErro] = useState('');

    useEffect(() => {
        if (sessaoSalva()) nav('/empresas', { replace: true });
    }, [nav]);

    useEffect(() => {
        if (reenvioEm <= 0) return;
        const t = setTimeout(() => setReenvioEm((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [reenvioEm]);

    const irEmpresas = (s: Awaited<ReturnType<typeof portalService.entrarComSenha>>) => {
        salvarSessao(s);
        nav('/empresas', { replace: true });
    };

    const entrarSenha = async () => {
        setOcupado(true);
        setErro('');
        try {
            irEmpresas(await portalService.entrarComSenha(email.trim(), senha));
        } catch (e) {
            setErro(mensagemErroHttp(e));
        } finally {
            setOcupado(false);
        }
    };

    const pedirCodigo = async () => {
        setOcupado(true);
        setErro('');
        try {
            await portalService.pedirCodigoConta(email.trim());
            setCodigo('');
            setReenvioEm(ESPERA);
            setEtapa('codigo');
        } catch (e) {
            setErro(mensagemErroHttp(e));
        } finally {
            setOcupado(false);
        }
    };

    const entrarCodigo = async () => {
        setOcupado(true);
        setErro('');
        try {
            irEmpresas(await portalService.entrarComCodigoConta(email.trim(), codigo));
        } catch (e) {
            setErro(mensagemErroHttp(e));
        } finally {
            setOcupado(false);
        }
    };

    const titulo = etapa === 'codigo' ? 'Digite o código' : 'Entrar';

    return (
        <HubShell titulo={titulo} subtitulo="Entre com sua conta Lyra e escolha a empresa para marcar horário.">
            {etapa === 'form' ? (
                <>
                    <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                        Depois do login você vê as empresas com agendamento online — ou abre direto o link da empresa.
                    </p>

                    <div
                        className="mt-6 grid grid-cols-2 gap-1 rounded-full p-1"
                        style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
                        role="tablist"
                        aria-label="Forma de entrar"
                    >
                        {(
                            [
                                ['senha', 'Senha'],
                                ['codigo', 'Código por e-mail'],
                            ] as const
                        ).map(([id, rotulo]) => {
                            const ativo = modo === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    role="tab"
                                    aria-selected={ativo}
                                    className="rounded-full px-3 py-2 text-sm font-medium transition-colors"
                                    style={{
                                        background: ativo ? 'var(--copper)' : 'transparent',
                                        color: ativo ? '#fff' : 'var(--muted-foreground)',
                                    }}
                                    onClick={() => {
                                        setModo(id);
                                        setErro('');
                                    }}
                                >
                                    {rotulo}
                                </button>
                            );
                        })}
                    </div>

                    {erro && (
                        <div className="mt-4">
                            <Alert titulo="Atenção">{erro}</Alert>
                        </div>
                    )}

                    {modo === 'senha' ? (
                        <form
                            className="mt-5 flex flex-col gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void entrarSenha();
                            }}
                        >
                            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                                Conta Lyra com senha. Serve para todas as empresas.
                            </p>
                            <Input
                                id="hub-entrar-email"
                                label="E-mail"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                            <Input
                                id="hub-entrar-senha"
                                label="Senha"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                            />
                            <Button type="submit" fullWidth disabled={ocupado || !email.trim() || senha.length < 8}>
                                {ocupado ? 'Entrando…' : 'Entrar'}
                            </Button>
                            <button
                                type="button"
                                className="text-center text-sm underline"
                                style={{ color: 'var(--muted-foreground)' }}
                                onClick={() => {
                                    setModo('codigo');
                                    setErro('');
                                }}
                            >
                                Prefiro receber um código por e-mail
                            </button>
                        </form>
                    ) : (
                        <form
                            className="mt-5 flex flex-col gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void pedirCodigo();
                            }}
                        >
                            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                                Enviamos um código de 6 dígitos — sem precisar lembrar senha.
                            </p>
                            <Input
                                id="hub-entrar-email-codigo"
                                label="E-mail"
                                type="email"
                                autoComplete="email"
                                inputMode="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                            <Button type="submit" fullWidth disabled={ocupado || !email.includes('@')}>
                                {ocupado ? 'Enviando…' : 'Enviar código'}
                            </Button>
                        </form>
                    )}

                    <p className="mt-6 text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        <Link to="/cadastro" className="font-medium underline" style={{ color: 'var(--copper)' }}>
                            Criar conta com senha
                        </Link>
                        <span className="mx-2" aria-hidden>
                            ·
                        </span>
                        <Link to="/empresas" className="underline" style={{ color: 'var(--muted-foreground)' }}>
                            Ver empresas
                        </Link>
                    </p>
                </>
            ) : (
                <>
                    <button
                        type="button"
                        className="-ml-1 mt-2 mb-1 flex h-9 w-9 items-center justify-center rounded-full"
                        style={{ color: 'var(--muted-foreground)' }}
                        aria-label="Voltar"
                        onClick={() => {
                            setEtapa('form');
                            setErro('');
                        }}
                    >
                        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
                            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </button>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                        Enviamos para <strong style={{ color: 'var(--ink)' }}>{email.trim()}</strong>. Vale por 10 minutos.
                        Não chegou? Olhe a caixa de spam.
                    </p>
                    {erro && (
                        <div className="mt-4">
                            <Alert titulo="Atenção">{erro}</Alert>
                        </div>
                    )}
                    <form
                        className="mt-5 flex flex-col gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void entrarCodigo();
                        }}
                    >
                        <Input
                            id="hub-entrar-otp"
                            label="Código"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            required
                            className="text-center text-2xl tracking-[0.4em] tabular-nums"
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        />
                        <Button type="submit" fullWidth disabled={ocupado || codigo.length !== 6}>
                            {ocupado ? 'Entrando…' : 'Entrar'}
                        </Button>
                        <div className="flex flex-wrap justify-between gap-2 text-sm">
                            <button
                                type="button"
                                className="underline disabled:no-underline disabled:opacity-60"
                                style={{ color: 'var(--muted-foreground)' }}
                                disabled={ocupado || reenvioEm > 0}
                                onClick={() => void pedirCodigo()}
                            >
                                {reenvioEm > 0 ? `Reenviar em ${reenvioEm}s` : 'Reenviar código'}
                            </button>
                            <button
                                type="button"
                                className="underline"
                                style={{ color: 'var(--muted-foreground)' }}
                                onClick={() => {
                                    setEtapa('form');
                                    setErro('');
                                }}
                            >
                                Trocar e-mail
                            </button>
                        </div>
                    </form>
                </>
            )}
        </HubShell>
    );
}
