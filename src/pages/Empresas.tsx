import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HubShell } from '@/components/portal/HubShell';
import { Cartao } from '@/components/portal/PortalUi';
import { Alert } from '@/components/ui';
import { mensagemErroHttp } from '@/exceptions';
import { formatarTelefoneExibicao } from '@/lib/telefone';
import { portalService, sessaoSalva, type PortalPublico } from '@/services/portal.service';

function LogoEmpresa({ nome, logoUrl }: { nome: string; logoUrl: string | null }) {
    const [falhou, setFalhou] = useState(false);
    const mostrar = logoUrl && !falhou;

    if (mostrar) {
        return (
            <img
                src={logoUrl}
                alt=""
                className="h-16 w-16 shrink-0 rounded-2xl object-cover sm:h-20 sm:w-20"
                style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
                onError={() => setFalhou(true)}
            />
        );
    }

    return (
        <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-xl font-semibold sm:h-20 sm:w-20 sm:text-2xl"
            style={{
                background: 'color-mix(in oklab, var(--copper) 16%, var(--card))',
                color: 'var(--copper)',
                border: '1px solid color-mix(in oklab, var(--copper) 25%, var(--line))',
            }}
            aria-hidden
        >
            {nome.trim().charAt(0).toUpperCase() || '?'}
        </span>
    );
}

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
        <HubShell
            titulo="Escolha a empresa"
            subtitulo="Abra a página da empresa para marcar horário. Com a mesma conta você entra em todas."
            variante="lista"
            ocultarLinkEmpresas
        >
            {!logado && (
                <p className="mb-5 text-sm md:hidden" style={{ color: 'var(--muted-foreground)' }}>
                    <Link to="/entrar" className="font-medium underline" style={{ color: 'var(--copper)' }}>
                        Entrar
                    </Link>
                    <span className="mx-2" aria-hidden>
                        ·
                    </span>
                    <Link to="/cadastro" className="underline" style={{ color: 'var(--muted-foreground)' }}>
                        Criar conta
                    </Link>
                </p>
            )}
            {erro && (
                <div className="mb-4">
                    <Alert titulo="Atenção">{erro}</Alert>
                </div>
            )}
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
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {lista.map((p) => (
                        <Link
                            key={p.endereco}
                            to={`/${p.endereco}`}
                            className="group flex items-start gap-4 rounded-2xl border p-5 transition-colors sm:p-6"
                            style={{
                                borderColor: 'var(--line)',
                                background: 'color-mix(in oklab, var(--panel) 92%, transparent)',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = 'var(--copper)';
                                e.currentTarget.style.background =
                                    'color-mix(in oklab, var(--copper) 8%, var(--panel))';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = 'var(--line)';
                                e.currentTarget.style.background =
                                    'color-mix(in oklab, var(--panel) 92%, transparent)';
                            }}
                        >
                            <LogoEmpresa nome={p.nome} logoUrl={p.logoUrl} />
                            <span className="min-w-0 flex-1">
                                <span className="block font-display text-lg font-semibold" style={{ color: 'var(--ink)' }}>
                                    {p.nome}
                                </span>
                                {p.apresentacao && (
                                    <span
                                        className="mt-1 line-clamp-2 block text-sm leading-relaxed"
                                        style={{ color: 'var(--muted-foreground)' }}
                                    >
                                        {p.apresentacao}
                                    </span>
                                )}
                                {(p.enderecoLocal || p.telefone) && (
                                    <span
                                        className="mt-2 block space-y-0.5 text-xs leading-relaxed"
                                        style={{ color: 'var(--muted-foreground)' }}
                                    >
                                        {p.enderecoLocal && (
                                            <span className="block line-clamp-2">{p.enderecoLocal}</span>
                                        )}
                                        {p.telefone && (
                                            <span className="block">{formatarTelefoneExibicao(p.telefone) || p.telefone}</span>
                                        )}
                                    </span>
                                )}
                                <span
                                    className="mt-2 inline-block text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100"
                                    style={{ color: 'var(--copper)' }}
                                >
                                    Agendar →
                                </span>
                            </span>
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 16 16"
                                fill="none"
                                className="mt-1 hidden shrink-0 sm:block"
                                style={{ color: 'var(--faint)' }}
                                aria-hidden
                            >
                                <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                            </svg>
                        </Link>
                    ))}
                </div>
            )}
        </HubShell>
    );
}
