import { Link } from 'react-router-dom';
import { salvarSessao, type ContaCliente } from '@/services/portal.service';

/** Chip de conta do cliente no hub e no portal da empresa. */
export function MenuContaCliente({
    conta,
    onSair,
    onMeusHorarios,
    mostrarEmpresas = true,
}: {
    conta: ContaCliente;
    onSair?: () => void;
    /** Se informado, mostra atalho "Meus horários" (só no portal da empresa). */
    onMeusHorarios?: () => void;
    mostrarEmpresas?: boolean;
}) {
    const rotulo = (conta.nome?.trim() || conta.email || '').trim();
    const inicial = (conta.nome?.trim() || conta.email || '?').charAt(0).toUpperCase();

    const sair = () => {
        salvarSessao(null);
        if (onSair) onSair();
        else window.location.assign('/entrar');
    };

    return (
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
            <div
                className="flex items-center gap-1 rounded-full border p-1"
                style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}
            >
                <Link
                    to="/conta"
                    className="flex max-w-[14rem] items-center gap-2 rounded-full py-1 pl-1 pr-3"
                    title="Minha conta"
                    style={{ color: 'var(--ink)' }}
                >
                    <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                        style={{ background: 'var(--copper)' }}
                        aria-hidden
                    >
                        {inicial}
                    </span>
                    <span className="min-w-0 text-left">
                        <span className="block truncate text-sm font-medium">{rotulo}</span>
                        <span className="block text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
                            Minha conta
                        </span>
                    </span>
                </Link>
                <button
                    type="button"
                    className="shrink-0 rounded-full px-3 py-2 text-xs font-medium"
                    style={{ color: 'var(--muted-foreground)' }}
                    onClick={sair}
                >
                    Sair
                </button>
            </div>
            {(mostrarEmpresas || onMeusHorarios) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs sm:justify-end">
                    {mostrarEmpresas && (
                        <Link to="/empresas" className="font-medium underline" style={{ color: 'var(--copper)' }}>
                            Outras empresas
                        </Link>
                    )}
                    {onMeusHorarios && (
                        <button
                            type="button"
                            className="underline"
                            style={{ color: 'var(--muted-foreground)' }}
                            onClick={onMeusHorarios}
                        >
                            Meus horários
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
