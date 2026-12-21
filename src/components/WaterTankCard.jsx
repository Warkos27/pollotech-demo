import { useId } from 'react';
import { Droplets } from 'lucide-react';

const MAJOR_TICKS = [100, 75, 50, 25, 0];
const MINOR_TICKS = [87.5, 62.5, 37.5, 12.5];

const BUBBLES = [
  { cx: 66, r: 2.3, delay: '0s', dur: '3.9s' },
  { cx: 88, r: 1.7, delay: '1.1s', dur: '4.6s' },
  { cx: 109, r: 2.6, delay: '2.2s', dur: '4.1s' },
  { cx: 78, r: 1.4, delay: '2.8s', dur: '3.4s' },
  { cx: 118, r: 1.6, delay: '0.7s', dur: '4.9s' },
];

// Coordenadas de la cavidad interior del tanque dentro del viewBox 186x282
const CAVITY_TOP = 44;
const CAVITY_HEIGHT = 200;
const CAVITY_BOTTOM = CAVITY_TOP + CAVITY_HEIGHT; // 244

function MiniTankBadge({ color }) {
  return (
    <svg
      width="24"
      height="22"
      viewBox="0 0 24 22"
      fill="none"
      aria-hidden="true"
      className="shrink-0 opacity-90"
    >
      {/* Burbujas / ondas superiores */}
      <circle cx="9" cy="4.2" r="1" fill={color} opacity="0.7" />
      <circle cx="14.5" cy="2.6" r="1.2" fill={color} opacity="0.9" />
      <circle cx="18.5" cy="5" r="0.9" fill={color} opacity="0.6" />
      {/* Tanquecito compacto con líneas de nivel */}
      <rect x="2" y="8" width="20" height="12" rx="2.5" stroke={color} strokeWidth="1.5" />
      <rect x="3.5" y="12" width="17" height="6.5" rx="1.2" fill={color} opacity="0.45" />
      <line x1="7" y1="10.5" x2="7" y2="18.5" stroke={color} strokeWidth="0.9" opacity="0.6" />
      <line x1="12" y1="10.5" x2="12" y2="18.5" stroke={color} strokeWidth="0.9" opacity="0.6" />
      <line x1="17" y1="10.5" x2="17" y2="18.5" stroke={color} strokeWidth="0.9" opacity="0.6" />
    </svg>
  );
}

export default function WaterTankCard({
  waterCm,
  maxCm = 10,
  minAlertPct = 20,
  warnPct = 35,
  hasData = false,
  isSim = false,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `wt-clip-${uid}`;
  const frontGradId = `wt-front-${uid}`;
  const backGradId = `wt-back-${uid}`;
  const glassGradId = `wt-glass-${uid}`;

  const safeMax = maxCm > 0 ? maxCm : 10;
  const clampedCm = hasData && Number.isFinite(waterCm)
    ? Math.max(0, Math.min(safeMax, waterCm))
    : 0;
  const pct = hasData ? Math.round((clampedCm / safeMax) * 100) : 0;

  const isDanger = hasData && pct < minAlertPct;
  const isWarn = hasData && !isDanger && pct < warnPct;

  const accent = !hasData
    ? '#64748b'
    : isDanger
      ? '#ef4444'
      : isWarn
        ? '#ffcf5a'
        : pct >= 95
          ? '#54e5b1'
          : '#38bdf8';

  const waveLight = !hasData
    ? '#475569'
    : isDanger
      ? '#f87171'
      : isWarn
        ? '#fde047'
        : pct >= 95
          ? '#6ee7b7'
          : '#4ed7ff';

  const waveDeep = !hasData
    ? '#1e293b'
    : isDanger
      ? '#991b1b'
      : isWarn
        ? '#b45309'
        : pct >= 95
          ? '#047857'
          : '#0369a1';

  const softColor = !hasData
    ? 'rgba(100,116,139,0.12)'
    : isDanger
      ? 'rgba(239,68,68,0.16)'
      : isWarn
        ? 'rgba(255,207,90,0.15)'
        : pct >= 95
          ? 'rgba(84,229,177,0.15)'
          : 'rgba(56,189,248,0.16)';

  const statusText = !hasData
    ? 'Esperando sensor'
    : isDanger
      ? 'Crítico · llenar'
      : isWarn
        ? 'Nivel bajo'
        : pct >= 95
          ? 'Tanque lleno'
          : 'Normal';

  const surfaceY = CAVITY_BOTTOM - (pct / 100) * CAVITY_HEIGHT;
  const minLineY = CAVITY_BOTTOM - (minAlertPct / 100) * CAVITY_HEIGHT;
  const minCm = (minAlertPct / 100) * safeMax;

  return (
    <article
      aria-label="Nivel de agua"
      className={`group relative flex h-full min-h-[410px] flex-col overflow-hidden rounded-2xl border bg-[#101b2d]/90 p-5 shadow-2xl transition duration-300 ${
        isDanger
          ? 'border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.16)]'
          : 'border-white/[.08] hover:border-white/[.18]'
      }`}
    >
      <div className="absolute inset-x-0 top-0 h-px opacity-75" style={{ backgroundColor: accent }} />
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl transition duration-500 group-hover:scale-125"
        style={{ backgroundColor: softColor }}
      />

      {/* Encabezado basado en los marcadores de referencia */}
      <div className="relative flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10"
            style={{ color: accent, backgroundColor: softColor }}
          >
            <Droplets size={19} strokeWidth={1.9} className={isDanger ? 'animate-pulse' : ''} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {isSim && (
                <span className="rounded border border-[#4ed7ff]/30 bg-[#4ed7ff]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#4ed7ff]">
                  SIM
                </span>
              )}
              {!hasData && (
                <span className="rounded border border-slate-600/40 bg-slate-700/30 px-1.5 py-0.5 text-[9px] font-bold text-slate-400">
                  ESPERANDO
                </span>
              )}
              {isDanger && (
                <span className="rounded border border-red-500/30 bg-red-500/20 px-1.5 py-0.5 text-[9px] font-bold text-red-400 animate-pulse">
                  ALERTA
                </span>
              )}
            </div>
            <h2 className="mt-0.5 text-sm font-medium text-slate-200">Nivel de agua</h2>
          </div>
        </div>
        <MiniTankBadge color={accent} />
      </div>

      {/* Lectura principal: XX% (X.X cm) */}
      <div className="relative mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span
          className={`font-display text-4xl font-semibold tracking-tight ${
            !hasData ? 'text-slate-500' : ''
          }`}
          style={hasData ? { color: accent } : undefined}
        >
          {hasData ? `${pct}%` : '—'}
        </span>
        <span
          className={`font-display text-base font-medium ${
            !hasData ? 'text-slate-600' : 'text-slate-300'
          }`}
        >
          {hasData ? `(${clampedCm.toFixed(1)} cm)` : '(— cm)'}
        </span>
      </div>

      {/* Tanquecito vertical animado SVG */}
      <div className="relative my-3 flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 186 282"
          className="h-full max-h-[290px] w-full max-w-[205px]"
          role="img"
          aria-label={hasData ? `Tanque de agua al ${pct}%, ${clampedCm.toFixed(1)} cm` : 'Tanque sin señal'}
        >
          <defs>
            <linearGradient id={frontGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={waveLight} stopOpacity="0.92" />
              <stop offset="35%" stopColor={accent} stopOpacity="0.88" />
              <stop offset="100%" stopColor={waveDeep} stopOpacity="0.96" />
            </linearGradient>

            <linearGradient id={backGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.48" />
              <stop offset="100%" stopColor={waveDeep} stopOpacity="0.65" />
            </linearGradient>

            <linearGradient id={glassGradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
              <stop offset="30%" stopColor="#ffffff" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <clipPath id={clipId}>
              <rect x="52" y={CAVITY_TOP} width="80" height={CAVITY_HEIGHT} rx="12" />
            </clipPath>
          </defs>

          {/* Tapa / módulo ultrasónico HC-SR04 simbólico */}
          <rect
            x="72"
            y="14"
            width="40"
            height="14"
            rx="4"
            fill="#162238"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.3"
          />
          <circle cx="83" cy="21" r="3.2" fill="#0b1526" stroke={hasData ? accent : '#475569'} strokeWidth="1.2" />
          <circle cx="101" cy="21" r="3.2" fill="#0b1526" stroke={hasData ? accent : '#475569'} strokeWidth="1.2" />
          {/* Cuello del tanque */}
          <rect
            x="76"
            y="28"
            width="32"
            height="12"
            rx="2"
            fill="#0b1526"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.4"
          />

          {/* Pulsos sutiles de lectura ultrasónica cuando hay señal */}
          {hasData && pct < 92 && (
            <g className="water-sonar">
              <path d="M84 48 Q92 52 100 48" stroke={accent} strokeWidth="1.1" fill="none" strokeLinecap="round" />
            </g>
          )}

          {/* Fondo interior del tanque */}
          <rect
            x="48"
            y="40"
            width="88"
            height="208"
            rx="16"
            fill="rgba(7,14,27,0.85)"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="2"
          />

          {/* Base / soporte del tanque */}
          <rect x="44" y="248" width="96" height="8" rx="4" fill="rgba(255,255,255,0.08)" />

          {/* Contenido líquido recortado dentro de la cavidad */}
          <g clipPath={`url(#${clipId})`}>
            {hasData && pct > 0 && (
              <g
                style={{
                  transform: `translateY(${surfaceY}px)`,
                  transition: 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* Ola trasera (movimiento inverso más lento) */}
                <path
                  className="water-wave-back"
                  d="M -28 2 Q -8 7 12 2 T 52 2 T 92 2 T 132 2 L 132 230 L -28 230 Z"
                  fill={`url(#${backGradId})`}
                />

                {/* Ola delantera con brillo */}
                <path
                  className="water-wave-front"
                  d="M 52 0 Q 72 -5 92 0 T 132 0 T 172 0 T 212 0 L 212 230 L 52 230 Z"
                  fill={`url(#${frontGradId})`}
                />

                {/* Cresta luminosa en la superficie */}
                <path
                  className="water-wave-front"
                  d="M 52 0 Q 72 -5 92 0 T 132 0 T 172 0 T 212 0"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeOpacity="0.6"
                  strokeWidth="1.4"
                />

                {/* Burbujas subiendo desde el fondo */}
                {BUBBLES.map((b, idx) => (
                  <circle
                    key={idx}
                    className="water-bubble"
                    cx={b.cx}
                    cy={Math.min(180, Math.max(26, CAVITY_BOTTOM - surfaceY - 12))}
                    r={b.r}
                    fill="#e0f2fe"
                    style={{ animationDelay: b.delay, animationDuration: b.dur }}
                  />
                ))}
              </g>
            )}

            {/* Línea guía del mínimo de alerta (20%) */}
            <line
              x1="52"
              y1={minLineY}
              x2="132"
              y2={minLineY}
              stroke="#ef4444"
              strokeOpacity={isDanger ? 0.85 : 0.4}
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />

            {/* Reflejo de vidrio vertical en el costado izquierdo */}
            <rect x="52" y={CAVITY_TOP} width="24" height={CAVITY_HEIGHT} fill={`url(#${glassGradId})`} />
          </g>

          {/* Etiqueta MÍN en el costado izquierdo */}
          <text
            x="41"
            y={minLineY + 3}
            textAnchor="end"
            fontSize="8.5"
            fontWeight="700"
            fill={isDanger ? '#f87171' : '#64748b'}
          >
            MIN
          </text>

          {/* Flecha indicadora móvil del nivel actual */}
          {hasData && (
            <g
              style={{
                transform: `translateY(${surfaceY}px)`,
                transition: 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <polygon points="45,0 37,-4 37,4" fill={accent} />
            </g>
          )}

          {/* Regla graduada a la derecha */}
          <g>
            {MINOR_TICKS.map((t) => {
              const y = CAVITY_BOTTOM - (t / 100) * CAVITY_HEIGHT;
              return (
                <line
                  key={t}
                  x1="140"
                  y1={y}
                  x2="145"
                  y2={y}
                  stroke="rgba(148,163,184,0.35)"
                  strokeWidth="1"
                />
              );
            })}
            {MAJOR_TICKS.map((t) => {
              const y = CAVITY_BOTTOM - (t / 100) * CAVITY_HEIGHT;
              const isMinBand = t === 0;
              return (
                <g key={t}>
                  <line
                    x1="140"
                    y1={y}
                    x2="149"
                    y2={y}
                    stroke={isMinBand ? '#ef4444' : 'rgba(203,213,225,0.55)'}
                    strokeWidth="1.2"
                  />
                  <text
                    x="154"
                    y={y + 3.2}
                    fontSize="9.5"
                    fontWeight="600"
                    fill={isMinBand ? '#f87171' : '#94a3b8'}
                  >
                    {t}%
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Estado compacto + referencia de rango */}
      <div className="relative mt-auto space-y-2.5 border-t border-white/[.07] pt-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Estado</span>
          <span
            className="font-semibold"
            style={{ color: hasData ? accent : '#64748b' }}
          >
            {statusText}
          </span>
        </div>
        <div className="flex justify-between text-[10px] uppercase tracking-[.14em] text-slate-500">
          <span className={isDanger ? 'font-bold text-red-400' : ''}>
            mín {minAlertPct}% ({minCm.toFixed(1)} cm)
          </span>
          <span>máx {safeMax.toFixed(0)} cm</span>
        </div>
      </div>
    </article>
  );
}