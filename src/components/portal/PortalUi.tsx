import { useEffect, useMemo, useState, type ReactNode } from 'react';

export const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export interface Horario {
    inicio: string;
    hora: string;
}

export function hojeNoFuso(fuso: string): string {
    try {
        return new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
            new Date(),
        );
    } catch {
        return new Date().toISOString().slice(0, 10);
    }
}

export function somarDias(dia: string, n: number): string {
    const d = new Date(`${dia}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

/** "2026-12" a partir de "2026-12-04". */
function mesDe(dia: string): string {
    return dia.slice(0, 7);
}

function nomeMes(ym: string): string {
    const d = new Date(`${ym}-01T12:00:00Z`);
    const s = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
    return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Células do mês (dom→sáb); null = dia de outro mês. */
function celulasDoMes(ym: string): (string | null)[] {
    const [y, m] = ym.split('-').map(Number);
    const primeiro = new Date(Date.UTC(y, m - 1, 1, 12));
    // getUTCDay: 0=dom … 6=sáb — calendário brasileiro começa no domingo.
    const vazios = primeiro.getUTCDay();
    const ultimo = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
    const celulas: (string | null)[] = Array.from({ length: vazios }, () => null);
    for (let dia = 1; dia <= ultimo; dia++) {
        celulas.push(`${ym}-${String(dia).padStart(2, '0')}`);
    }
    while (celulas.length % 7 !== 0) celulas.push(null);
    return celulas;
}

export function quando(iso: string, fuso: string, curto = false): string {
    const opcoes: Intl.DateTimeFormatOptions = curto
        ? { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
        : { weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' };
    try {
        return new Intl.DateTimeFormat('pt-BR', { ...opcoes, timeZone: fuso }).format(new Date(iso));
    } catch {
        return new Intl.DateTimeFormat('pt-BR', opcoes).format(new Date(iso));
    }
}

export function Cartao({ children }: { children: ReactNode }) {
    return (
        <div className="rounded-lyra border p-5 sm:p-6" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
            {children}
        </div>
    );
}

export function Titulo({ children, voltar }: { children: ReactNode; voltar?: () => void }) {
    return (
        <div className="mb-4 flex items-center gap-2">
            {voltar && (
                <button
                    type="button"
                    onClick={voltar}
                    aria-label="Voltar"
                    className="-ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{ color: 'var(--muted-foreground)' }}
                >
                    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
                        <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                </button>
            )}
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--ink)' }}>
                {children}
            </h2>
        </div>
    );
}

/** Avatar circular: foto pública ou inicial com a cor da agenda. */
export function AvatarProfissional({
    nome,
    cor,
    fotoUrl,
    tamanho = 40,
}: {
    nome: string;
    cor?: string;
    fotoUrl?: string | null;
    tamanho?: number;
}) {
    const inicial = nome.trim().charAt(0).toUpperCase() || '?';
    const fundo = cor ? `var(--${cor})` : 'var(--copper)';
    if (fotoUrl) {
        return (
            <img
                src={fotoUrl}
                alt=""
                className="shrink-0 rounded-full object-cover"
                style={{ width: tamanho, height: tamanho, border: '1px solid var(--line)' }}
            />
        );
    }
    return (
        <span
            className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
            style={{
                width: tamanho,
                height: tamanho,
                background: fundo,
                fontSize: Math.max(12, Math.round(tamanho * 0.38)),
            }}
            aria-hidden
        >
            {inicial}
        </span>
    );
}

export function Opcao({
    selecionado,
    onClick,
    titulo,
    detalhe,
    lateral,
    avatar,
}: {
    selecionado: boolean;
    onClick: () => void;
    titulo: string;
    detalhe?: string;
    lateral?: string;
    avatar?: ReactNode;
}) {
    return (
        <button
            type="button"
            aria-pressed={selecionado}
            onClick={onClick}
            className="flex w-full items-center justify-between gap-3 rounded-lyra border px-4 py-3 text-left transition-colors"
            style={{
                borderColor: selecionado ? 'var(--copper)' : 'var(--line)',
                background: selecionado ? 'color-mix(in oklab, var(--copper) 10%, var(--panel))' : 'var(--card)',
            }}
        >
            <span className="flex min-w-0 items-center gap-3">
                {avatar}
                <span className="min-w-0">
                    <span className="block text-sm font-medium" style={{ color: 'var(--ink)' }}>
                        {titulo}
                    </span>
                    {detalhe && (
                        <span className="mt-0.5 block text-xs" style={{ color: 'var(--muted-foreground)' }}>
                            {detalhe}
                        </span>
                    )}
                </span>
            </span>
            {lateral && (
                <span className="shrink-0 text-sm tabular-nums" style={{ color: 'var(--ink)' }}>
                    {lateral}
                </span>
            )}
        </button>
    );
}

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Calendário mensal: só os dias em `dias` são clicáveis (janela do portal). */
export function SeletorDia({ dias, dia, onChange }: { dias: string[]; dia: string; onChange: (dia: string) => void }) {
    const livres = useMemo(() => new Set(dias), [dias]);
    const meses = useMemo(() => [...new Set(dias.map(mesDe))], [dias]);
    const [mes, setMes] = useState(() => mesDe(dia || dias[0] || hojeNoFuso('UTC')));

    useEffect(() => {
        if (dia) setMes(mesDe(dia));
    }, [dia]);

    const idx = meses.indexOf(mes);
    const podeAntes = idx > 0;
    const podeDepois = idx >= 0 && idx < meses.length - 1;
    const celulas = useMemo(() => celulasDoMes(mes), [mes]);

    return (
        <div className="w-full" role="group" aria-label="Calendário">
            <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
                <button
                    type="button"
                    aria-label="Mês anterior"
                    disabled={!podeAntes}
                    onClick={() => podeAntes && setMes(meses[idx - 1])}
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity disabled:opacity-30 lg:h-10 lg:w-10"
                    style={{ color: 'var(--ink)', background: 'var(--card)', border: '1px solid var(--line)' }}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                        <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                </button>
                <p className="font-display text-base font-semibold tracking-tight lg:text-xl" style={{ color: 'var(--ink)' }}>
                    {nomeMes(mes)}
                </p>
                <button
                    type="button"
                    aria-label="Próximo mês"
                    disabled={!podeDepois}
                    onClick={() => podeDepois && setMes(meses[idx + 1])}
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity disabled:opacity-30 lg:h-10 lg:w-10"
                    style={{ color: 'var(--ink)', background: 'var(--card)', border: '1px solid var(--line)' }}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                        <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                </button>
            </div>
            <div
                className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase tracking-wide lg:gap-1.5 lg:text-xs"
                style={{ color: 'var(--muted-foreground)' }}
            >
                {SEMANA.map((s, i) => (
                    <span key={`${s}-${i}`} className="py-1 lg:py-1.5">
                        {s}
                    </span>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-1 lg:gap-1.5" role="listbox" aria-label="Dia">
                {celulas.map((d, i) => {
                    if (!d) return <span key={`vazio-${i}`} className="h-10 lg:aspect-square lg:h-auto" />;
                    const disponivel = livres.has(d);
                    const ativo = d === dia;
                    const numero = Number(d.slice(8, 10));
                    return (
                        <button
                            key={d}
                            type="button"
                            role="option"
                            aria-selected={ativo}
                            disabled={!disponivel}
                            onClick={() => disponivel && onChange(d)}
                            className="h-10 rounded-lg text-sm font-semibold tabular-nums transition-[background-color,color,border-color,transform] disabled:cursor-default enabled:hover:brightness-110 enabled:active:scale-[0.97] lg:aspect-square lg:h-auto lg:rounded-xl lg:text-base"
                            style={{
                                border: `1px solid ${ativo ? 'var(--copper)' : disponivel ? 'var(--line)' : 'transparent'}`,
                                background: ativo
                                    ? 'var(--copper)'
                                    : disponivel
                                      ? 'var(--card)'
                                      : 'transparent',
                                color: ativo ? '#fff' : disponivel ? 'var(--ink)' : 'var(--faint)',
                                boxShadow: ativo
                                    ? '0 8px 20px color-mix(in oklab, var(--copper) 35%, transparent)'
                                    : 'none',
                            }}
                        >
                            {numero}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function periodoDoHorario(hora: string): 'manha' | 'tarde' | 'noite' {
    const [hh, mm] = hora.split(':').map(Number);
    const m = (hh || 0) * 60 + (mm || 0);
    if (m < 12 * 60) return 'manha';
    if (m < 18 * 60) return 'tarde';
    return 'noite';
}

const PERIODOS: { id: 'manha' | 'tarde' | 'noite'; titulo: string }[] = [
    { id: 'manha', titulo: 'Manhã' },
    { id: 'tarde', titulo: 'Tarde' },
    { id: 'noite', titulo: 'Noite' },
];

export function GradeHorarios({
    carregando,
    livres,
    selecionado,
    onSelect,
}: {
    carregando: boolean;
    livres: Horario[];
    selecionado: Horario | null;
    onSelect: (h: Horario) => void;
}) {
    const grupos = useMemo(() => {
        const mapa: Record<'manha' | 'tarde' | 'noite', Horario[]> = { manha: [], tarde: [], noite: [] };
        for (const h of livres) mapa[periodoDoHorario(h.hora)].push(h);
        return PERIODOS.map((p) => ({ ...p, itens: mapa[p.id] })).filter((p) => p.itens.length > 0);
    }, [livres]);

    if (carregando) {
        return (
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                Buscando horários…
            </p>
        );
    }
    if (livres.length === 0) {
        return (
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                Sem horários livres neste dia. Tente outro.
            </p>
        );
    }

    const botao = (h: Horario) => {
        const ativo = selecionado?.inicio === h.inicio;
        return (
            <button
                key={h.inicio}
                type="button"
                aria-pressed={ativo}
                onClick={() => onSelect(h)}
                className="min-h-11 rounded-xl border text-sm font-semibold tabular-nums tracking-wide transition-[background-color,color,border-color,transform] enabled:hover:brightness-110 enabled:active:scale-[0.97] sm:min-h-12 sm:text-[15px]"
                style={{
                    borderColor: ativo ? 'var(--copper)' : 'var(--line)',
                    background: ativo ? 'var(--copper)' : 'color-mix(in oklab, var(--panel) 70%, var(--card))',
                    color: ativo ? '#fff' : 'var(--ink)',
                    boxShadow: ativo ? '0 8px 18px color-mix(in oklab, var(--copper) 32%, transparent)' : 'none',
                }}
            >
                {h.hora}
            </button>
        );
    };

    return (
        <div className="flex flex-col gap-4">
            {grupos.map((g) => (
                <div key={g.id}>
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--muted-foreground)' }}>
                            {g.titulo}
                        </p>
                        <p className="text-[11px]" style={{ color: 'var(--faint)' }}>
                            {g.itens.length} {g.itens.length === 1 ? 'opção' : 'opções'}
                        </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]">
                        {g.itens.map(botao)}
                    </div>
                </div>
            ))}
        </div>
    );
}

/** Horários de vários profissionais numa grade só, sem repetir o mesmo início. */
export function juntarHorarios(
    profissionais: { profissionalId: number; horarios: Horario[] }[],
    profissionalId: number | null,
): Horario[] {
    const porInicio = new Map<string, Horario>();
    profissionais
        .filter((p) => profissionalId === null || p.profissionalId === profissionalId)
        .flatMap((p) => p.horarios)
        .forEach((h) => porInicio.set(h.inicio, h));
    return [...porInicio.values()].sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export interface EventoAgenda {
    /** Mesmo UID dos convites por e-mail: o calendário atualiza o evento em vez de duplicar. */
    cadeia: number;
    inicio: string;
    fim: string;
    servicos: string[];
    profissional: string;
}

const utcCompacto = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function resumoEvento(ev: EventoAgenda, empresa: string) {
    return ev.servicos.length > 0 ? `${ev.servicos.join(', ')} – ${empresa}` : empresa;
}

function linkGoogleAgenda(ev: EventoAgenda, empresa: string, local: string | null): string {
    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: resumoEvento(ev, empresa),
        dates: `${utcCompacto(ev.inicio)}/${utcCompacto(ev.fim)}`,
        details: `Com ${ev.profissional}`,
    });
    if (local) params.set('location', local);
    return `https://calendar.google.com/calendar/render?${params}`;
}

function baixarIcs(ev: EventoAgenda, empresa: string, local: string | null) {
    const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const linhas = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Lumen//Lyra//PT-BR',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:lyra-agendamento-${ev.cadeia}@lyra.lumensoft.com.br`,
        `SEQUENCE:${Math.floor(Date.now() / 60000)}`,
        `DTSTAMP:${utcCompacto(new Date().toISOString())}`,
        `DTSTART:${utcCompacto(ev.inicio)}`,
        `DTEND:${utcCompacto(ev.fim)}`,
        `SUMMARY:${esc(resumoEvento(ev, empresa))}`,
        `DESCRIPTION:${esc(`Com ${ev.profissional}`)}`,
        ...(local ? [`LOCATION:${esc(local)}`] : []),
        'STATUS:CONFIRMED',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
    ];
    const url = URL.createObjectURL(new Blob([linhas.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'horario.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdicionarAgenda({ evento, empresa, local }: { evento: EventoAgenda; empresa: string; local: string | null }) {
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--muted-foreground)' }}>
            <span>Adicionar à agenda:</span>
            <a
                href={linkGoogleAgenda(evento, empresa, local)}
                target="_blank"
                rel="noreferrer"
                className="font-medium underline"
                style={{ color: 'var(--copper)' }}
            >
                Google
            </a>
            <button
                type="button"
                className="font-medium underline"
                style={{ color: 'var(--copper)' }}
                onClick={() => baixarIcs(evento, empresa, local)}
            >
                Apple / Outlook (.ics)
            </button>
        </div>
    );
}
