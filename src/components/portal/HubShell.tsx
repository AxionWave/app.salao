import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_CONFIG } from '@core/config';
import { MenuContaCliente } from '@/components/portal/MenuContaCliente';
import { sessaoSalva } from '@/services/portal.service';

/** Casca das páginas do hub do cliente (/empresas, /entrar, /cadastro). */
export function HubShell({
    titulo,
    subtitulo,
    children,
    /** auth = card estreito centralizado; lista = grade larga alinhada ao topo */
    variante = 'auth',
    ocultarLinkEmpresas = false,
}: {
    titulo: string;
    subtitulo?: string;
    children: ReactNode;
    variante?: 'auth' | 'lista';
    /** Na própria /empresas, esconde o atalho "Outras empresas". */
    ocultarLinkEmpresas?: boolean;
}) {
    const sessao = sessaoSalva();
    const estreito = variante === 'auth';

    const menuConta = sessao ? (
        <MenuContaCliente conta={sessao.conta} mostrarEmpresas={!ocultarLinkEmpresas} />
    ) : (
        <div className="flex gap-3 text-sm">
            <Link to="/entrar" className="font-medium underline" style={{ color: 'var(--copper)' }}>
                Entrar
            </Link>
            <Link to="/cadastro" className="underline" style={{ color: 'var(--muted-foreground)' }}>
                Criar conta
            </Link>
        </div>
    );

    if (!estreito) {
        return (
            <div
                className="relative min-h-[100dvh] px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[calc(1.25rem+var(--lyra-safe-top))] sm:px-8"
                style={{ background: 'var(--lyra-bg)', color: 'var(--lyra-text)' }}
            >
                <div
                    className="pointer-events-none absolute inset-0"
                    aria-hidden
                    style={{
                        background: `
                            radial-gradient(ellipse 55% 40% at 50% -5%, color-mix(in oklab, var(--copper) 18%, transparent), transparent 55%),
                            radial-gradient(ellipse 40% 30% at 90% 80%, color-mix(in oklab, var(--ember, #c47a3a) 8%, transparent), transparent 45%)
                        `,
                    }}
                />
                <div className="relative z-[1] mx-auto flex w-full max-w-6xl flex-col gap-8 lg:max-w-7xl">
                    <header className="flex flex-col gap-4 border-b pb-6 md:flex-row md:items-end md:justify-between md:gap-8" style={{ borderColor: 'var(--line)' }}>
                        <div className="min-w-0 text-left">
                            <p
                                className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                                style={{ color: 'var(--copper)' }}
                            >
                                Agendamento online
                            </p>
                            <h1
                                className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl"
                                style={{ color: 'var(--ink)' }}
                            >
                                {APP_CONFIG.nome}
                            </h1>
                            <p className="mt-2 max-w-xl text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                                {subtitulo ?? 'Uma conta para marcar horário nas empresas que usam o Lyra.'}
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center self-start md:self-end">{menuConta}</div>
                    </header>

                    <div>
                        <h2 className="mb-5 font-display text-xl font-semibold sm:text-2xl" style={{ color: 'var(--ink)' }}>
                            {titulo}
                        </h2>
                        {children}
                    </div>

                    <p className="mt-auto pt-4 text-center text-[11px] md:text-left" style={{ color: 'var(--faint)' }}>
                        Agendamento online por Lyra
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div
            className="relative flex min-h-[100dvh] flex-col items-center justify-center px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[calc(1.5rem+var(--lyra-safe-top))]"
            style={{ background: 'var(--lyra-bg)', color: 'var(--lyra-text)' }}
        >
            <div
                className="pointer-events-none absolute inset-0"
                aria-hidden
                style={{
                    background: `
                        radial-gradient(ellipse 70% 50% at 50% 0%, color-mix(in oklab, var(--copper) 20%, transparent), transparent 55%),
                        radial-gradient(ellipse 50% 40% at 50% 100%, color-mix(in oklab, var(--ember, #c47a3a) 10%, transparent), transparent 50%)
                    `,
                }}
            />

            <div className="relative z-[1] flex w-full max-w-md flex-col items-center gap-8 sm:max-w-lg">
                <header className="flex w-full flex-col items-center text-center">
                    <p
                        className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                        style={{ color: 'var(--copper)' }}
                    >
                        Agendamento online
                    </p>
                    <h1
                        className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl"
                        style={{ color: 'var(--ink)' }}
                    >
                        {APP_CONFIG.nome}
                    </h1>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                        {subtitulo ?? 'Uma conta para marcar horário nas empresas que usam o Lyra.'}
                    </p>
                    {sessao && (
                        <div className="mt-4 flex w-full justify-center">
                            <MenuContaCliente conta={sessao.conta} mostrarEmpresas={!ocultarLinkEmpresas} />
                        </div>
                    )}
                </header>

                <div
                    className="w-full rounded-2xl border p-6 sm:p-8"
                    style={{
                        borderColor: 'var(--line)',
                        background: 'color-mix(in oklab, var(--panel) 94%, transparent)',
                        boxShadow: '0 24px 48px color-mix(in oklab, #000 35%, transparent)',
                    }}
                >
                    <h2 className="font-display text-2xl font-semibold" style={{ color: 'var(--ink)' }}>
                        {titulo}
                    </h2>
                    {children}
                </div>

                <p className="text-center text-[11px]" style={{ color: 'var(--faint)' }}>
                    Agendamento online por Lyra
                </p>
            </div>
        </div>
    );
}
