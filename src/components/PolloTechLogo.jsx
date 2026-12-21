import { useId } from 'react';

export default function PolloTechLogo({ size = 40, active = false, className = '' }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgGradId = `pt-bg-${uid}`;
  const frameGradId = `pt-frame-${uid}`;
  const yellowGradId = `pt-yellow-${uid}`;
  const shineGradId = `pt-shine-${uid}`;
  const clipId = `pt-clip-${uid}`;

  return (
    <div
      style={{ width: size, height: size }}
      className={`pollotech-logo relative flex shrink-0 items-center justify-center ${active ? 'is-active' : ''} ${className}`}
    >
      {/* Halo amarillo ambiental detrás del rombo */}
      <span
        aria-hidden="true"
        className="pt-halo pointer-events-none absolute inset-1 rotate-45 rounded-md bg-[#ffe600] blur-md"
      />

      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Logo POLLOTECH"
        className="relative z-10 overflow-visible"
      >
        <defs>
          <linearGradient id={bgGradId} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#162238" />
            <stop offset="55%" stopColor="#091324" />
            <stop offset="100%" stopColor="#050a14" />
          </linearGradient>

          <linearGradient id={frameGradId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff480" />
            <stop offset="45%" stopColor="#ffe600" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          <linearGradient id={yellowGradId} x1="20" y1="16" x2="49" y2="45" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff066" />
            <stop offset="55%" stopColor="#ffe600" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          <linearGradient id={shineGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff8b0" stopOpacity="0" />
            <stop offset="50%" stopColor="#fffbe0" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#fff8b0" stopOpacity="0" />
          </linearGradient>

          <clipPath id={clipId}>
            <polygon points="32,4 60,32 32,60 4,32" />
          </clipPath>
        </defs>

        {/* Corchetes HUD paralelos al rombo (se expanden al activar) */}
        <path className="pt-bracket pt-bracket-tr" d="M46 11.5 L52.5 18" stroke="#ffe600" strokeWidth="1.6" strokeLinecap="round" />
        <path className="pt-bracket pt-bracket-br" d="M52.5 46 L46 52.5" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
        <path className="pt-bracket pt-bracket-bl" d="M18 52.5 L11.5 46" stroke="#ffe600" strokeWidth="1.6" strokeLinecap="round" />
        <path className="pt-bracket pt-bracket-tl" d="M11.5 18 L18 11.5" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />

        {/* Base oscura del rombo + borde amarillo electrificante */}
        <polygon
          points="32,3.5 60.5,32 32,60.5 3.5,32"
          fill={`url(#${bgGradId})`}
          stroke={`url(#${frameGradId})`}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {/* Rombo interior sutil de ingeniería */}
        <polygon
          points="32,9.5 54.5,32 32,54.5 9.5,32"
          stroke="#ffe600"
          strokeOpacity="0.24"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />

        {/* Órbita de energía recorriendo el rombo */}
        <polygon
          className="pt-orbit"
          points="32,3.5 60.5,32 32,60.5 3.5,32"
          pathLength="100"
          fill="none"
          stroke="#fffbe0"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Destello diagonal recortado dentro del rombo */}
        <g clipPath={`url(#${clipId})`} pointerEvents="none">
          <polygon
            className="pt-shine"
            points="10,0 28,0 12,64 -6,64"
            fill={`url(#${shineGradId})`}
          />
        </g>

        {/* --- POLLO TECNOLÓGICO (perfil geométrico hacia la derecha) --- */}
        <g className="pt-chicken">
          {/* Cresta angular eléctrica */}
          <path
            d="M22.5 26.5 L22 22 L26.5 23.5 L29.5 16.5 L33 21.5 L36.5 18 L37.5 25 Z"
            fill={`url(#${yellowGradId})`}
            stroke="#ffe600"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />

          {/* Silueta principal de cabeza y cuello */}
          <path
            d="M22.5 26.5 L28 23.5 L37.5 25 L41 29 L41 34.5 L39 39 L36 46 L25.5 46 L21.5 39 L23 36.5 L19 33.5 Z"
            fill="#0b1628"
            stroke={`url(#${frameGradId})`}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />

          {/* Pico facetado (superior brillante + inferior ámbar) */}
          <path d="M41 29.5 L49.5 32.5 L41 34 Z" fill="#ffe600" />
          <path d="M41 34 L47 35.2 L40.2 36.2 Z" fill="#f59e0b" />

          {/* Barbilla geométrica */}
          <path d="M39.5 36.4 L42.5 39.6 L40.2 42.6 L38.5 39.2 Z" fill="#f59e0b" />

          {/* Trazas de circuito internas en el cuello */}
          <path
            className="pt-circuit"
            pathLength="100"
            d="M26.2 45.5 L26.2 39 L30.6 35.6"
            stroke="#ffe600"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="30.6" cy="35.6" r="1.4" fill="#ffe600" />

          <path
            className="pt-circuit-cyan"
            pathLength="100"
            d="M29.8 45.5 L29.8 41.6 L33.6 38.7"
            stroke="#4ed7ff"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="33.6" cy="38.7" r="1.25" fill="#4ed7ff" />

          {/* Visor ocular cibernético */}
          <circle
            className="pt-eye-ring"
            cx="36.6"
            cy="30.2"
            r="2.2"
            stroke="#ffe600"
            strokeWidth="1.1"
          />
          <path
            className="pt-eye"
            d="M34 28.6 L39.2 29.7 L38 31.9 L33.6 31.1 Z"
            fill="#ffe600"
          />
          <circle cx="36.8" cy="30.2" r="0.95" fill="#ffffff" />
        </g>

        {/* 4 nodos eléctricos en las puntas del rombo */}
        <circle className="pt-node" cx="32" cy="3.5" r="1.65" fill="#fff480" />
        <circle className="pt-node" cx="60.5" cy="32" r="1.65" fill="#ffe600" />
        <circle className="pt-node" cx="32" cy="60.5" r="1.65" fill="#f59e0b" />
        <circle className="pt-node" cx="3.5" cy="32" r="1.65" fill="#ffe600" />
      </svg>
    </div>
  );
}