import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HubShell } from '@/components/portal/HubShell';
import { Cartao, Titulo } from '@/components/portal/PortalUi';
import { Alert, Button, Input } from '@/components/ui';
import { mensagemErroHttp } from '@/exceptions';
import { portalService, salvarSessao, sessaoSalva } from '@/services/portal.service';

export default function EntrarClientePage() {
    const nav = useNavigate();
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [ocupado, setOcupado] = useState(false);
    const [erro, setErro] = useState('');

    useEffect(() => {
        if (sessaoSalva()) nav('/empresas', { replace: true });
    }, [nav]);

    const entrar = async () => {
        setOcupado(true);
        setErro('');
        try {
            const s = await portalService.entrarComSenha(email.trim(), senha);
            salvarSessao(s);
            nav('/empresas', { replace: true });
        } catch (e) {
            setErro(mensagemErroHttp(e));
        } finally {
            setOcupado(false);
        }
    };

    return (
        <HubShell titulo="Entrar">
            <Cartao>
                <Titulo>Sua conta</Titulo>
                <form
                    className="flex flex-col gap-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        void entrar();
                    }}
                >
                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        Use a senha da conta Lyra. Sem senha ainda?{' '}
                        <Link to="/cadastro" className="underline" style={{ color: 'var(--copper)' }}>
                            Cadastre-se
                        </Link>{' '}
                        ou entre com o código na página da empresa.
                    </p>
                    {erro && <Alert titulo="Atenção">{erro}</Alert>}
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
                    <Button type="submit" disabled={ocupado || !email.trim() || senha.length < 8}>
                        {ocupado ? 'Entrando…' : 'Entrar'}
                    </Button>
                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        <Link to="/empresas" className="underline" style={{ color: 'var(--copper)' }}>
                            Ver empresas
                        </Link>
                        {' · '}
                        <Link to="/cadastro" className="underline" style={{ color: 'var(--copper)' }}>
                            Criar conta
                        </Link>
                    </p>
                </form>
            </Cartao>
        </HubShell>
    );
}
