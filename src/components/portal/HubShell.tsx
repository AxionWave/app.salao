import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { salvarSessao, sessaoSalva } from '@/services/portal.service';

/** Casca das páginas do hub do cliente (/empresas, /entrar, /cadastro). */
export function HubShell({ titulo, children }: { titulo: string; children: ReactNode }) {
    const sessao = sessaoSalva();
    return (
        <div
            className="min-h-[100dvh] px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[calc(1.5rem+var(--lyra-safe-top))]"
            style={{ background: 'var(--lyra-bg)', color: 'var(--lyra-text)' }}
        >
            <div className="mx-auto flex w-full max-w-xl flex-col gap-4 md:max-w-4xl lg:max-w-5xl">
                <header>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--copper)' }}>
                        Agendamento online
                    </p>
                    <h1 className="font-display text-2xl font-semibold sm:text-3xl" style={{ color: 'var(--ink)' }}>
                        {titulo}
                    </h1>
                    {sessao && (
                        <p className="mt-2 flex flex-wrap gap-x-2 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                            <span>Entrou como {sessao.conta.email}</span>
                            <Link to="/empresas" className="font-medium underline" style={{ color: 'var(--copper)' }}>
                                Empresas
                            </Link>
                            <button
                                type="button"
                                className="underline"
                                onClick={() => {
                                    salvarSessao(null);
                                    window.location.assign('/entrar');
                                }}
                            >
                                sair
                            </button>
                        </p>
                    )}
                </header>
                {children}
                <p className="mt-2 text-center text-[11px]" style={{ color: 'var(--faint)' }}>
                    Agendamento online por Lyra
                </p>
            </div>
        </div>
    );
}
