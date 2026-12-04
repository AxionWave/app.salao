import { Link } from 'react-router-dom';
import { Alert, Button, Input } from '@/components/ui';
import type { PaginaPortal } from '@/services/portal.service';

type Empresa = PaginaPortal['empresa'];

export function PortalEntrar({
    empresa,
    apresentacao,
    etapa,
    modoEntrar,
    onModoEntrar,
    destino,
    email,
    onEmail,
    senha,
    onSenha,
    codigo,
    onCodigo,
    ocupado,
    erro,
    reenvioEm,
    onPedirCodigo,
    onEntrarCodigo,
    onEntrarSenha,
    onReenviar,
    onTrocarEmail,
}: {
    empresa: Empresa;
    apresentacao: string | null;
    etapa: 'email' | 'codigo';
    modoEntrar: 'codigo' | 'senha';
    onModoEntrar: (m: 'codigo' | 'senha') => void;
    destino: 'agendar' | 'meus';
    email: string;
    onEmail: (v: string) => void;
    senha: string;
    onSenha: (v: string) => void;
    codigo: string;
    onCodigo: (v: string) => void;
    ocupado: boolean;
    erro: string;
    reenvioEm: number;
    onPedirCodigo: () => void;
    onEntrarCodigo: () => void;
    onEntrarSenha: () => void;
    onReenviar: () => void;
    onTrocarEmail: () => void;
}) {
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
                    {empresa.logoUrl && (
                        <img
                            src={empresa.logoUrl}
                            alt=""
                            className="mt-5 h-20 w-20 rounded-2xl object-cover shadow-lg"
                            style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
                        />
                    )}
                    <h1
                        className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl"
                        style={{ color: 'var(--ink)' }}
                    >
                        {empresa.nome}
                    </h1>
                    {apresentacao && (
                        <p
                            className="mt-2 max-w-sm whitespace-pre-line text-sm leading-relaxed"
                            style={{ color: 'var(--muted-foreground)' }}
                        >
                            {apresentacao}
                        </p>
                    )}
                    {(empresa.endereco || empresa.telefone) && (
                        <p className="mt-2 text-xs" style={{ color: 'var(--faint)' }}>
                            {[empresa.endereco, empresa.telefone].filter(Boolean).join(' · ')}
                        </p>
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
                    {etapa === 'email' ? (
                        <>
                            <h2 className="font-display text-2xl font-semibold" style={{ color: 'var(--ink)' }}>
                                Entrar
                            </h2>
                            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                                {destino === 'meus'
                                    ? 'Entre para ver e alterar seus horários.'
                                    : 'Entre para marcar seu horário. Leva menos de um minuto.'}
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
                                    const ativo = modoEntrar === id;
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
                                            onClick={() => onModoEntrar(id)}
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

                            {modoEntrar === 'senha' ? (
                                <form
                                    className="mt-5 flex flex-col gap-4"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        onEntrarSenha();
                                    }}
                                >
                                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                                        Conta Lyra com senha. Serve para esta e outras empresas.
                                    </p>
                                    <Input
                                        id="portal-email-senha"
                                        label="E-mail"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={email}
                                        onChange={(e) => onEmail(e.target.value)}
                                    />
                                    <Input
                                        id="portal-senha"
                                        label="Senha"
                                        type="password"
                                        autoComplete="current-password"
                                        required
                                        value={senha}
                                        onChange={(e) => onSenha(e.target.value)}
                                    />
                                    <Button
                                        type="submit"
                                        fullWidth
                                        disabled={ocupado || !email.includes('@') || senha.length < 8}
                                    >
                                        {ocupado ? 'Entrando…' : 'Entrar'}
                                    </Button>
                                    <button
                                        type="button"
                                        className="text-center text-sm underline"
                                        style={{ color: 'var(--muted-foreground)' }}
                                        onClick={() => onModoEntrar('codigo')}
                                    >
                                        Prefiro receber um código por e-mail
                                    </button>
                                </form>
                            ) : (
                                <form
                                    className="mt-5 flex flex-col gap-4"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        onPedirCodigo();
                                    }}
                                >
                                    <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                                        {destino === 'meus' ? 'Use o e-mail com que você marcou. ' : ''}
                                        Enviamos um código de 6 dígitos — sem precisar lembrar senha.
                                    </p>
                                    <Input
                                        id="portal-email"
                                        label="E-mail"
                                        type="email"
                                        autoComplete="email"
                                        inputMode="email"
                                        required
                                        value={email}
                                        onChange={(e) => onEmail(e.target.value)}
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
                                className="-ml-1 mb-3 flex h-9 w-9 items-center justify-center rounded-full"
                                style={{ color: 'var(--muted-foreground)' }}
                                aria-label="Voltar"
                                onClick={onTrocarEmail}
                            >
                                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
                                    <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                                </svg>
                            </button>
                            <h2 className="font-display text-2xl font-semibold" style={{ color: 'var(--ink)' }}>
                                Digite o código
                            </h2>
                            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                                Enviamos para{' '}
                                <strong style={{ color: 'var(--ink)' }}>{email.trim()}</strong>. Vale por 10 minutos.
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
                                    onEntrarCodigo();
                                }}
                            >
                                <Input
                                    id="portal-codigo"
                                    label="Código"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    required
                                    className="text-center text-2xl tracking-[0.4em] tabular-nums"
                                    value={codigo}
                                    onChange={(e) => onCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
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
                                        onClick={onReenviar}
                                    >
                                        {reenvioEm > 0 ? `Reenviar em ${reenvioEm}s` : 'Reenviar código'}
                                    </button>
                                    <button
                                        type="button"
                                        className="underline"
                                        style={{ color: 'var(--muted-foreground)' }}
                                        onClick={onTrocarEmail}
                                    >
                                        Trocar e-mail
                                    </button>
                                </div>
                            </form>
                        </>
                    )}
                </div>

                <p className="text-center text-[11px]" style={{ color: 'var(--faint)' }}>
                    Agendamento online por Lyra
                </p>
            </div>
        </div>
    );
}
