import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HubShell } from '@/components/portal/HubShell';
import { Cartao, Titulo } from '@/components/portal/PortalUi';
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
        <HubShell titulo="Criar conta">
            <Cartao>
                {passo === 'email' ? (
                    <>
                        <Titulo>Seu e-mail</Titulo>
                        <form
                            className="flex flex-col gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void pedirCodigo();
                            }}
                        >
                            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                                Mandamos um código de 6 números. Depois você escolhe a senha e agenda em qualquer empresa
                                do Lyra.
                            </p>
                            {erro && <Alert titulo="Atenção">{erro}</Alert>}
                            <Input
                                id="hub-email"
                                label="E-mail"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                            <Button type="submit" disabled={ocupado || !email.trim()}>
                                {ocupado ? 'Enviando…' : 'Enviar código'}
                            </Button>
                            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                                Já tem conta?{' '}
                                <Link to="/entrar" className="underline" style={{ color: 'var(--copper)' }}>
                                    Entrar
                                </Link>
                            </p>
                        </form>
                    </>
                ) : (
                    <>
                        <Titulo voltar={() => setPasso('email')}>Código e senha</Titulo>
                        <form
                            className="flex flex-col gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void cadastrar();
                            }}
                        >
                            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                                Mandamos para {email}. Vale por 10 minutos.
                            </p>
                            {erro && <Alert titulo="Atenção">{erro}</Alert>}
                            <Input
                                id="hub-codigo"
                                label="Código"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                required
                                maxLength={6}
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
                            <Button type="submit" disabled={ocupado || codigo.length !== 6 || senha.length < 8}>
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
            </Cartao>
        </HubShell>
    );
}
