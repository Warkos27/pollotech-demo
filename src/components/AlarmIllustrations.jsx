import { useId } from 'react';

/** Sirena baliza minimalista con ondas y destellos suaves */
export function SirenSpotSvg({ size = 48 }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="overflow-visible">
      <defs>
        <linearGradient id={`sr-dome-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff7d97" />
          <stop offset="55%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
        <linearGradient id={`sr-base-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>

      {/* Ondas radiales de sirena */}
      <circle cx="40" cy="36" r="21" fill="none" stroke="#f43f5e" strokeWidth="2.5" className="pt-ripple" />
      <circle cx="40" cy="36" r="21" fill="none" stroke="#fb7185" strokeWidth="2" className="pt-ripple-delay" />

      {/* Cuerpo animado */}
      <g className="pt-siren-wobble">
        {/* Rayos de luz */}
        <g className="pt-beacon-sweep" stroke="#fda4af" strokeWidth="3.2" strokeLinecap="round">
          <line x1="40" y1="10" x2="40" y2="4" />
          <line x1="16" y1="22" x2="10" y2="17" />
          <line x1="64" y1="22" x2="70" y2="17" />
          <line x1="12" y1="38" x2="6" y2="38" />
          <line x1="68" y1="38" x2="74" y2="38" />
        </g>

        {/* Domo */}
        <path
          d="M23 50 V34 C23 23.5 30.6 16 40 16 C49.4 16 57 23.5 57 34 V50 Z"
          fill={`url(#sr-dome-${uid})`}
          stroke="#fecdd3"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Brillo caricaturesco */}
        <path
          d="M30 43 V33 C30 27.5 33.4 24 38 23"
          fill="none"
          stroke="#fff1f2"
          strokeOpacity="0.72"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        {/* Ojos sutiles estilo mascota AWS/Google */}
        <circle cx="35" cy="38" r="2.2" fill="#4c0519" />
        <circle cx="45" cy="38" r="2.2" fill="#4c0519" />
        <circle cx="35.6" cy="37.2" r="0.8" fill="#ffffff" />
        <circle cx="45.6" cy="37.2" r="0.8" fill="#ffffff" />
        <path d="M37.5 43 Q40 41.2 42.5 43" fill="none" stroke="#4c0519" strokeWidth="1.8" strokeLinecap="round" />

        {/* Base redondeada */}
        <rect x="17" y="49" width="46" height="10" rx="5" fill={`url(#sr-base-${uid})`} stroke="#475569" strokeWidth="1.4" />
        <rect x="22" y="59" width="36" height="5" rx="2.5" fill="#0f172a" />
      </g>
    </svg>
  );
}

/** Termómetro redondeado con ondas de calor o copos de frío */
export function ThermalSpotSvg({ cold = false, size = 48 }) {
  const uid = useId().replace(/:/g, '');
  const topColor = cold ? '#38bdf8' : '#fb923c';
  const botColor = cold ? '#0284c7' : '#ef4444';
  const glow = cold ? '#7dd3fc' : '#fde047';

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="overflow-visible">
      <defs>
        <linearGradient id={`th-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={topColor} />
          <stop offset="100%" stopColor={botColor} />
        </linearGradient>
      </defs>

      <g className="pt-float">
        {/* Ondas flotantes / copos */}
        {cold ? (
          <>
            <circle cx="20" cy="24" r="3" fill="#bae6fd" className="pt-twinkle" />
            <circle cx="62" cy="28" r="2.5" fill="#7dd3fc" className="pt-twinkle-delay" />
            <path d="M58 14 L62 18 M62 14 L58 18" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" className="pt-twinkle" />
          </>
        ) : (
          <>
            <path d="M21 30 Q18 24 22 18" fill="none" stroke="#fdba74" strokeWidth="2.6" strokeLinecap="round" className="pt-heat-wave" />
            <path d="M59 32 Q62 25 58 19" fill="none" stroke="#fca5a5" strokeWidth="2.6" strokeLinecap="round" className="pt-heat-wave-2" />
            <path d="M52 21 Q55 16 52 12" fill="none" stroke={glow} strokeWidth="2.2" strokeLinecap="round" className="pt-heat-wave" />
          </>
        )}

        {/* Tubo del termómetro */}
        <rect x="31" y="12" width="18" height="44" rx="9" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
        {/* Bulbo inferior */}
        <circle cx="40" cy="56" r="14" fill="#1e293b" stroke="#64748b" strokeWidth="2" />

        {/* Líquido */}
        <rect x="36" y={cold ? 38 : 20} width="8" height={cold ? 18 : 36} rx="4" fill={`url(#th-fill-${uid})`} />
        <circle cx="40" cy="56" r="9.5" fill={`url(#th-fill-${uid})`} />
        <circle cx="37" cy="53" r="2.4" fill="#ffffff" fillOpacity="0.65" />

        {/* Marcas laterales */}
        <g stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" opacity="0.65">
          <line x1="53" y1="22" x2="57" y2="22" />
          <line x1="53" y1="30" x2="56" y2="30" />
          <line x1="53" y1="38" x2="57" y2="38" />
        </g>
      </g>
    </svg>
  );
}

/** Nube de gases NH₃ / CO₂ con desplazamiento suave */
export function GasCloudSpotSvg({ critical = false, size = 48 }) {
  const uid = useId().replace(/:/g, '');
  const c1 = critical ? '#fb7185' : '#fcd34d';
  const c2 = critical ? '#be123c' : '#d97706';

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="overflow-visible">
      <defs>
        <linearGradient id={`gs-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </linearGradient>
      </defs>

      <g className="pt-cloud-drift">
        {/* Nube trasera */}
        <path
          d="M25 56 H57 C64 56 69 51 69 44 C69 38 64.5 33 58.5 32.5 C56.5 24 49 18 40 18 C30.5 18 22.8 25 22 34 C15.8 34.8 11 40 11 46 C11 51.5 15.5 56 21 56 Z"
          fill={`url(#gs-grad-${uid})`}
          stroke="#fef3c7"
          strokeOpacity="0.4"
          strokeWidth="1.5"
        />
        {/* Brillo */}
        <path d="M27 31 C29 25.5 34 22.5 39 22.5" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />

        {/* Carita minimalista */}
        <circle cx="34" cy="40" r="2.2" fill="#451a03" />
        <circle cx="46" cy="40" r="2.2" fill="#451a03" />
        <path d={critical ? 'M36 48 Q40 44.5 44 48' : 'M36 46.5 Q40 48.5 44 46.5'} fill="none" stroke="#451a03" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Partículas flotando arriba */}
      <circle cx="24" cy="18" r="2.8" fill={c1} opacity="0.8" className="pt-heat-wave" />
      <circle cx="57" cy="15" r="2.2" fill={c1} opacity="0.7" className="pt-heat-wave-2" />
    </svg>
  );
}

/** Gota de agua glossy con ondas */
export function WaterDropSpotSvg({ critical = false, size = 48 }) {
  const uid = useId().replace(/:/g, '');
  const c1 = critical ? '#fb7185' : '#7dd3fc';
  const c2 = critical ? '#e11d48' : '#0284c7';

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="overflow-visible">
      <defs>
        <linearGradient id={`wt-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </linearGradient>
      </defs>

      {/* Onda base */}
      <ellipse cx="40" cy="64" rx="20" ry="5" fill="none" stroke={c1} strokeWidth="2" opacity="0.55" className="pt-ripple" />

      <g className="pt-drop-bounce">
        <path
          d="M40 13 C40 13 60 36 60 49 C60 60 51 67 40 67 C29 67 20 60 20 49 C20 36 40 13 40 13 Z"
          fill={`url(#wt-grad-${uid})`}
          stroke="#e0f2fe"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <path d="M31 46 C30.5 39 34 33 38 28" fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="35" cy="49" r="2.1" fill="#082f49" />
        <circle cx="45" cy="49" r="2.1" fill="#082f49" />
        <path d={critical ? 'M36 56 Q40 53 44 56' : 'M36 54.5 Q40 57.5 44 54.5'} fill="none" stroke="#082f49" strokeWidth="1.9" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Ventilador industrial redondeado con chispas cuando hay falla */
export function FanFaultSpotSvg({ fault = true, size = 48 }) {
  const uid = useId().replace(/:/g, '');
  const ring = fault ? '#f43f5e' : '#38bdf8';

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="overflow-visible">
      <defs>
        <linearGradient id={`fn-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>

      <rect x="11" y="11" width="58" height="58" rx="18" fill={`url(#fn-bg-${uid})`} stroke={ring} strokeWidth="2.5" strokeOpacity="0.8" />

      <g className={fault ? 'pt-fan-stutter' : 'pt-fan-spin'}>
        <path d="M40 40 C35 28 38 19 46 21 C52 23 50 34 40 40 Z" fill={ring} opacity="0.9" />
        <path d="M40 40 C52 35 61 38 59 46 C57 52 46 50 40 40 Z" fill={ring} opacity="0.8" />
        <path d="M40 40 C45 52 42 61 34 59 C28 57 30 46 40 40 Z" fill={ring} opacity="0.9" />
        <path d="M40 40 C28 45 19 42 21 34 C23 28 34 30 40 40 Z" fill={ring} opacity="0.8" />
        <circle cx="40" cy="40" r="7" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
      </g>

      {fault && (
        <g className="pt-spark">
          <path d="M62 12 L58 21 H64 L59 31" fill="none" stroke="#fde047" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

/** Tolva redondeada con granos dorados */
export function FeederSpotSvg({ size = 48 }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="overflow-visible">
      <defs>
        <linearGradient id={`fd-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <g className="pt-float">
        <path
          d="M22 18 H58 L52 48 H28 Z"
          fill="#1e293b"
          stroke="#fbbf24"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M27 32 H53 L50 47 H30 Z" fill={`url(#fd-grad-${uid})`} />
        <rect x="18" y="13" width="44" height="7" rx="3.5" fill="#fbbf24" />
        <circle cx="34" cy="57" r="3" fill="#fcd34d" className="pt-heat-wave" />
        <circle cx="46" cy="58" r="2.6" fill="#f59e0b" className="pt-heat-wave-2" />
        <circle cx="40" cy="64" r="3" fill="#fbbf24" className="pt-twinkle" />
      </g>
    </svg>
  );
}

/** Campana amigable con badge de alerta */
export function BellSpotSvg({ severity = 'alerta', size = 48 }) {
  const isCrit = severity === 'critica';
  const fill = isCrit ? '#f43f5e' : severity === 'informativa' ? '#38bdf8' : '#fbbf24';
  const stroke = isCrit ? '#fecdd3' : severity === 'informativa' ? '#bae6fd' : '#fef3c7';

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="overflow-visible">
      <g className="pt-bell-ring">
        <path
          d="M40 16 C28 16 21 25 21 37 V49 L15 56 H65 L59 49 V37 C59 25 52 16 40 16 Z"
          fill={fill}
          stroke={stroke}
          strokeOpacity="0.45"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="40" cy="61" r="6" fill={fill} opacity="0.85" />
        <path d="M30 28 C32 23 36 21 40 21" fill="none" stroke="#fff" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="59" cy="21" r="8" fill="#0f172a" stroke={fill} strokeWidth="2.5" />
      <text x="59" y="25" textAnchor="middle" fill={stroke} fontSize="11" fontWeight="800">!</text>
    </svg>
  );
}

/** Escudo flotante con pollito tranquilo cuando todo está bajo control */
export function AllClearHeroSvg({ size = 126 }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} className="overflow-visible">
      <defs>
        <linearGradient id={`ok-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id={`ok-chick-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      <circle cx="70" cy="70" r="52" fill={`url(#ok-bg-${uid})`} stroke="#54e5b1" strokeOpacity="0.25" strokeWidth="1.5" />
      <circle cx="70" cy="70" r="42" fill="none" stroke="#54e5b1" strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="6 6" />

      {/* Estrellitas flotantes */}
      <path d="M24 38 L27 44 L33 47 L27 50 L24 56 L21 50 L15 47 L21 44 Z" fill="#54e5b1" className="pt-twinkle" />
      <circle cx="115" cy="40" r="4" fill="#fde047" className="pt-twinkle-delay" />
      <circle cx="109" cy="96" r="3" fill="#4ed7ff" className="pt-twinkle" />

      {/* Pollito minimalista flotando */}
      <g className="pt-float">
        {/* Cresta */}
        <path d="M62 42 C62 34 70 33 71 40 C75 34 83 38 78 44 Z" fill="#fb923c" />
        {/* Cuerpo */}
        <circle cx="70" cy="71" r="28" fill={`url(#ok-chick-${uid})`} stroke="#fef9c3" strokeOpacity="0.6" strokeWidth="2" />
        {/* Ala */}
        <path d="M47 72 C42 75 43 85 52 84" fill="#f59e0b" />
        <path d="M93 72 C98 75 97 85 88 84" fill="#f59e0b" />
        {/* Ojos felices */}
        <path d="M56 67 Q60 63 64 67" fill="none" stroke="#451a03" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M76 67 Q80 63 84 67" fill="none" stroke="#451a03" strokeWidth="2.8" strokeLinecap="round" />
        {/* Rubor */}
        <ellipse cx="53" cy="74" rx="4" ry="2.2" fill="#fb7185" opacity="0.45" />
        <ellipse cx="87" cy="74" rx="4" ry="2.2" fill="#fb7185" opacity="0.45" />
        {/* Pico */}
        <path d="M65 72 L75 72 L70 80 Z" fill="#ea580c" stroke="#fed7aa" strokeWidth="1" strokeLinejoin="round" />
      </g>

      {/* Insignia check verde */}
      <g className="pt-float" style={{ animationDelay: '0.5s' }}>
        <circle cx="96" cy="96" r="14" fill="#0b1526" stroke="#54e5b1" strokeWidth="2.5" />
        <path d="M89.5 96 L94 100.5 L103 91.5" fill="none" stroke="#54e5b1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Hero del encabezado: cambia automáticamente según el estado general del galpón */
export function SirenHeroIllustration({ critCount, warnCount, pendingCount }) {
  if (critCount > 0) {
    return (
      <div className="relative flex h-[96px] w-[96px] items-center justify-center rounded-3xl border border-rose-500/35 bg-rose-500/10 shadow-[0_0_40px_rgba(244,63,94,0.28)]">
        <SirenSpotSvg size={74} />
      </div>
    );
  }
  if (warnCount > 0 || pendingCount > 0) {
    return (
      <div className="relative flex h-[96px] w-[96px] items-center justify-center rounded-3xl border border-amber-400/35 bg-amber-400/10 shadow-[0_0_36px_rgba(245,158,11,0.22)]">
        <BellSpotSvg severity="alerta" size={68} />
      </div>
    );
  }
  return (
    <div className="relative flex h-[96px] w-[96px] items-center justify-center rounded-3xl border border-[#54e5b1]/30 bg-[#54e5b1]/10 shadow-[0_0_36px_rgba(84,229,177,0.18)]">
      <AllClearHeroSvg size={82} />
    </div>
  );
}

/** Selector de ilustración compacta según tipo de alarma */
export function AlarmCardSpotIcon({ iconType, severity, size = 50 }) {
  switch (iconType) {
    case 'siren':
      return <SirenSpotSvg size={size} />;
    case 'heat':
      return <ThermalSpotSvg cold={false} size={size} />;
    case 'cold':
      return <ThermalSpotSvg cold size={size} />;
    case 'gas':
      return <GasCloudSpotSvg critical={severity === 'critica'} size={size} />;
    case 'water':
      return <WaterDropSpotSvg critical={severity === 'critica'} size={size} />;
    case 'fan':
      return <FanFaultSpotSvg fault={severity !== 'informativa'} size={size} />;
    case 'food':
      return <FeederSpotSvg size={size} />;
    default:
      return <BellSpotSvg severity={severity} size={size} />;
  }
}

/** Anillo SVG de cuenta regresiva para retardos anti-falsas alarmas */
export function DebounceRing({ progress, remainSec, color = '#a78bfa' }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
      <svg viewBox="0 0 42 42" className="h-11 w-11 -rotate-90">
        <circle cx="21" cy="21" r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="3.5" />
        <circle
          cx="21"
          cy="21"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          style={{ transition: 'stroke-dashoffset 0.35s linear' }}
        />
      </svg>
      <span className="absolute font-display text-[10px] font-bold text-white">{remainSec}s</span>
    </div>
  );
}