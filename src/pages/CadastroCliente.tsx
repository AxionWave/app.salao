import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HubShell } from '@/components/portal/HubShell';
import { Alert, Button, Input } from '@/components/ui';
import { mensagemErroHttp } from '@/exceptions';
import { portalService, salvarSessao, sessaoSalva } from '@/services/portal.service';

const ESPERA = 30;

export default function CadastroClientePage() {
    const nav = useNavigate();
    const [passo, setPasso] = useState<'email' | 'codigo'>('email');
    const [email, setEmail] = useState('');
    const [codigo, setCodigo] = useState('');
    const [senha, setSenha] = useState('');
    const [nome, setNome] = useState('');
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

    const pedirCodigo = async () => {
        setOcupado(true);
        setErro('');
        try {
            await portalService.pedirCodigoConta(email.trim());
            setCodigo('');
            setReenvioEm(ESPERA);
            setPasso('codigo');
        } catch (e) {
            setErro(mensagemErroHttp(e));
        } finally {
            setOcupado(false);
        }
    };

    const cadastrar = async () => {
        setOcupado(true);
        setErro('');
        try {
            const s = await portalService.cadastrarConta(email.trim(), codigo, senha, nome.trim() || undefined);
            salvarSessao(s);
            nav('/empresas', { replace: true });
        } catch (e) {
            setErro(mensagemErroHttp(e));
        } finally {
            setOcupado(false);
        }
    };

    return (
        <HubShell
            titulo={passo === 'email' ? 'Criar conta' : 'Código e senha'}
            subtitulo="Cadastre uma senha e marque horário em qualquer empresa do Lyra."
        >
            {passo === 'email' ? (
                <>
                    <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                        Enviamos um código de 6 dígitos para confirmar seu e-mail.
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
                            void pedirCodigo();
                        }}
                    >
                        <Input
                            id="hub-email"
                            label="E-mail"
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <Button type="submit" fullWidth disabled={ocupado || !email.trim()}>
                            {ocupado ? 'Enviando…' : 'Enviar código'}
                        </Button>
                    </form>
                    <p className="mt-6 text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        Já tem conta?{' '}
                        <Link to="/entrar" className="font-medium underline" style={{ color: 'var(--copper)' }}>
                            Entrar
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
                        onClick={() => setPasso('email')}
                    >
                        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
                            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </button>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                        Enviamos para <strong style={{ color: 'var(--ink)' }}>{email}</strong>. Vale por 10 minutos.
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
                            void cadastrar();
                        }}
                    >
                        <Input
                            id="hub-codigo"
                            label="Código"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            required
                            maxLength={6}
                            className="text-center text-2xl tracking-[0.4em] tabular-nums"
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        />
                        <Input
                            id="hub-nome"
                            label="Nome (opcional)"
                            autoComplete="name"
                            maxLength={120}
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                        />
                        <Input
                            id="hub-senha"
                            label="Senha"
                            type="password"
                            autoComplete="new-password"
                            required
                            minLength={8}
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
                        />
                        <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                            Ao menos 8 caracteres, sem espaços.
                        </p>
                        <Button type="submit" fullWidth disabled={ocupado || codigo.length !== 6 || senha.length < 8}>
                            {ocupado ? 'Criando…' : 'Criar conta'}
                        </Button>
                        <button
                            type="button"
                            className="self-start text-sm underline disabled:opacity-60"
                            style={{ color: 'var(--muted-foreground)' }}
                            disabled={ocupado || reenvioEm > 0}
                            onClick={() => void pedirCodigo()}
                        >
                            {reenvioEm > 0 ? `Reenviar em ${reenvioEm}s` : 'Reenviar código'}
                        </button>
                    </form>
                </>
            )}
        </HubShell>
    );
}
