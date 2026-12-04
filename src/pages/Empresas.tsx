import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HubShell } from '@/components/portal/HubShell';
import { Cartao } from '@/components/portal/PortalUi';
import { Alert } from '@/components/ui';
import { mensagemErroHttp } from '@/exceptions';
import { portalService, sessaoSalva, type PortalPublico } from '@/services/portal.service';

export default function EmpresasPage() {
    const [lista, setLista] = useState<PortalPublico[] | null>(null);
    const [erro, setErro] = useState('');
    const logado = !!sessaoSalva();

    useEffect(() => {
        let vivo = true;
        portalService
            .portais()
            .then((p) => {
                if (vivo) setLista(p);
            })
            .catch((e) => {
                if (vivo) setErro(mensagemErroHttp(e));
            });
        return () => {
            vivo = false;
        };
    }, []);

    return (
        <HubShell titulo="Escolha a empresa">
            {!logado && (
                <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                    <Link to="/entrar" className="underline" style={{ color: 'var(--copper)' }}>
                        Entrar
                    </Link>
                    {' · '}
                    <Link to="/cadastro" className="underline" style={{ color: 'var(--copper)' }}>
                        Criar conta
                    </Link>
                </p>
            )}
            {erro && <Alert titulo="Atenção">{erro}</Alert>}
            {lista === null && !erro && (
                <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                    Carregando…
                </p>
            )}
            {lista && lista.length === 0 && (
                <Cartao>
                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                        Nenhuma empresa com agendamento online no momento.
                    </p>
                </Cartao>
            )}
            {lista && lista.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {lista.map((p) => (
                        <Link
                            key={p.endereco}
                            to={`/${p.endereco}`}
                            className="flex gap-3 rounded-lyra border p-4 transition-colors"
                            style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}
                        >
                            {p.logoUrl ? (
                                <img src={p.logoUrl} alt="" className="h-12 w-12 shrink-0 rounded-lyra object-cover" />
                            ) : (
                                <span
                                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lyra text-sm font-semibold"
                                    style={{ background: 'color-mix(in oklab, var(--copper) 20%, var(--panel))', color: 'var(--copper)' }}
                                >
                                    {p.nome.slice(0, 1).toUpperCase()}
                                </span>
                            )}
                            <span className="min-w-0">
                                <span className="block font-medium" style={{ color: 'var(--ink)' }}>
                                    {p.nome}
                                </span>
                                {p.apresentacao && (
                                    <span className="mt-0.5 line-clamp-2 block text-xs" style={{ color: 'var(--muted-foreground)' }}>
                                        {p.apresentacao}
                                    </span>
                                )}
                            </span>
                        </Link>
                    ))}
                </div>
            )}
        </HubShell>
    );
}
