import { useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  Home,
  Layers,
  Plus,
  Scale,
  Search,
  Skull,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';

const DAILY_STORAGE_KEY = 'pollotech_registros_diarios_v1';
const CYCLE_DAYS = 42;

const LOTS_ANIMATIONS_CSS = `
@keyframes ptChickenBob {
  0%, 100% { transform: translateY(0px) scaleY(1); }
  50% { transform: translateY(-2.6px) scaleY(1.022); }
}
@keyframes ptChickenShadow {
  0%, 100% { transform: scaleX(1); opacity: 0.45; }
  50% { transform: scaleX(0.92); opacity: 0.32; }
}
@keyframes ptWingIdle {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(-4deg); }
}
@keyframes ptWingFlutter {
  0%, 100% { transform: rotate(0deg) translateY(0px); }
  20% { transform: rotate(-22deg) translateY(-3px); }
  40% { transform: rotate(6deg) translateY(1px); }
  60% { transform: rotate(-20deg) translateY(-2px); }
  80% { transform: rotate(4deg) translateY(0px); }
}
@keyframes ptTailWag {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(4deg); }
}
@keyframes ptWattleSway {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(6deg); }
}
@keyframes ptEyeBlink {
  0%, 91%, 97%, 100% { transform: scaleY(0); }
  94% { transform: scaleY(1); }
}
@keyframes ptCardHop {
  0%, 100% { transform: translateY(0px); }
  30% { transform: translateY(-7px); }
  60% { transform: translateY(0px); }
  80% { transform: translateY(-3px); }
}
.pt-chicken-bob {
  animation: ptChickenBob 2.8s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center bottom;
}
.pt-chicken-hop {
  animation: ptCardHop 0.72s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
}
.pt-chicken-shadow {
  animation: ptChickenShadow 2.8s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}
.pt-wing-idle {
  animation: ptWingIdle 2.9s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: 85% 15%;
}
.group:hover .pt-wing-idle,
.pt-wing-flutter {
  animation: ptWingFlutter 0.68s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: 85% 15%;
}
.pt-tail-wag {
  animation: ptTailWag 3.1s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: 90% 85%;
}
.pt-wattle-sway {
  animation: ptWattleSway 2.4s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: top center;
}
.pt-eye-blink {
  animation: ptEyeBlink 4.6s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}
`;

const BREED_PROFILES = [
  {
    id: 'ross308',
    name: 'Ross 308',
    colorLabel: 'Blanco puro',
    origin: 'Aviagen',
    purpose: 'Engorde comercial',
    targetWeight42G: 2920,
    keywords: ['ross', 'arbor'],
    accent: '#4ed7ff',
    glow: 'rgba(78,215,255,0.22)',
    bodyLight: '#ffffff',
    bodyMid: '#e8eef5',
    bodyDark: '#b8c5d6',
    wingLight: '#f8fafc',
    wingDark: '#cbd5e1',
    wingStroke: '#94a3b8',
    tailStart: '#f8fafc',
    tailEnd: '#94a3b8',
    beakLight: '#fde047',
    beakDark: '#d97706',
    legColor: '#f59e0b',
    legDark: '#d97706',
    earColor: '#fecdd3',
    combLight: '#ff6b7a',
    combDark: '#b91c1c',
    eyelid: '#dde6f0',
    rimLight: 'rgba(255,255,255,0.75)',
    sheen: 'rgba(255,255,255,0.18)',
  },
  {
    id: 'cobb500',
    name: 'Cobb 500',
    colorLabel: 'Blanco crema',
    origin: 'Cobb-Vantress',
    purpose: 'Alta conversión',
    targetWeight42G: 2980,
    keywords: ['cobb', 'crema', 'amarill'],
    accent: '#ffcf5a',
    glow: 'rgba(255,207,90,0.22)',
    bodyLight: '#fffef5',
    bodyMid: '#fdf1d2',
    bodyDark: '#d9c398',
    wingLight: '#fef9e7',
    wingDark: '#e7d2a7',
    wingStroke: '#b89f6d',
    tailStart: '#fffbeb',
    tailEnd: '#d4bd91',
    beakLight: '#fbbf24',
    beakDark: '#b45309',
    legColor: '#f59e0b',
    legDark: '#b45309',
    earColor: '#fde68a',
    combLight: '#ff5c6c',
    combDark: '#b91c1c',
    eyelid: '#f7ebd0',
    rimLight: 'rgba(255,251,235,0.8)',
    sheen: 'rgba(255,207,90,0.16)',
  },
  {
    id: 'hubbard',
    name: 'Hubbard',
    colorLabel: 'Blanco perla / gris',
    origin: 'Hubbard Breeders',
    purpose: 'Eficiencia / rusticidad',
    targetWeight42G: 2750,
    keywords: ['hubbard', 'perla', 'plata', 'gris'],
    accent: '#94a3b8',
    glow: 'rgba(148,163,184,0.24)',
    bodyLight: '#f8fafc',
    bodyMid: '#cbd5e1',
    bodyDark: '#64748b',
    wingLight: '#e2e8f0',
    wingDark: '#64748b',
    wingStroke: '#475569',
    tailStart: '#cbd5e1',
    tailEnd: '#334155',
    beakLight: '#fde047',
    beakDark: '#ca8a04',
    legColor: '#eab308',
    legDark: '#a16207',
    earColor: '#e2e8f0',
    combLight: '#f87171',
    combDark: '#991b1b',
    eyelid: '#cbd5e1',
    rimLight: 'rgba(241,245,249,0.65)',
    sheen: 'rgba(148,163,184,0.18)',
  },
  {
    id: 'criolla',
    name: 'Criolla Colorada',
    colorLabel: 'Rojizo / caoba',
    origin: 'Línea local / patio',
    purpose: 'Doble propósito',
    targetWeight42G: 1750,
    keywords: ['criolla', 'colorada', 'roja', 'campesina', 'patio', 'rhode'],
    accent: '#ff9f43',
    glow: 'rgba(255,159,67,0.24)',
    bodyLight: '#f97316',
    bodyMid: '#c2410c',
    bodyDark: '#5a1e07',
    wingLight: '#ea580c',
    wingDark: '#7c2d12',
    wingStroke: '#431407',
    tailStart: '#7c2d12',
    tailEnd: '#0f172a',
    beakLight: '#fbbf24',
    beakDark: '#b45309',
    legColor: '#eab308',
    legDark: '#a16207',
    earColor: '#fca5a5',
    combLight: '#ff4d5e',
    combDark: '#881337',
    eyelid: '#c2410c',
    rimLight: 'rgba(254,215,170,0.45)',
    sheen: 'rgba(255,159,67,0.18)',
  },
  {
    id: 'isabrown',
    name: 'Isa Brown',
    colorLabel: 'Canela / ámbar',
    origin: 'Hendrix Genetics',
    purpose: 'Postura / huevo marrón',
    targetWeight42G: 1620,
    keywords: ['isa', 'brown', 'lohmann', 'ponedora', 'marron', 'cafe', 'hy-line'],
    accent: '#f59e0b',
    glow: 'rgba(245,158,11,0.24)',
    bodyLight: '#fbbf24',
    bodyMid: '#d97706',
    bodyDark: '#78350f',
    wingLight: '#fef3c7',
    wingDark: '#b45309',
    wingStroke: '#78350f',
    tailStart: '#f59e0b',
    tailEnd: '#fef3c7',
    beakLight: '#fde047',
    beakDark: '#b45309',
    legColor: '#f59e0b',
    legDark: '#92400e',
    earColor: '#fef3c7',
    combLight: '#ff5c6c',
    combDark: '#991b1b',
    eyelid: '#d97706',
    rimLight: 'rgba(254,243,199,0.6)',
    sheen: 'rgba(251,191,36,0.18)',
  },
  {
    id: 'negra',
    name: 'Negra Australorp',
    colorLabel: 'Negro azulado',
    origin: 'Australorp / oscura',
    purpose: 'Doble propósito / rústica',
    targetWeight42G: 2050,
    keywords: ['negra', 'australorp', 'black', 'oscura', 'jersey', 'morada'],
    accent: '#54e5b1',
    glow: 'rgba(84,229,177,0.2)',
    bodyLight: '#475569',
    bodyMid: '#1e293b',
    bodyDark: '#020617',
    wingLight: '#0f766e',
    wingDark: '#0f172a',
    wingStroke: '#38bdf8',
    tailStart: '#0f766e',
    tailEnd: '#020617',
    beakLight: '#cbd5e1',
    beakDark: '#475569',
    legColor: '#64748b',
    legDark: '#334155',
    earColor: '#fb7185',
    combLight: '#ff4d5e',
    combDark: '#881337',
    eyelid: '#1e293b',
    rimLight: 'rgba(84,229,177,0.38)',
    sheen: 'rgba(78,215,255,0.16)',
  },
];

const STATUS_META = {
  activo: {
    label: 'En curso',
    pill: 'border-[#54e5b1]/35 bg-[#54e5b1]/10 text-[#54e5b1]',
    dot: 'bg-[#54e5b1]',
  },
  preparacion: {
    label: 'Preparación',
    pill: 'border-[#ffcf5a]/35 bg-[#ffcf5a]/10 text-[#ffcf5a]',
    dot: 'bg-[#ffcf5a]',
  },
  finalizado: {
    label: 'Finalizado',
    pill: 'border-slate-600/50 bg-slate-700/25 text-slate-300',
    dot: 'bg-slate-400',
  },
};

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getBreedProfile(raza = '') {
  const norm = normalizeText(raza);
  const match = BREED_PROFILES.find((b) =>
    b.keywords.some((kw) => norm.includes(kw))
  );
  return match || BREED_PROFILES[0];
}

function fallbackDiasEdad(fechaIngreso) {
  if (!fechaIngreso) return 0;
  const start = new Date(`${fechaIngreso}T12:00:00`).getTime();
  if (!Number.isFinite(start)) return 0;
  return Math.max(0, Math.floor((Date.now() - start) / 86400000));
}

function fallbackSemanaDesdeDias(dias) {
  if (dias <= 7) return 1;
  if (dias <= 14) return 2;
  if (dias <= 21) return 3;
  return 4;
}

function estimateHarvestDate(fechaIngreso) {
  if (!fechaIngreso) return '—';
  const start = new Date(`${fechaIngreso}T12:00:00`).getTime();
  if (!Number.isFinite(start)) return '—';
  const end = new Date(start + CYCLE_DAYS * 86400000);
  return end.toISOString().slice(0, 10);
}

function readLotQty(lot) {
  return Number(lot?.cantidadInicial ?? lot?.aves ?? lot?.cantidad ?? 0);
}

function suggestNextCode(lotes) {
  const year = new Date().getFullYear();
  let maxNum = 0;
  lotes.forEach((l) => {
    const match = String(l.codigo || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  });
  return `L-${year}-${String(maxNum + 1).padStart(2, '0')}`;
}

function readDailyRecordsMap() {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function ChickenBreedSvg({ breed, size = 156, flutter = false, showPedestal = true }) {
  const rawId = useId().replace(/:/g, '');
  const p = breed || BREED_PROFILES[0];

  const bodyGradId = `pt-body-${rawId}`;
  const wingGradId = `pt-wing-${rawId}`;
  const tailGradId = `pt-tail-${rawId}`;
  const combGradId = `pt-comb-${rawId}`;
  const beakGradId = `pt-beak-${rawId}`;
  const glowGradId = `pt-glow-${rawId}`;

  return (
    <svg
      viewBox="0 0 200 165"
      width={size}
      height={Math.round(size * 0.825)}
      className={`overflow-visible ${flutter ? 'pt-chicken-hop' : ''}`}
      fill="none"
      role="img"
      aria-label={`Ilustración animada raza ${p.name} (${p.colorLabel})`}
    >
      <defs>
        <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.accent} stopOpacity="0.34" />
          <stop offset="65%" stopColor={p.accent} stopOpacity="0.09" />
          <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={bodyGradId} cx="64%" cy="28%" r="72%">
          <stop offset="0%" stopColor={p.bodyLight} />
          <stop offset="56%" stopColor={p.bodyMid} />
          <stop offset="100%" stopColor={p.bodyDark} />
        </radialGradient>
        <linearGradient id={wingGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.wingLight} />
          <stop offset="100%" stopColor={p.wingDark} />
        </linearGradient>
        <linearGradient id={tailGradId} x1="100%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={p.tailStart} />
          <stop offset="100%" stopColor={p.tailEnd} />
        </linearGradient>
        <linearGradient id={combGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={p.combLight} />
          <stop offset="100%" stopColor={p.combDark} />
        </linearGradient>
        <linearGradient id={beakGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.beakLight} />
          <stop offset="100%" stopColor={p.beakDark} />
        </linearGradient>
      </defs>

      {/* Halo ambiental */}
      <ellipse cx="102" cy="86" rx="70" ry="56" fill={`url(#${glowGradId})`} />

      {/* Pedestal sutil */}
      {showPedestal && (
        <g>
          <ellipse
            cx="100"
            cy="143"
            rx="62"
            ry="11"
            fill="rgba(8,18,32,0.75)"
            stroke={p.accent}
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          <ellipse
            cx="100"
            cy="141"
            rx="46"
            ry="7"
            fill="none"
            stroke={p.accent}
            strokeOpacity="0.18"
            strokeWidth="1"
          />
        </g>
      )}

      {/* Sombra proyectada que responde a la respiración */}
      <ellipse cx="97" cy="140" rx="35" ry="6.5" fill="#020617" className="pt-chicken-shadow" />

      {/* Patas ancladas al suelo */}
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Pata trasera */}
        <path d="M 88 115 L 85 137" stroke={p.legDark} strokeWidth="4.4" />
        <path d="M 85 137 L 75 140 M 85 137 L 85 141.5 M 85 137 L 95 140" stroke={p.legDark} strokeWidth="3.2" />
        {/* Pata delantera */}
        <path d="M 103 115 L 103 137.5" stroke={p.legColor} strokeWidth="4.6" />
        <path d="M 103 137.5 L 93 141 M 103 137.5 L 104 142.5 M 103 137.5 L 115 141" stroke={p.legColor} strokeWidth="3.3" />
      </g>

      {/* Cuerpo animado con respiración suave */}
      <g className="pt-chicken-bob">
        {/* Cola en abanico */}
        <g transform="translate(60 92)">
          <g className="pt-tail-wag">
            <path
              d="M 0 0 C -18 -15, -28 -36, -17 -45 C -9 -39, -5 -21, 5 -5 Z"
              fill={`url(#${tailGradId})`}
            />
            <path
              d="M -2 6 C -25 -5, -37 -22, -30 -31 C -19 -26, -11 -13, 3 2 Z"
              fill={`url(#${tailGradId})`}
              opacity="0.92"
            />
            <path
              d="M -2 12 C -21 9, -35 -2, -32 -12 C -21 -10, -11 1, 3 10 Z"
              fill={`url(#${tailGradId})`}
              opacity="0.82"
            />
          </g>
        </g>

        {/* Muslos emplumados */}
        <ellipse cx="89" cy="116" rx="8.5" ry="9" fill={p.bodyDark} />
        <ellipse cx="103" cy="117" rx="9" ry="9.5" fill={p.bodyMid} />

        {/* Cresta */}
        <path
          d="M 108 45 C 106 34, 113 30, 118 37 C 120 26, 129 26, 129 36 C 134 30, 141 35, 136 44 C 129 47, 118 47, 108 45 Z"
          fill={`url(#${combGradId})`}
        />
        <circle cx="123.5" cy="32.5" r="1.4" fill="rgba(255,255,255,0.45)" />

        {/* Barbilla */}
        <g transform="translate(135 65)">
          <path
            className="pt-wattle-sway"
            d="M 0 0 C -3 6, -4 14, 2 15 C 8 15, 7 6, 3 0 Z"
            fill={`url(#${combGradId})`}
          />
        </g>

        {/* Pico superior e inferior */}
        <path d="M 139 51 Q 150 52 157 58 L 139 59 Z" fill={`url(#${beakGradId})`} />
        <path d="M 139 59 L 152 59 Q 146 64 139 63 Z" fill={p.beakDark} />

        {/* Silueta principal con sombreado volumétrico */}
        <path
          d="M 54 90 C 54 70, 74 68, 92 68 C 100 68, 102 52, 112 43 C 122 34, 138 39, 141 53 C 143 63, 139 71, 138 76 C 147 85, 146 105, 133 116 C 118 128, 86 129, 68 117 C 56 109, 51 100, 54 90 Z"
          fill={`url(#${bodyGradId})`}
        />

        {/* Luz de borde / volumen 3D */}
        <path
          d="M 113 46 C 122 38, 135 42, 138 53"
          stroke={p.rimLight}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 138 82 C 143 93, 141 106, 131 114"
          stroke={p.rimLight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        <ellipse cx="123" cy="96" rx="15" ry="18" fill={p.sheen} />

        {/* Collar de plumas */}
        <path
          d="M 105 71 Q 112 77 119 71 Q 126 78 134 72"
          stroke={p.wingStroke}
          strokeOpacity="0.28"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Lóbulo y mejilla */}
        <ellipse cx="118.5" cy="59.5" rx="3" ry="3.7" fill={p.earColor} opacity="0.88" />
        <ellipse cx="131" cy="59.5" rx="4.4" ry="2.4" fill="#fb7185" opacity="0.24" />

        {/* Ojo con brillo y parpadeo */}
        <circle cx="130" cy="51.5" r="4.1" fill="#0f172a" />
        <circle cx="131.5" cy="50" r="1.45" fill="#ffffff" />
        <circle cx="128.8" cy="52.8" r="0.7" fill="#ffffff" opacity="0.65" />
        <ellipse cx="130" cy="51.5" rx="4.5" ry="4.4" fill={p.eyelid} className="pt-eye-blink" />

        {/* Ala 3D en capas */}
        <g transform="translate(107 82)">
          <g className={flutter ? 'pt-wing-flutter' : 'pt-wing-idle'}>
            <path
              d="M 4 -2 C -12 -6, -34 2, -40 16 C -32 18, -28 24, -22 21 C -16 27, -10 24, -4 20 C 6 16, 12 6, 4 -2 Z"
              fill={`url(#${wingGradId})`}
              stroke={p.wingStroke}
              strokeOpacity="0.38"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M -6 6 C -15 9, -24 12, -31 13"
              stroke={p.wingStroke}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M 0 11 C -9 14, -17 17, -23 18"
              stroke={p.wingStroke}
              strokeOpacity="0.35"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M 2 2 C -8 0, -20 4, -28 9"
              stroke={p.rimLight}
              strokeOpacity="0.55"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}

function LotFormModal({ mode, lotes, initialLot, onClose, onSave }) {
  const isEdit = mode === 'edit' && Boolean(initialLot);
  const [form, setForm] = useState(() => ({
    codigo: isEdit ? initialLot.codigo || '' : suggestNextCode(lotes),
    raza: isEdit ? initialLot.raza || 'Ross 308' : 'Ross 308',
    fechaIngreso: isEdit
      ? initialLot.fechaIngreso || new Date().toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    cantidadInicial: isEdit ? String(readLotQty(initialLot) || 50) : '50',
    galpon: isEdit ? initialLot.galpon || 'Galpón 1' : 'Galpón 1',
    proveedor: isEdit ? initialLot.proveedor || '' : '',
    estado: isEdit ? initialLot.estado || 'activo' : 'activo',
    notas: isEdit ? initialLot.notas || '' : '',
  }));
  const [error, setError] = useState('');
  const [flutterPreview, setFlutterPreview] = useState(false);

  const previewBreed = useMemo(() => getBreedProfile(form.raza), [form.raza]);

  const handlePickPreset = (preset) => {
    setForm((f) => ({ ...f, raza: preset.name }));
    setFlutterPreview(true);
    setTimeout(() => setFlutterPreview(false), 740);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const codigo = form.codigo.trim();
    const raza = form.raza.trim();
    const qty = Math.floor(Number(form.cantidadInicial));

    if (!codigo) {
      setError('Ingresa un código identificador para el lote.');
      return;
    }
    if (!raza) {
      setError('Indica la raza o línea genética.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 1) {
      setError('La cantidad inicial de aves debe ser al menos 1.');
      return;
    }

    const savedLot = {
      ...(isEdit ? initialLot : {}),
      id: isEdit ? initialLot.id : `lote-${Date.now()}`,
      codigo,
      raza,
      fechaIngreso: form.fechaIngreso || new Date().toISOString().slice(0, 10),
      cantidadInicial: qty,
      aves: qty,
      ...(isEdit && 'cantidad' in initialLot ? { cantidad: qty } : {}),
      galpon: form.galpon.trim() || 'Galpón 1',
      proveedor: form.proveedor.trim(),
      estado: form.estado,
      notas: form.notas.trim(),
    };

    onSave(savedLot);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-700/60 bg-[#0b1627] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/80 bg-[#0b1627]/95 px-6 py-4 backdrop-blur-md">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-[#54e5b1]">
              {isEdit ? 'Editar registro' : 'Nuevo registro'}
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              {isEdit ? `Editar lote ${initialLot.codigo}` : 'Registrar nuevo lote'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-[#081220] text-slate-300 transition hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6 p-6 md:grid-cols-[240px_minmax(0,1fr)]">
          {/* Vista previa animada en vivo */}
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#081220]/90 p-5 text-center">
            <div className="w-full">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold"
                style={{
                  borderColor: `${previewBreed.accent}55`,
                  backgroundColor: `${previewBreed.accent}18`,
                  color: previewBreed.accent,
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: previewBreed.accent }} />
                {previewBreed.colorLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setFlutterPreview(true);
                setTimeout(() => setFlutterPreview(false), 740);
              }}
              className="group cursor-pointer focus:outline-none"
              title="Pulsa para ver animación"
            >
              <ChickenBreedSvg breed={previewBreed} size={172} flutter={flutterPreview} />
            </button>

            <div className="w-full space-y-1">
              <p className="font-display text-base font-bold text-white">{previewBreed.name}</p>
              <p className="text-[11px] text-slate-400">
                {previewBreed.origin} · {previewBreed.purpose}
              </p>
              <p className="font-mono text-[10px] text-slate-500">
                Ref. D42: ~{(previewBreed.targetWeight42G / 1000).toFixed(2)} kg
              </p>
            </div>
          </div>

          {/* Campos del formulario */}
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Selecciona raza / color
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BREED_PROFILES.map((preset) => {
                  const selected = previewBreed.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePickPreset(preset)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        selected
                          ? 'bg-white/10 text-white'
                          : 'border-slate-800 bg-[#081220] text-slate-300 hover:border-slate-600'
                      }`}
                      style={selected ? { borderColor: preset.accent } : undefined}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/25"
                        style={{ backgroundColor: preset.bodyMid }}
                      />
                      {preset.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-slate-300">
                <span>Código del lote *</span>
                <input
                  type="text"
                  value={form.codigo}
                  onChange={(e) => setForm((f) => ({ ...f, codigo: e.target.value }))}
                  placeholder="L-2026-02"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Raza / línea *</span>
                <input
                  type="text"
                  value={form.raza}
                  onChange={(e) => setForm((f) => ({ ...f, raza: e.target.value }))}
                  placeholder="Ross 308, Cobb 500, Criolla..."
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Fecha de ingreso *</span>
                <input
                  type="date"
                  value={form.fechaIngreso}
                  onChange={(e) => setForm((f) => ({ ...f, fechaIngreso: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Cantidad inicial (aves) *</span>
                <input
                  type="number"
                  min="1"
                  value={form.cantidadInicial}
                  onChange={(e) => setForm((f) => ({ ...f, cantidadInicial: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Galpón / módulo</span>
                <input
                  type="text"
                  value={form.galpon}
                  onChange={(e) => setForm((f) => ({ ...f, galpon: e.target.value }))}
                  placeholder="Galpón 1"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Estado del lote</span>
                <select
                  value={form.estado}
                  onChange={(e) => setForm((f) => ({ ...f, estado: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
                >
                  <option value="activo">En curso</option>
                  <option value="preparacion">Preparación</option>
                  <option value="finalizado">Finalizado</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs text-slate-300">
              <span>Proveedor / incubadora (opcional)</span>
              <input
                type="text"
                value={form.proveedor}
                onChange={(e) => setForm((f) => ({ ...f, proveedor: e.target.value }))}
                placeholder="Ej. Incubadora local"
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
              />
            </label>

            <label className="block space-y-1 text-xs text-slate-300">
              <span>Notas / observaciones</span>
              <textarea
                rows="2"
                value={form.notas}
                onChange={(e) => setForm((f) => ({ ...f, notas: e.target.value }))}
                placeholder="Vacunación inicial, temperatura de recepción, cama nueva..."
                className="w-full resize-none rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
              />
            </label>

            {error && (
              <p className="rounded-xl border border-[#ff5c6c]/40 bg-[#ff5c6c]/10 px-3 py-2 text-xs text-[#ff8a96]">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 bg-[#0c1829] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#54e5b1] px-5 py-2 text-xs font-bold text-[#042117] transition hover:bg-[#7aefca]"
              >
                {isEdit ? 'Guardar cambios' : 'Registrar lote'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function LotDetailModal({
  lotInfo,
  isActive,
  canDelete,
  rangos,
  onClose,
  onActivate,
  onEdit,
  onDelete,
  onOpenEvents,
}) {
  const [flutter, setFlutter] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!lotInfo) return null;
  const { lot, breed, qty, alive, bajas, mortalityPct, dias, semana, progressPct, avgWeightG, hasRecords } = lotInfo;
  const st = STATUS_META[lot.estado || 'activo'] || STATUS_META.activo;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-700/60 bg-[#0b1627] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/80 bg-[#0b1627]/95 px-6 py-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-bold text-white">{lot.codigo}</h2>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${st.pill}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
              {st.label}
            </span>
            {isActive && (
              <span className="rounded-full border border-[#4ed7ff]/40 bg-[#4ed7ff]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#4ed7ff]">
                ACTIVO EN TABLERO
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalles"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-[#081220] text-slate-300 transition hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-[290px_minmax(0,1fr)]">
          {/* Vitrina animada */}
          <div
            className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-800 p-5 text-center"
            style={{
              background: `radial-gradient(circle at 50% 42%, ${breed.glow}, rgba(8,18,32,0.95) 70%)`,
            }}
          >
            <span
              className="rounded-full border px-3 py-0.5 font-mono text-[10px] font-semibold"
              style={{
                borderColor: `${breed.accent}50`,
                backgroundColor: `${breed.accent}18`,
                color: breed.accent,
              }}
            >
              {breed.name} · {breed.colorLabel}
            </span>

            <ChickenBreedSvg breed={breed} size={220} flutter={flutter} />

            <button
              type="button"
              onClick={() => {
                setFlutter(true);
                setTimeout(() => setFlutter(false), 740);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/30 hover:bg-white/10"
            >
              <Sparkles size={13} style={{ color: breed.accent }} />
              Hacer aletear
            </button>

            <div className="w-full space-y-2 border-t border-slate-800/80 pt-3 text-left text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Progreso del ciclo</span>
                <span className="font-mono font-semibold text-white">Día {dias} / {CYCLE_DAYS}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%`, backgroundColor: breed.accent }}
                />
              </div>
              <div className="flex justify-between font-mono text-[10px] text-slate-500">
                <span>Ingreso: {lot.fechaIngreso || '—'}</span>
                <span>Cosecha est.: {estimateHarvestDate(lot.fechaIngreso)}</span>
              </div>
            </div>
          </div>

          {/* Ficha técnica */}
          <div className="flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Aves vivas</span>
                  <p className="mt-1 font-display text-xl font-bold text-white">{alive.toLocaleString()}</p>
                  <p className="font-mono text-[10px] text-slate-500">de {qty.toLocaleString()}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Mortalidad</span>
                  <p className={`mt-1 font-display text-xl font-bold ${mortalityPct > 4 ? 'text-[#ff5c6c]' : 'text-[#ffcf5a]'}`}>
                    {hasRecords ? `${mortalityPct.toFixed(1)}%` : '0.0%'}
                  </p>
                  <p className="font-mono text-[10px] text-slate-500">{bajas} bajas reg.</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Edad / Sem.</span>
                  <p className="mt-1 font-display text-xl font-bold text-[#4ed7ff]">D{dias}</p>
                  <p className="font-mono text-[10px] text-slate-500">Semana {semana}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Peso prom.</span>
                  <p className="mt-1 font-display text-xl font-bold text-[#54e5b1]">
                    {avgWeightG !== null ? `${avgWeightG.toLocaleString()}g` : '—'}
                  </p>
                  <p className="font-mono text-[10px] text-slate-500">
                    {avgWeightG !== null ? 'último reg.' : `meta D42 ${(breed.targetWeight42G / 1000).toFixed(2)}kg`}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 rounded-2xl border border-slate-800/80 bg-[#081220]/80 p-4 sm:grid-cols-2">
                <div className="text-xs">
                  <span className="text-slate-500">Raza / línea</span>
                  <p className="mt-0.5 font-semibold text-white">{lot.raza || breed.name}</p>
                </div>
                <div className="text-xs">
                  <span className="text-slate-500">Galpón / módulo</span>
                  <p className="mt-0.5 font-semibold text-white">{lot.galpon || 'Galpón 1'}</p>
                </div>
                <div className="text-xs">
                  <span className="text-slate-500">Origen / genética</span>
                  <p className="mt-0.5 font-semibold text-white">{breed.origin}</p>
                </div>
                <div className="text-xs">
                  <span className="text-slate-500">Proveedor</span>
                  <p className="mt-0.5 font-semibold text-white">{lot.proveedor || 'No registrado'}</p>
                </div>
                {lot.notas && (
                  <div className="text-xs sm:col-span-2">
                    <span className="text-slate-500">Notas</span>
                    <p className="mt-0.5 leading-relaxed text-slate-300">{lot.notas}</p>
                  </div>
                )}
              </div>

              {rangos && (
                <div className="rounded-2xl border border-slate-800/80 bg-[#081220]/80 p-4">
                  <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4ed7ff]">
                    Metas ambientales · Semana {semana}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 font-mono text-[11px] sm:grid-cols-4">
                    <div className="rounded-lg bg-[#0d1a2e] px-2.5 py-2">
                      <span className="text-[10px] text-slate-400">Temp.</span>
                      <p className="font-bold text-[#54e5b1]">{rangos.temperatura[0]}–{rangos.temperatura[1]} °C</p>
                    </div>
                    <div className="rounded-lg bg-[#0d1a2e] px-2.5 py-2">
                      <span className="text-[10px] text-slate-400">Humedad</span>
                      <p className="font-bold text-[#4ed7ff]">{rangos.humedad[0]}–{rangos.humedad[1]}%</p>
                    </div>
                    <div className="rounded-lg bg-[#0d1a2e] px-2.5 py-2">
                      <span className="text-[10px] text-slate-400">NH₃ máx.</span>
                      <p className="font-bold text-[#ffcf5a]">&le; {rangos.amoniaco[1]} ppm</p>
                    </div>
                    <div className="rounded-lg bg-[#0d1a2e] px-2.5 py-2">
                      <span className="text-[10px] text-slate-400">CO₂ máx.</span>
                      <p className="font-bold text-[#bd8cff]">&le; {rangos.calidad_aire[1]} ppm</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4">
              <div className="flex flex-wrap gap-2">
                {!isActive && (
                  <button
                    type="button"
                    onClick={() => onActivate(lot.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#54e5b1] px-4 py-2 text-xs font-bold text-[#042117] transition hover:bg-[#7aefca]"
                  >
                    <CheckCircle2 size={14} />
                    Activar en tablero
                  </button>
                )}
                {onOpenEvents && (
                  <button
                    type="button"
                    onClick={() => onOpenEvents(lot.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#4ed7ff]/40 bg-[#0e2942] px-3.5 py-2 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#133657]"
                  >
                    <ClipboardList size={14} />
                    Indicadores y $
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(lot)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0c1829] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                >
                  <Edit3 size={14} />
                  Editar
                </button>
              </div>

              {canDelete ? (
                confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDelete(lot.id)}
                      className="rounded-xl bg-[#ff5c6c] px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-500"
                    >
                      Confirmar borrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-xl border border-slate-700 px-2.5 py-2 text-xs text-slate-300"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-[#ff5c6c]/50 hover:text-[#ff8a96]"
                  >
                    <Trash2 size={13} />
                    Eliminar
                  </button>
                )
              ) : (
                <span className="font-mono text-[10px] text-slate-500">Último lote (no eliminable)</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LotsView({
  lotes = [],
  activeLotId,
  rangosSemanales = {},
  calcularDiasEdad = fallbackDiasEdad,
  semanaDesdeDias = fallbackSemanaDesdeDias,
  onSelectLot,
  onSaveLot,
  onDeleteLot,
  onOpenEvents,
  onBackToDashboard,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [detailLotId, setDetailLotId] = useState(null);
  const [modalState, setModalState] = useState(null); // { mode: 'create' | 'edit', lot?: object }
  const [dailyMap, setDailyMap] = useState(readDailyRecordsMap);

  useEffect(() => {
    setDailyMap(readDailyRecordsMap());
  }, [lotes]);

  const enrichedLots = useMemo(() => {
    return lotes.map((lot) => {
      const breed = getBreedProfile(lot.raza);
      const qty = readLotQty(lot);
      const recs = [...(dailyMap[lot.id] || [])].sort((a, b) => a.dia - b.dia);
      const bajas = recs.reduce((s, r) => s + (Number(r.bajas) || 0), 0);
      const alive = Math.max(0, qty - bajas);
      const mortalityPct = qty > 0 ? (bajas / qty) * 100 : 0;
      const lastRec = recs[recs.length - 1] || null;
      const dias = lastRec ? lastRec.dia : calcularDiasEdad(lot.fechaIngreso);
      const semana = semanaDesdeDias(dias);
      const progressPct = Math.min(100, Math.round((dias / CYCLE_DAYS) * 100));

      return {
        lot,
        breed,
        qty,
        alive,
        bajas,
        mortalityPct,
        dias,
        semana,
        progressPct,
        avgWeightG: lastRec?.pesoG ?? null,
        hasRecords: recs.length > 0,
      };
    });
  }, [lotes, dailyMap, calcularDiasEdad, semanaDesdeDias]);

  const filteredLots = useMemo(() => {
    const q = normalizeText(search.trim());
    return enrichedLots.filter((item) => {
      const st = item.lot.estado || 'activo';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        normalizeText(item.lot.codigo).includes(q) ||
        normalizeText(item.lot.raza).includes(q) ||
        normalizeText(item.lot.galpon).includes(q) ||
        normalizeText(item.breed.colorLabel).includes(q)
      );
    });
  }, [enrichedLots, search, statusFilter]);

  const summary = useMemo(() => {
    const totalAves = enrichedLots.reduce((s, i) => s + i.alive, 0);
    const totalIniciales = enrichedLots.reduce((s, i) => s + i.qty, 0);
    const activeCount = enrichedLots.filter((i) => (i.lot.estado || 'activo') === 'activo').length;
    const breedsCount = new Set(enrichedLots.map((i) => i.breed.id)).size;
    const avgDay = enrichedLots.length
      ? Math.round(enrichedLots.reduce((s, i) => s + i.dias, 0) / enrichedLots.length)
      : 0;
    return { totalAves, totalIniciales, activeCount, breedsCount, avgDay };
  }, [enrichedLots]);

  const detailInfo = useMemo(
    () => enrichedLots.find((i) => i.lot.id === detailLotId) || null,
    [enrichedLots, detailLotId]
  );

  const cardSurface =
    'rounded-2xl border border-slate-700/40 bg-gradient-to-b from-[#0f1e34]/90 to-[#0b1627]/95 shadow-[0_10px_30px_-12px_rgba(2,6,23,0.65)]';

  return (
    <div className="space-y-5 py-7">
      <style>{LOTS_ANIMATIONS_CSS}</style>

      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[.18em] text-[#ffcf5a]">
            <Layers size={13} />
            Administración avícola · {lotes.length} lote{lotes.length === 1 ? '' : 's'} registrado{lotes.length === 1 ? '' : 's'}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Gestión de lotes
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Visualiza cada lote según el color y plumaje de su raza, revisa detalles zootécnicos y registra nuevos ingresos en un solo lugar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalState({ mode: 'create' })}
            className="flex items-center gap-1.5 rounded-xl bg-[#54e5b1] px-4 py-2 text-xs font-bold text-[#042117] transition hover:bg-[#7aefca]"
          >
            <Plus size={15} />
            Registrar nuevo lote
          </button>
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0c1829] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <ArrowLeft size={14} />
              Tablero
            </button>
          )}
        </div>
      </div>

      {/* RESUMEN KPI */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className={`${cardSurface} flex items-center justify-between border-t-2 border-t-[#54e5b1] p-4`}>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Lotes registrados</p>
            <p className="mt-1 font-display text-3xl font-bold text-white">{lotes.length}</p>
            <p className="text-[11px] text-slate-400">{summary.activeCount} en curso</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#54e5b1]/10 text-[#54e5b1]">
            <Layers size={18} />
          </span>
        </article>

        <article className={`${cardSurface} flex items-center justify-between border-t-2 border-t-[#4ed7ff] p-4`}>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Población viva</p>
            <p className="mt-1 font-display text-3xl font-bold text-white">{summary.totalAves.toLocaleString()}</p>
            <p className="text-[11px] text-slate-400">de {summary.totalIniciales.toLocaleString()} iniciales</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4ed7ff]/10 text-[#4ed7ff]">
            <Users size={18} />
          </span>
        </article>

        <article className={`${cardSurface} flex items-center justify-between border-t-2 border-t-[#ffcf5a] p-4`}>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Edad promedio</p>
            <p className="mt-1 font-display text-3xl font-bold text-white">Día {summary.avgDay}</p>
            <p className="text-[11px] text-slate-400">ciclo ref. {CYCLE_DAYS} días</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ffcf5a]/10 text-[#ffcf5a]">
            <CalendarDays size={18} />
          </span>
        </article>

        <article className={`${cardSurface} flex items-center justify-between border-t-2 border-t-[#ff9f43] p-4`}>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Razas / colores</p>
            <p className="mt-1 font-display text-3xl font-bold text-white">{summary.breedsCount}</p>
            <p className="text-[11px] text-slate-400">de {BREED_PROFILES.length} ilustraciones</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff9f43]/10 text-[#ff9f43]">
            <Sparkles size={18} />
          </span>
        </article>
      </section>

      {/* FILTROS Y BÚSQUEDA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: `Todos (${lotes.length})` },
            { id: 'activo', label: 'En curso' },
            { id: 'preparacion', label: 'Preparación' },
            { id: 'finalizado', label: 'Finalizados' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === f.id
                  ? 'border-[#54e5b1]/50 bg-[#13263e] text-[#54e5b1]'
                  : 'border-slate-800 bg-[#0c1829] text-slate-300 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="relative w-full sm:w-72">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar código, raza o galpón..."
            className="w-full rounded-xl border border-slate-700/80 bg-[#081220] py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-[#4ed7ff]"
          />
        </label>
      </div>

      {/* GRILLA DE CUADROS DE LOTES */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filteredLots.map((item) => {
          const { lot, breed, qty, alive, bajas, mortalityPct, dias, semana, progressPct, avgWeightG, hasRecords } = item;
          const isActive = lot.id === activeLotId;
          const st = STATUS_META[lot.estado || 'activo'] || STATUS_META.activo;

          return (
            <article
              key={lot.id}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border bg-gradient-to-b from-[#0f1e34]/95 to-[#0a1424]/95 p-5 shadow-xl transition duration-300 hover:-translate-y-1 ${
                isActive
                  ? 'border-[#54e5b1]/55 shadow-[0_14px_38px_-14px_rgba(84,229,177,0.3)]'
                  : 'border-slate-700/45 hover:border-slate-500/60'
              }`}
            >
              {/* Barra superior de acento según la raza */}
              <div
                className="absolute inset-x-0 top-0 h-1"
                style={{ background: `linear-gradient(90deg, transparent, ${breed.accent}, transparent)` }}
              />

              {/* Badges superiores */}
              <div className="flex items-start justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${st.pill}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                  {st.label}
                </span>

                <div className="flex items-center gap-1.5">
                  {isActive && (
                    <span className="rounded-full border border-[#54e5b1]/45 bg-[#54e5b1]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#54e5b1]">
                      ACTIVO
                    </span>
                  )}
                  <span
                    className="rounded-full border px-2 py-0.5 font-mono text-[10px]"
                    style={{
                      borderColor: `${breed.accent}40`,
                      color: breed.accent,
                      backgroundColor: `${breed.accent}12`,
                    }}
                  >
                    {breed.colorLabel}
                  </span>
                </div>
              </div>

              {/* Vitrina del pollo animado */}
              <button
                type="button"
                onClick={() => setDetailLotId(lot.id)}
                className="my-2 flex w-full cursor-pointer items-center justify-center rounded-2xl py-2 transition focus:outline-none"
                style={{
                  background: `radial-gradient(circle at 50% 55%, ${breed.glow}, transparent 70%)`,
                }}
                title={`Ver detalles de ${lot.codigo}`}
              >
                <ChickenBreedSvg breed={breed} size={164} />
              </button>

              {/* Información principal */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl font-bold tracking-tight text-white">
                    {lot.codigo}
                  </h2>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                    <Home size={11} />
                    {lot.galpon || 'Galpón 1'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium" style={{ color: breed.accent }}>
                  {lot.raza || breed.name}
                  <span className="ml-1.5 text-slate-500">· {breed.purpose}</span>
                </p>

                {/* Métricas rápidas */}
                <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="rounded-xl border border-slate-800/90 bg-[#081220]/90 p-2.5">
                    <span className="text-[9px] uppercase text-slate-400">Aves</span>
                    <p className="mt-0.5 font-bold text-white">{alive.toLocaleString()}</p>
                    <p className="text-[9px] text-slate-500">/{qty}</p>
                  </div>
                  <div className="rounded-xl border border-slate-800/90 bg-[#081220]/90 p-2.5">
                    <span className="text-[9px] uppercase text-slate-400">Edad</span>
                    <p className="mt-0.5 font-bold text-[#4ed7ff]">D{dias}</p>
                    <p className="text-[9px] text-slate-500">Sem {semana}</p>
                  </div>
                  <div className="rounded-xl border border-slate-800/90 bg-[#081220]/90 p-2.5">
                    <span className="flex items-center gap-1 text-[9px] uppercase text-slate-400">
                      {avgWeightG !== null ? <Scale size={9} /> : <Skull size={9} />}
                      {avgWeightG !== null ? 'Peso' : 'Bajas'}
                    </span>
                    <p className="mt-0.5 font-bold text-[#54e5b1]">
                      {avgWeightG !== null ? `${avgWeightG}g` : hasRecords ? bajas : '0'}
                    </p>
                    <p className="text-[9px] text-slate-500">
                      {hasRecords ? `${mortalityPct.toFixed(1)}% mort.` : 'sin reg.'}
                    </p>
                  </div>
                </div>

                {/* Progreso de ciclo */}
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-slate-400">
                    <span>Ciclo {CYCLE_DAYS}d</span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%`, backgroundColor: breed.accent }}
                    />
                  </div>
                </div>

                {/* Acciones */}
                <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setDetailLotId(lot.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0c1829] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
                  >
                    <Eye size={13} />
                    Ver detalles
                  </button>
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectLot?.(lot.id)}
                      className="rounded-xl border border-[#54e5b1]/45 bg-[#0d2e2a] px-3 py-2 text-xs font-semibold text-[#54e5b1] transition hover:bg-[#123d37]"
                    >
                      Activar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setModalState({ mode: 'edit', lot })}
                    aria-label={`Editar ${lot.codigo}`}
                    title="Editar lote"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0c1829] text-slate-300 transition hover:border-[#ffcf5a]/50 hover:text-[#ffcf5a]"
                  >
                    <Edit3 size={14} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        {/* Tarjeta fantasma para crear nuevo lote */}
        <button
          type="button"
          onClick={() => setModalState({ mode: 'create' })}
          className="group flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-700/80 bg-[#0a1424]/45 p-6 text-center transition hover:border-[#54e5b1]/55 hover:bg-[#0d1f31]/65"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#54e5b1]/35 bg-[#54e5b1]/10 text-[#54e5b1] transition group-hover:scale-110">
            <Plus size={26} />
          </span>
          <div>
            <p className="font-display text-base font-bold text-white">Registrar nuevo lote</p>
            <p className="mt-1 max-w-[210px] text-xs text-slate-400">
              Elige raza, color del ave, fecha de ingreso y cantidad inicial.
            </p>
          </div>
        </button>
      </section>

      {filteredLots.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700/70 bg-[#0a1424]/60 p-6 text-center text-xs text-slate-400">
          Ningún lote coincide con el filtro actual.
        </div>
      )}

      {/* MODAL DETALLES */}
      <LotDetailModal
        lotInfo={detailInfo}
        isActive={detailInfo?.lot?.id === activeLotId}
        canDelete={lotes.length > 1}
        rangos={detailInfo ? rangosSemanales[detailInfo.semana] : null}
        onClose={() => setDetailLotId(null)}
        onActivate={(id) => {
          onSelectLot?.(id);
          setDetailLotId(null);
        }}
        onEdit={(lot) => {
          setDetailLotId(null);
          setModalState({ mode: 'edit', lot });
        }}
        onDelete={(id) => {
          onDeleteLot?.(id);
          setDetailLotId(null);
        }}
        onOpenEvents={
          onOpenEvents
            ? (id) => {
                setDetailLotId(null);
                onOpenEvents(id);
              }
            : undefined
        }
      />

      {/* MODAL CREAR / EDITAR CON VISTA PREVIA DE RAZA */}
      {modalState && (
        <LotFormModal
          mode={modalState.mode}
          lotes={lotes}
          initialLot={modalState.lot}
          onClose={() => setModalState(null)}
          onSave={(saved) => {
            onSaveLot?.(saved);
            setModalState(null);
          }}
        />
      )}
    </div>
  );
}