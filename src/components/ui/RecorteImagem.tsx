import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';

export interface FormatoRecorte {
    id: string;
    rotulo: string;
    /** largura / altura */
    proporcao: number;
    /** largura do arquivo gerado, em px */
    larguraSaida: number;
}

export interface RecorteImagemProps {
    arquivo: File;
    formatos: FormatoRecorte[];
    titulo?: string;
    descricao?: string;
    rotuloSalvar?: string;
    onCancelar: () => void;
    onConfirmar: (imagem: File) => void | Promise<void>;
}

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 6;
const PALCO_LARGURA = 440;
const PALCO_ALTURA_MAX = 300;

interface Estado {
    zoom: number;
    x: number;
    y: number;
}

/** Recorte com arrastar e zoom; saída PNG. */
export default function RecorteImagem({
    arquivo,
    formatos,
    titulo = 'Ajustar imagem',
    descricao = 'Arraste para posicionar e use o zoom para enquadrar.',
    rotuloSalvar = 'Usar foto',
    onCancelar,
    onConfirmar,
}: RecorteImagemProps) {
    const [url, setUrl] = useState<string | null>(null);
    const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
    const [formatoId, setFormatoId] = useState(formatos[0].id);
    const [estado, setEstado] = useState<Estado>({ zoom: 1, x: 0, y: 0 });
    const [arrastando, setArrastando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const imgRef = useRef<HTMLImageElement | null>(null);
    const palcoRef = useRef<HTMLDivElement>(null);
    const arrasteRef = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

    const formato = formatos.find((f) => f.id === formatoId) ?? formatos[0];
    const larguraDisponivel = useMemo(() => Math.min(PALCO_LARGURA, window.innerWidth - 112), []);
    const quadro = useMemo(() => {
        const largura = Math.min(larguraDisponivel, PALCO_ALTURA_MAX * formato.proporcao);
        return { w: largura, h: largura / formato.proporcao };
    }, [formato.proporcao, larguraDisponivel]);

    useEffect(() => {
        const u = URL.createObjectURL(arquivo);
        setUrl(u);
        const img = new Image();
        img.onload = () => {
            imgRef.current = img;
            setNatural({ w: img.naturalWidth, h: img.naturalHeight });
        };
        img.src = u;
        return () => URL.revokeObjectURL(u);
    }, [arquivo]);

    useEffect(() => {
        const fechar = (e: globalThis.KeyboardEvent) => {
            if (e.key === 'Escape' && !salvando) onCancelar();
        };
        window.addEventListener('keydown', fechar);
        return () => window.removeEventListener('keydown', fechar);
    }, [onCancelar, salvando]);

    const escalaBase = natural ? Math.min(quadro.w / natural.w, quadro.h / natural.h) : 1;
    const escala = escalaBase * estado.zoom;
    const imgW = natural ? natural.w * escala : 0;
    const imgH = natural ? natural.h * escala : 0;

    const limitar = useCallback(
        (s: Estado): Estado => {
            if (!natural) return s;
            const e = escalaBase * s.zoom;
            const maxX = Math.max(quadro.w, natural.w * e) / 2;
            const maxY = Math.max(quadro.h, natural.h * e) / 2;
            return {
                zoom: s.zoom,
                x: Math.min(maxX, Math.max(-maxX, s.x)),
                y: Math.min(maxY, Math.max(-maxY, s.y)),
            };
        },
        [natural, escalaBase, quadro.w, quadro.h],
    );

    const definirZoom = useCallback(
        (z: number) => setEstado((s) => limitar({ ...s, zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) })),
        [limitar],
    );

    useEffect(() => setEstado({ zoom: 1, x: 0, y: 0 }), [formatoId]);

    useEffect(() => {
        const el = palcoRef.current;
        if (!el) return;
        const roda = (e: WheelEvent) => {
            e.preventDefault();
            setEstado((s) =>
                limitar({ ...s, zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, s.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))) }),
            );
        };
        el.addEventListener('wheel', roda, { passive: false });
        return () => el.removeEventListener('wheel', roda);
    }, [limitar]);

    const aoPressionar = (e: PointerEvent) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        arrasteRef.current = { px: e.clientX, py: e.clientY, x: estado.x, y: estado.y };
        setArrastando(true);
    };

    const aoMover = (e: PointerEvent) => {
        const a = arrasteRef.current;
        if (!a) return;
        setEstado((s) => limitar({ ...s, x: a.x + e.clientX - a.px, y: a.y + e.clientY - a.py }));
    };

    const aoSoltar = () => {
        arrasteRef.current = null;
        setArrastando(false);
    };

    const aoTeclar = (e: KeyboardEvent) => {
        const passo = e.shiftKey ? 10 : 2;
        const d: Record<string, [number, number]> = {
            ArrowLeft: [-passo, 0],
            ArrowRight: [passo, 0],
            ArrowUp: [0, -passo],
            ArrowDown: [0, passo],
        };
        if (d[e.key]) {
            e.preventDefault();
            setEstado((s) => limitar({ ...s, x: s.x + d[e.key][0], y: s.y + d[e.key][1] }));
        } else if (e.key === '+' || e.key === '=') {
            definirZoom(estado.zoom * 1.1);
        } else if (e.key === '-') {
            definirZoom(estado.zoom / 1.1);
        }
    };

    const preencher = () => {
        if (!natural) return;
        const cobrir = Math.max(quadro.w / natural.w, quadro.h / natural.h);
        setEstado({ zoom: cobrir / escalaBase, x: 0, y: 0 });
    };

    const confirmar = async () => {
        const img = imgRef.current;
        if (!img || !natural) return;
        setSalvando(true);
        try {
            const largura = formato.larguraSaida;
            const altura = Math.round(largura / formato.proporcao);
            const r = largura / quadro.w;
            const canvas = document.createElement('canvas');
            canvas.width = largura;
            canvas.height = altura;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('canvas');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(
                img,
                largura / 2 + (estado.x - imgW / 2) * r,
                altura / 2 + (estado.y - imgH / 2) * r,
                imgW * r,
                imgH * r,
            );
            const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
            if (!blob) throw new Error('blob');
            const nome = arquivo.name.replace(/\.[^.]+$/, '') || 'foto';
            await onConfirmar(new File([blob], `${nome}.png`, { type: 'image/png' }));
        } finally {
            setSalvando(false);
        }
    };

    const xadrez: CSSProperties = {
        backgroundColor: '#ffffff',
        backgroundImage:
            'linear-gradient(45deg, #eef2f7 25%, transparent 25%), linear-gradient(-45deg, #eef2f7 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #eef2f7 75%), linear-gradient(-45deg, transparent 75%, #eef2f7 75%)',
        backgroundSize: '16px 16px',
        backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
    };

    const percentual = Math.round(estado.zoom * 100);

    return createPortal(
        <div
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
            style={{ background: 'color-mix(in oklab, #000 55%, transparent)' }}
            role="dialog"
            aria-modal="true"
            aria-label={titulo}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !salvando) onCancelar();
            }}
        >
            <div
                className="w-full max-w-[34rem] rounded-lyra border p-5 sm:p-6"
                style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
            >
                <div className="mb-4 flex items-start justify-between gap-4">
                    <div>
                        <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--ink)' }}>
                            {titulo}
                        </h2>
                        <p className="mt-0.5 text-sm" style={{ color: 'var(--muted-foreground)' }}>
                            {descricao}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onCancelar}
                        disabled={salvando}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{ color: 'var(--muted-foreground)', border: '1px solid var(--line)' }}
                        aria-label="Fechar"
                    >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                            <path d="M3 3l8 8M11 3L3 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>

                {formatos.length > 1 && (
                    <div className="mb-4 inline-flex gap-1 rounded-lyra p-1" style={{ background: 'var(--card)' }}>
                        {formatos.map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setFormatoId(f.id)}
                                className="rounded-lyra px-3 py-1.5 text-sm font-medium"
                                style={{
                                    color: f.id === formatoId ? 'var(--copper)' : 'var(--muted-foreground)',
                                    background: f.id === formatoId ? 'color-mix(in oklab, var(--copper) 12%, transparent)' : 'transparent',
                                }}
                                aria-pressed={f.id === formatoId}
                            >
                                {f.rotulo}
                            </button>
                        ))}
                    </div>
                )}

                <div className="flex items-center justify-center rounded-lyra p-4" style={{ background: 'var(--card)' }}>
                    <div
                        ref={palcoRef}
                        tabIndex={0}
                        onPointerDown={aoPressionar}
                        onPointerMove={aoMover}
                        onPointerUp={aoSoltar}
                        onPointerCancel={aoSoltar}
                        onKeyDown={aoTeclar}
                        className={`relative touch-none overflow-hidden rounded-full outline-none ring-2 ring-[color:var(--copper)] ${arrastando ? 'cursor-grabbing' : 'cursor-grab'}`}
                        style={{ width: quadro.w, height: quadro.h, ...xadrez }}
                        aria-label="Área de enquadramento: arraste ou use as setas para mover"
                    >
                        {url && natural && (
                            <img
                                src={url}
                                alt=""
                                draggable={false}
                                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
                                style={{
                                    width: imgW,
                                    height: imgH,
                                    transform: `translate(calc(-50% + ${estado.x}px), calc(-50% + ${estado.y}px))`,
                                }}
                            />
                        )}
                        {!natural && (
                            <div className="absolute inset-0 animate-pulse" style={{ background: 'var(--line)' }} />
                        )}
                    </div>
                </div>

                <div className="mt-4 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => definirZoom(estado.zoom / 1.15)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg"
                        style={{ color: 'var(--ink)', border: '1px solid var(--line)' }}
                        aria-label="Diminuir zoom"
                    >
                        −
                    </button>
                    <input
                        type="range"
                        min={ZOOM_MIN}
                        max={ZOOM_MAX}
                        step={0.01}
                        value={estado.zoom}
                        onChange={(e) => definirZoom(Number(e.target.value))}
                        className="h-1.5 flex-1 cursor-pointer accent-[color:var(--copper)]"
                        aria-label="Zoom"
                    />
                    <button
                        type="button"
                        onClick={() => definirZoom(estado.zoom * 1.15)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg"
                        style={{ color: 'var(--ink)', border: '1px solid var(--line)' }}
                        aria-label="Aumentar zoom"
                    >
                        +
                    </button>
                    <span className="w-12 text-right text-xs tabular-nums" style={{ color: 'var(--muted-foreground)' }}>
                        {percentual}%
                    </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setEstado({ zoom: 1, x: 0, y: 0 })}
                        className="rounded-lyra border px-3 py-1.5 text-xs font-medium"
                        style={{ color: 'var(--muted-foreground)', borderColor: 'var(--line)' }}
                    >
                        Mostrar inteira
                    </button>
                    <button
                        type="button"
                        onClick={preencher}
                        className="rounded-lyra border px-3 py-1.5 text-xs font-medium"
                        style={{ color: 'var(--muted-foreground)', borderColor: 'var(--line)' }}
                    >
                        Preencher o quadro
                    </button>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancelar}
                        disabled={salvando}
                        className="rounded-lyra px-4 py-2 text-sm font-medium disabled:opacity-50"
                        style={{ color: 'var(--muted-foreground)' }}
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => void confirmar()}
                        disabled={salvando || !natural}
                        className="rounded-lyra px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
                        style={{ background: 'var(--copper)' }}
                    >
                        {salvando ? 'Preparando…' : rotuloSalvar}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
