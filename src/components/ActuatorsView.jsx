import { useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Cpu,
  Droplets,
  Eye,
  EyeOff,
  FlaskConical,
  Info,
  Layers,
  Lightbulb,
  RotateCcw,
  Thermometer,
  Wheat,
  Wind,
  Zap,
} from 'lucide-react';

// Proyección isométrica matemática (mismo eje para paredes, techo, sensores y relieve)
const OX = 446;
const OY = 178;
const SX = 31;
const SY = 16;
const SZ = 34;

function iso(x, y, z = 0) {
  return [OX + (x - y) * SX, OY + (x + y) * SY - z * SZ];
}

function pts(coords) {
  return coords.map(([x, y, z = 0]) => iso(x, y, z).map((n) => n.toFixed(1)).join(',')).join(' ');
}

function ToggleSwitch({ checked, onChange, disabled = false, activeColor = 'bg-[#54e5b1]', label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition ${
        disabled
          ? 'cursor-not-allowed border-rose-500/30 bg-rose-500/10 opacity-50'
          : checked
            ? `${activeColor} border-white/25 shadow-[0_0_16px_rgba(84,229,177,0.3)]`
            : 'border-white/15 bg-[#0b1526]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

/** Aspas en perspectiva dentro de un marco isométrico */
function FanBladesIso({ cx, cy, on, fault, color }) {
  return (
    <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) skewY(-27.3) scale(0.84, 1)`}>
      {/* Marco exterior metálico */}
      <rect x="-20" y="-20" width="40" height="40" rx="6" fill="#091322" stroke={fault ? '#f43f5e' : on ? color : '#475569'} strokeWidth="2.2" />
      <circle cx="0" cy="0" r="16" fill="#050b16" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" />

      {/* Grupo giratorio centrado exactamente en (0, 0) */}
      <g className={fault ? 'pt-coop-stutter' : on ? 'pt-coop-spin' : ''}>
        <circle cx="0" cy="0" r="15" fill="transparent" />
        <path d="M0,0 C-4,-8 -2,-14 4,-13 C9,-12 7,-4 0,0 Z" fill={fault ? '#fb7185' : on ? color : '#64748b'} />
        <path d="M0,0 C8,-4 14,-2 13,4 C12,9 4,7 0,0 Z" fill={fault ? '#f43f5e' : on ? color : '#475569'} />
        <path d="M0,0 C4,8 2,14 -4,13 C-9,12 -7,4 0,0 Z" fill={fault ? '#fb7185' : on ? color : '#64748b'} />
        <path d="M0,0 C-8,4 -14,2 -13,-4 C-12,-9 -4,-7 0,0 Z" fill={fault ? '#f43f5e' : on ? color : '#475569'} />
        <circle cx="0" cy="0" r="3.8" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.1" />
      </g>

      {/* Chispa si hay falla */}
      {fault && (
        <path
          d="M11,-17 L6,-7 H12 L6,3"
          fill="none"
          stroke="#fde047"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pt-coop-siren-pulse"
        />
      )}
    </g>
  );
}

/** Maqueta 3D isométrica del galpón con sensores, actuadores, relés y etiquetas guía */
function CoopDiorama3D({
  telemetry,
  rangos,
  hasData,
  hasWater,
  waterPct,
  foodPct,
  foodLabel,
  actuators,
  sirenActive,
  showLabels,
  showRoof,
  blueprintMode,
  selectedId,
  onSelect,
}) {
  const uid = useId().replace(/:/g, '');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: Number((-py * 6).toFixed(2)), y: Number((px * 7).toFixed(2)) });
  };

  const fan1On = actuators.fan1 && !actuators.fan1Fault;
  const fan2On = actuators.fan2 && !actuators.fan2Fault;
  const tempDanger = hasData && (telemetry.temperatura < rangos.temperatura[0] || telemetry.temperatura > rangos.temperatura[1]);
  const gasDanger = hasData && (telemetry.amoniaco > rangos.amoniaco[1] || telemetry.calidad_aire > rangos.calidad_aire[1]);
  const waterDanger = hasWater && waterPct < 20;

  const isSelected = (id) => selectedId === id;
  const wallStroke = blueprintMode ? '#4ed7ff' : '#334155';
  const wallFillLeft = blueprintMode ? 'rgba(14, 48, 86, 0.55)' : `url(#wall-left-${uid})`;
  const wallFillRight = blueprintMode ? 'rgba(10, 36, 66, 0.45)' : `url(#wall-right-${uid})`;
  const floorTopFill = blueprintMode ? 'rgba(12, 42, 74, 0.65)' : `url(#floor-top-${uid})`;

  // Coordenadas clave precalculadas desde iso()
  const [f1x, f1y] = iso(0.06, 1.8, 1.92);
  const [f2x, f2y] = iso(0.06, 4.5, 1.92);
  const [ventX, ventY] = iso(0.08, 3.2, 3.85);
  const [lampTopX, lampTopY] = iso(4.1, 3.2, 4.75);
  const [lampX, lampY] = iso(4.1, 3.1, 2.55);
  const [lampFloorX, lampFloorY] = iso(4.1, 3.1, 0.04);
  const [tempTopX, tempTopY] = iso(5.75, 0.65, 3.25);
  const [tempX, tempY] = iso(5.75, 0.65, 2.02);
  const [ldrX, ldrY] = iso(3.35, 0.14, 2.95);
  const [gasX, gasY] = iso(2.05, 5.15, 0.92);
  const [sirenX, sirenY] = iso(9.85, 0.12, 3.55);
  const [relayX, relayY] = iso(4.95, 6.32, 0.52);

  // Tanque derecho (cilindro isométrico)
  const [tankBaseX, tankBaseY] = iso(8.95, 1.35, 0.58);
  const [tankTopX, tankTopY] = iso(8.95, 1.35, 2.45);
  const tankMaxPx = tankBaseY - tankTopY;
  const tankFillPx = Math.max(4, (Math.max(0, Math.min(100, hasWater ? waterPct : 55)) / 100) * tankMaxPx);
  const waterTopY = tankBaseY - tankFillPx;

  // Bebedero + HC-SR04 + Minibomba
  const [pumpX, pumpY] = iso(8.7, 3.2, 0.34);
  const [dishX, dishY] = iso(7.35, 5.15, 0.12);
  const [usX, usY] = iso(7.35, 5.15, 1.15);

  // Tolva dosificadora + HX711 + Servo
  const [hopCenterX, hopCenterY] = iso(6.65, 3.55, 0.1);
  const [hopChuteX, hopChuteY] = iso(6.65, 3.55, 0.85);
  const [hopTopX, hopTopY] = iso(6.65, 3.55, 2.15);
  const clampedFood = Math.max(0.08, Math.min(1, hasData ? foodPct : 0.65));

  // Etiquetas guía (colocadas fuera de la maqueta sin cruces)
  const callouts = [
    // Columna izquierda
    { id: 'fan1', num: '1', label: 'Ventilador 1 (V1)', sub: actuators.fan1Fault ? 'FALLA' : fan1On ? 'ON' : 'OFF', lx: 16, ly: 96, ax: f1x - 16, ay: f1y, tx: 196, color: actuators.fan1Fault ? '#f43f5e' : fan1On ? '#54e5b1' : '#64748b' },
    { id: 'fan2', num: '2', label: 'Ventilador 2 (V2)', sub: actuators.fan2Fault ? 'FALLA' : fan2On ? 'ON' : 'OFF', lx: 16, ly: 170, ax: f2x - 16, ay: f2y, tx: 196, color: actuators.fan2Fault ? '#f43f5e' : fan2On ? '#54e5b1' : '#64748b' },
    { id: 'gas', num: '5', label: 'Gases NH₃ / CO₂', sub: hasData ? `${telemetry.amoniaco.toFixed(1)} ppm` : 'MQ-135', lx: 16, ly: 266, ax: gasX - 10, ay: gasY, tx: 196, color: gasDanger ? '#f43f5e' : '#ffcf5a' },
    { id: 'relays', num: '10', label: 'Relés 8CH + ESP32', sub: 'Control local', lx: 16, ly: 364, ax: relayX - 28, ay: relayY + 4, tx: 196, color: '#4ed7ff' },

    // Franja superior
    { id: 'heat', num: '3', label: 'Foco calefactor 12V', sub: actuators.calefactor ? 'ENCENDIDO' : 'APAGADO', lx: 356, ly: 18, ax: lampX, ay: lampY - 12, tx: 446, top: true, color: actuators.calefactor ? '#fb923c' : '#64748b' },
    { id: 'ldr', num: '6', label: 'Luminosidad (LDR)', sub: hasData ? `${Math.round(telemetry.luminosidad)} lux` : 'Sensor luz', lx: 562, ly: 18, ax: ldrX, ay: ldrY - 6, tx: 650, top: true, color: '#ff8f70' },

    // Columna derecha
    { id: 'temp', num: '4', label: 'Temp / Humedad', sub: hasData ? `${telemetry.temperatura.toFixed(1)} °C · ${telemetry.humedad.toFixed(0)}%` : 'DHT / SHT', lx: 804, ly: 120, ax: tempX + 10, ay: tempY, tx: 804, right: true, color: tempDanger ? '#f43f5e' : '#54e5b1' },
    { id: 'siren', num: '11', label: 'Sirena / Baliza', sub: sirenActive ? 'ACTIVA' : 'En espera', lx: 804, ly: 196, ax: sirenX + 10, ay: sirenY - 4, tx: 804, right: true, color: sirenActive ? '#f43f5e' : '#94a3b8' },
    { id: 'waterTank', num: '8', label: 'Tanque de reserva', sub: hasWater ? `${Math.round(waterPct)}% lleno` : 'Bebedero', lx: 804, ly: 268, ax: tankTopX + 24, ay: tankTopY + 34, tx: 804, right: true, color: waterDanger ? '#f43f5e' : '#4ed7ff' },
    { id: 'tolva', num: '7', label: 'Tolva · HX711 + MG996R', sub: hasData ? foodLabel : 'Dosificador', lx: 804, ly: 334, ax: hopTopX + 24, ay: hopTopY + 34, tx: 804, right: true, color: actuators.tolvaAbierta ? '#fbbf24' : '#f59e0b' },
    { id: 'pump', num: '9', label: 'Minibomba de agua', sub: actuators.bomba ? 'BOMBEANDO' : 'APAGADA', lx: 804, ly: 398, ax: pumpX + 16, ay: pumpY + 2, tx: 804, right: true, color: actuators.bomba ? '#4ed7ff' : '#64748b' },
    { id: 'ultrasonic', num: '8b', label: 'Plato + HC-SR04', sub: 'Nivel ultrasónico', lx: 804, ly: 458, ax: dishX + 18, ay: dishY - 6, tx: 804, right: true, color: waterDanger ? '#f43f5e' : '#7dd3fc' },
  ];

  return (
    <div
      className={`pt-coop-stage relative overflow-x-auto px-3 py-5 transition-colors duration-300 ${
        blueprintMode ? 'pt-coop-blueprint-bg bg-[#07192f]' : 'pt-coop-diorama-bg bg-[#091322]'
      }`}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
    >
      <div
        className="pt-coop-tilt mx-auto min-w-[840px] max-w-[1160px]"
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
      >
        <svg viewBox="0 0 1000 506" className="block h-auto w-full select-none overflow-visible">
          <defs>
            <linearGradient id={`wall-left-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e2d44" />
              <stop offset="100%" stopColor="#121e31" />
            </linearGradient>
            <linearGradient id={`wall-right-${uid}`} x1="0" y1="0" x2="1" y2="0.6">
              <stop offset="0%" stopColor="#16263d" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0f1c30" stopOpacity="0.68" />
            </linearGradient>
            <linearGradient id={`floor-top-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1f2e45" />
              <stop offset="100%" stopColor="#132033" />
            </linearGradient>
            <linearGradient id={`slab-left-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#263751" />
              <stop offset="100%" stopColor="#0d1726" />
            </linearGradient>
            <linearGradient id={`slab-right-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#19273b" />
              <stop offset="100%" stopColor="#080f1c" />
            </linearGradient>
            <linearGradient id={`lamp-cone-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.52" />
              <stop offset="55%" stopColor="#fb923c" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`floor-heat-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.46" />
              <stop offset="65%" stopColor="#f97316" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`water-body-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.92" />
              <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id={`hopper-grad-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="45%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <filter id={`soft-glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 1. SOMBRA BASE EN EL PLANO */}
          <polygon
            points={pts([[0, 6.4, -0.78], [10, 6.4, -0.78], [10.45, 0.35, -0.78], [0.45, 0.35, -0.78]])}
            fill="#02060e"
            fillOpacity={blueprintMode ? 0.35 : 0.72}
          />

          {/* 2. LOSA BASE 3D (RELIEVE TIPO MAQUETA) */}
          {/* Canto frontal izquierdo */}
          <polygon
            points={pts([[0, 6.4, 0], [10, 6.4, 0], [10, 6.4, -0.58], [0, 6.4, -0.58]])}
            fill={`url(#slab-left-${uid})`}
            stroke={wallStroke}
            strokeWidth="1.2"
          />
          {/* Canto frontal derecho */}
          <polygon
            points={pts([[10, 6.4, 0], [10, 0, 0], [10, 0, -0.58], [10, 6.4, -0.58]])}
            fill={`url(#slab-right-${uid})`}
            stroke={wallStroke}
            strokeWidth="1.2"
          />
          {/* Superficie interior del piso */}
          <polygon
            points={pts([[0, 0, 0], [10, 0, 0], [10, 6.4, 0], [0, 6.4, 0]])}
            fill={floorTopFill}
            stroke={wallStroke}
            strokeWidth="1.3"
          />

          {/* Rejilla de cama / zonas del piso */}
          <g stroke={blueprintMode ? '#4ed7ff' : '#ffffff'} strokeOpacity={blueprintMode ? 0.16 : 0.045} strokeWidth="1">
            {[2, 4, 6, 8].map((x) => (
              <line key={`gx-${x}`} x1={iso(x, 0, 0)[0]} y1={iso(x, 0, 0)[1]} x2={iso(x, 6.4, 0)[0]} y2={iso(x, 6.4, 0)[1]} />
            ))}
            {[1.6, 3.2, 4.8].map((y) => (
              <line key={`gy-${y}`} x1={iso(0, y, 0)[0]} y1={iso(0, y, 0)[1]} x2={iso(10, y, 0)[0]} y2={iso(10, y, 0)[1]} />
            ))}
          </g>

          {/* Zona central de cama (viruta / área cálida) */}
          <polygon
            points={pts([[1.1, 1.0, 0.01], [6.4, 1.0, 0.01], [6.4, 5.2, 0.01], [1.1, 5.2, 0.01]])}
            fill={blueprintMode ? 'rgba(78,215,255,0.06)' : 'rgba(245,158,11,0.06)'}
            stroke={blueprintMode ? '#4ed7ff' : '#f59e0b'}
            strokeOpacity="0.22"
            strokeDasharray="4 4"
          />

          {/* 3. PARED TRASERA DERECHA (CORTE ACRÍLICO / VIDRIO) */}
          {/* Espesor superior e inferior */}
          <polygon
            points={pts([[0, 0, 0], [10, 0, 0], [10, 0, 3.3], [0, 0, 3.3]])}
            fill={wallFillRight}
            stroke={wallStroke}
            strokeWidth="1.2"
          />
          {/* Paneles de malla / ventana */}
          {[0.4, 3.6, 6.8].map((sx) => (
            <polygon
              key={`win-${sx}`}
              points={pts([[sx, 0, 1.15], [sx + 2.6, 0, 1.15], [sx + 2.6, 0, 2.85], [sx, 0, 2.85]])}
              fill={blueprintMode ? 'rgba(78,215,255,0.07)' : 'rgba(148,163,184,0.07)'}
              stroke={blueprintMode ? '#4ed7ff' : '#64748b'}
              strokeOpacity="0.35"
              strokeWidth="1"
            />
          ))}
          {/* Columnas estructurales */}
          {[0, 3.3, 6.65, 9.95].map((cx) => (
            <line
              key={`col-${cx}`}
              x1={iso(cx, 0, 0)[0]}
              y1={iso(cx, 0, 0)[1]}
              x2={iso(cx, 0, 3.3)[0]}
              y2={iso(cx, 0, 3.3)[1]}
              stroke={blueprintMode ? '#4ed7ff' : '#475569'}
              strokeWidth="2.2"
            />
          ))}

          {/* 4. PARED GABLE TRASERA IZQUIERDA (CON ESPESOR 3D) */}
          {/* Borde exterior izquierdo */}
          <polygon
            points={pts([[0, 6.4, 0], [-0.32, 6.4, 0], [-0.32, 6.4, 3.3], [0, 6.4, 3.3]])}
            fill="#111d30"
            stroke={wallStroke}
            strokeWidth="1"
          />
          {/* Vertiente techo trasero izquierdo */}
          <polygon
            points={pts([[0, 6.4, 3.3], [-0.32, 6.4, 3.3], [-0.32, 3.2, 4.9], [0, 3.2, 4.9]])}
            fill="#24344d"
            stroke={wallStroke}
            strokeWidth="1"
          />
          {/* Cara principal del hastial */}
          <polygon
            points={pts([[0, 0, 0], [0, 6.4, 0], [0, 6.4, 3.3], [0, 3.2, 4.9], [0, 0, 3.3]])}
            fill={wallFillLeft}
            stroke={wallStroke}
            strokeWidth="1.5"
          />

          {/* Viga cumbrera longitudinal */}
          <line
            x1={iso(0, 3.2, 4.82)[0]}
            y1={iso(0, 3.2, 4.82)[1]}
            x2={iso(10, 3.2, 4.82)[0]}
            y2={iso(10, 3.2, 4.82)[1]}
            stroke={blueprintMode ? '#4ed7ff' : '#64748b'}
            strokeWidth="2.6"
            strokeDasharray={showRoof ? undefined : '6 6'}
            strokeOpacity={showRoof ? 0.85 : 0.45}
          />
          {/* Contorno frontal del hastial derecho (guía arquitectónica) */}
          <polyline
            points={pts([[10, 0, 3.3], [10, 3.2, 4.9], [10, 6.4, 3.3]])}
            fill="none"
            stroke={blueprintMode ? '#4ed7ff' : '#64748b'}
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeDasharray="5 5"
          />

          {/* Respiradero circular superior (referencia de la maqueta) */}
          <g transform={`translate(${ventX.toFixed(1)}, ${ventY.toFixed(1)}) skewY(-27.3) scale(0.84, 1)`}>
            <circle cx="0" cy="0" r="11" fill="#0d1726" stroke="#475569" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="7" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
          </g>

          {/* 5. VENTILADORES V1 Y V2 */}
          <g className="cursor-pointer" onClick={() => onSelect('fan1')}>
            {isSelected('fan1') && (
              <circle cx={f1x} cy={f1y} r="28" fill="#54e5b1" fillOpacity="0.14" stroke="#54e5b1" strokeWidth="1.5" strokeDasharray="4 3" />
            )}
            <FanBladesIso cx={f1x} cy={f1y} on={fan1On} fault={actuators.fan1Fault} color="#54e5b1" />
            {fan1On && (
              <g stroke="#54e5b1" strokeWidth="1.6" strokeLinecap="round" fill="none" className="pt-coop-air">
                <path d={`M${f1x + 14},${f1y - 8} Q${f1x + 38},${f1y - 12} ${f1x + 56},${f1y + 6}`} />
                <path d={`M${f1x + 12},${f1y + 4} Q${f1x + 34},${f1y + 2} ${f1x + 52},${f1y + 18}`} />
              </g>
            )}
          </g>

          <g className="cursor-pointer" onClick={() => onSelect('fan2')}>
            {isSelected('fan2') && (
              <circle cx={f2x} cy={f2y} r="28" fill="#54e5b1" fillOpacity="0.14" stroke="#54e5b1" strokeWidth="1.5" strokeDasharray="4 3" />
            )}
            <FanBladesIso cx={f2x} cy={f2y} on={fan2On} fault={actuators.fan2Fault} color="#4ed7ff" />
            {fan2On && (
              <g stroke="#4ed7ff" strokeWidth="1.6" strokeLinecap="round" fill="none" className="pt-coop-air">
                <path d={`M${f2x + 14},${f2y - 8} Q${f2x + 38},${f2y - 12} ${f2x + 56},${f2y + 6}`} />
                <path d={`M${f2x + 12},${f2y + 4} Q${f2x + 34},${f2y + 2} ${f2x + 52},${f2y + 18}`} />
              </g>
            )}
          </g>

          {/* 6. SENSOR LUMINOSIDAD (LDR) */}
          <g className="cursor-pointer" onClick={() => onSelect('ldr')}>
            {isSelected('ldr') && <circle cx={ldrX} cy={ldrY} r="15" fill="#ff8f70" fillOpacity="0.2" />}
            <rect x={ldrX - 9} y={ldrY - 6} width="18" height="12" rx="3" fill="#0f172a" stroke="#ff8f70" strokeWidth="1.5" />
            <circle cx={ldrX} cy={ldrY} r="3.6" fill="#ff8f70" />
          </g>

          {/* 7. SENSOR TEMP / HR */}
          <g className="cursor-pointer" onClick={() => onSelect('temp')}>
            <line x1={tempTopX} y1={tempTopY} x2={tempX} y2={tempY - 12} stroke="#94a3b8" strokeWidth="1.4" />
            {isSelected('temp') && <circle cx={tempX} cy={tempY} r="18" fill="#54e5b1" fillOpacity="0.18" />}
            <rect
              x={tempX - 9}
              y={tempY - 12}
              width="18"
              height="24"
              rx="5"
              fill={tempDanger ? '#4c0519' : '#132638'}
              stroke={tempDanger ? '#f43f5e' : '#54e5b1'}
              strokeWidth="1.6"
            />
            <line x1={tempX - 4} y1={tempY - 4} x2={tempX + 4} y2={tempY - 4} stroke="#cbd5e1" strokeWidth="1" />
            <line x1={tempX - 4} y1={tempY} x2={tempX + 4} y2={tempY} stroke="#cbd5e1" strokeWidth="1" />
            <circle cx={tempX} cy={tempY + 6} r="2.2" fill={tempDanger ? '#f43f5e' : '#54e5b1'} />
          </g>

          {/* 8. COMEDERO LINEAL CENTRAL */}
          <g>
            {/* Cara frontal derecha */}
            <polygon points={pts([[6.1, 2.85, 0], [6.1, 3.85, 0], [6.1, 3.85, 0.42], [6.1, 2.85, 0.42]])} fill="#473018" stroke="#92400e" strokeWidth="1" />
            {/* Cara frontal izquierda */}
            <polygon points={pts([[2.1, 3.85, 0], [6.1, 3.85, 0], [6.1, 3.85, 0.42], [2.1, 3.85, 0.42]])} fill="#6c451f" stroke="#b45309" strokeWidth="1" />
            {/* Interior con alimento dorado */}
            <polygon points={pts([[2.1, 2.85, 0.42], [6.1, 2.85, 0.42], [6.1, 3.85, 0.42], [2.1, 3.85, 0.42]])} fill="#d97706" stroke="#fbbf24" strokeWidth="1" />
            <line
              x1={iso(2.3, 3.35, 0.56)[0]}
              y1={iso(2.3, 3.35, 0.56)[1]}
              x2={iso(5.9, 3.35, 0.56)[0]}
              y2={iso(5.9, 3.35, 0.56)[1]}
              stroke="#94a3b8"
              strokeWidth="2"
            />
          </g>

          {/* 9. CONO DE CALOR + FOCO CALEFACTOR 12V */}
          {actuators.calefactor && (
            <g className="pt-coop-lamp-glow pointer-events-none">
              <ellipse cx={lampFloorX} cy={lampFloorY} rx="78" ry="38" fill={`url(#floor-heat-${uid})`} />
              <polygon
                points={`${lampX - 18},${lampY + 8} ${lampX + 18},${lampY + 8} ${lampFloorX + 70},${lampFloorY} ${lampFloorX - 70},${lampFloorY}`}
                fill={`url(#lamp-cone-${uid})`}
              />
            </g>
          )}
          <g className="cursor-pointer" onClick={() => onSelect('heat')}>
            <line x1={lampTopX} y1={lampTopY} x2={lampX} y2={lampY - 12} stroke="#94a3b8" strokeWidth="1.6" />
            {isSelected('heat') && <circle cx={lampX} cy={lampY} r="28" fill="#fb923c" fillOpacity="0.16" stroke="#fb923c" strokeDasharray="3 3" />}
            {/* Campana metálica */}
            <path
              d={`M${lampX - 20},${lampY + 6} Q${lampX},${lampY - 22} ${lampX + 20},${lampY + 6} Z`}
              fill={actuators.calefactor ? '#7c2d12' : '#334155'}
              stroke={actuators.calefactor ? '#fdba74' : '#64748b'}
              strokeWidth="1.6"
            />
            <ellipse
              cx={lampX}
              cy={lampY + 7}
              rx="20"
              ry="7"
              fill={actuators.calefactor ? '#fbbf24' : '#1e293b'}
              filter={actuators.calefactor ? `url(#soft-glow-${uid})` : undefined}
            />
            {actuators.calefactor && (
              <g stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" fill="none" className="pt-coop-heat-wave">
                <path d={`M${lampX - 10},${lampY + 28} Q${lampX - 14},${lampY + 22} ${lampX - 10},${lampY + 16}`} />
                <path d={`M${lampX + 10},${lampY + 30} Q${lampX + 14},${lampY + 24} ${lampX + 10},${lampY + 18}`} />
              </g>
            )}
          </g>

          {/* 10. TANQUE DE AGUA + TUBERÍA + MINIBOMBA + PLATO + HC-SR04 */}
          <g className="cursor-pointer" onClick={() => onSelect('waterTank')}>
            {/* Base elevada */}
            <polygon points={pts([[8.35, 0.75, 0.55], [9.55, 0.75, 0.55], [9.55, 1.95, 0.55], [8.35, 1.95, 0.55]])} fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <polygon points={pts([[8.35, 1.95, 0], [9.55, 1.95, 0], [9.55, 1.95, 0.55], [8.35, 1.95, 0.55]])} fill="#0f172a" stroke="#334155" strokeWidth="1" />
            <polygon points={pts([[9.55, 0.75, 0], [9.55, 1.95, 0], [9.55, 1.95, 0.55], [9.55, 0.75, 0.55]])} fill="#132238" stroke="#334155" strokeWidth="1" />

            {isSelected('waterTank') && <ellipse cx={tankBaseX} cy={tankBaseY - 30} rx="36" ry="44" fill="#4ed7ff" fillOpacity="0.12" stroke="#4ed7ff" strokeDasharray="4 3" />}

            {/* Cuerpo translúcido */}
            <ellipse cx={tankBaseX} cy={tankBaseY} rx="24" ry="11" fill="#071222" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.2" />
            {/* Agua interior */}
            <rect x={tankBaseX - 22} y={waterTopY} width="44" height={tankFillPx} fill={`url(#water-body-${uid})`} />
            <ellipse cx={tankBaseX} cy={tankBaseY} rx="22" ry="9.5" fill="#0369a1" />
            <ellipse cx={tankBaseX} cy={waterTopY} rx="22" ry="9" fill={waterDanger ? '#fb7185' : '#7dd3fc'} fillOpacity="0.92" />
            {/* Vidrio exterior */}
            <rect x={tankBaseX - 24} y={tankTopY} width="48" height={tankMaxPx} fill="rgba(186,230,253,0.06)" stroke="#7dd3fc" strokeOpacity="0.55" strokeWidth="1.2" />
            <ellipse cx={tankTopX} cy={tankTopY} rx="24" ry="10.5" fill="#0f1e35" stroke="#7dd3fc" strokeOpacity="0.7" strokeWidth="1.4" />
            <path d={`M${tankBaseX - 15},${tankTopY + 8} V${tankBaseY - 4}`} stroke="#ffffff" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* Tubería Tanque -> Minibomba -> Plato */}
          <g fill="none" strokeLinecap="round">
            <path d={`M${tankBaseX - 8},${tankBaseY + 6} Q${pumpX + 16},${tankBaseY + 18} ${pumpX + 4},${pumpY}`} stroke="#0369a1" strokeOpacity="0.4" strokeWidth="6" />
            <path d={`M${pumpX - 6},${pumpY + 4} Q${(pumpX + dishX) / 2 + 12},${dishY + 20} ${dishX + 12},${dishY + 2}`} stroke="#0369a1" strokeOpacity="0.4" strokeWidth="6" />
            <path
              d={`M${tankBaseX - 8},${tankBaseY + 6} Q${pumpX + 16},${tankBaseY + 18} ${pumpX + 4},${pumpY}`}
              stroke={actuators.bomba ? '#4ed7ff' : '#334155'}
              strokeWidth="2.4"
              className={actuators.bomba ? 'pt-coop-flow' : ''}
            />
            <path
              d={`M${pumpX - 6},${pumpY + 4} Q${(pumpX + dishX) / 2 + 12},${dishY + 20} ${dishX + 12},${dishY + 2}`}
              stroke={actuators.bomba ? '#4ed7ff' : '#334155'}
              strokeWidth="2.4"
              className={actuators.bomba ? 'pt-coop-flow' : ''}
            />
          </g>

          {/* Minibomba de agua */}
          <g className="cursor-pointer" onClick={() => onSelect('pump')}>
            {isSelected('pump') && <circle cx={pumpX} cy={pumpY} r="22" fill="#4ed7ff" fillOpacity="0.18" stroke="#4ed7ff" strokeDasharray="3 3" />}
            <rect
              x={pumpX - 15}
              y={pumpY - 11}
              width="30"
              height="20"
              rx="6"
              fill={actuators.bomba ? '#0284c7' : '#1e293b'}
              stroke={actuators.bomba ? '#7dd3fc' : '#64748b'}
              strokeWidth="1.6"
              filter={actuators.bomba ? `url(#soft-glow-${uid})` : undefined}
            />
            <circle cx={pumpX} cy={pumpY - 1} r="5.5" fill={actuators.bomba ? '#e0f2fe' : '#475569'} className={actuators.bomba ? 'pt-coop-siren-pulse' : ''} />
          </g>

          {/* Bebedero (plato) + Sensor ultrasónico HC-SR04 */}
          <g className="cursor-pointer" onClick={() => onSelect('ultrasonic')}>
            {isSelected('ultrasonic') && <circle cx={dishX} cy={dishY - 8} r="28" fill="#7dd3fc" fillOpacity="0.15" stroke="#7dd3fc" strokeDasharray="3 3" />}
            {/* Plato con agua */}
            <ellipse cx={dishX} cy={dishY + 4} rx="22" ry="10.5" fill="#1e293b" stroke="#64748b" strokeWidth="1.4" />
            <ellipse cx={dishX} cy={dishY + 1} rx="18" ry="8" fill={waterDanger ? '#e11d48' : '#0ea5e9'} fillOpacity={hasWater ? 0.85 : 0.35} />
            {/* Soporte + HC-SR04 */}
            <line x1={dishX - 18} y1={dishY + 2} x2={usX - 14} y2={usY} stroke="#64748b" strokeWidth="1.6" />
            <line x1={usX - 14} y1={usY} x2={usX + 6} y2={usY} stroke="#64748b" strokeWidth="1.6" />
            <rect x={usX - 8} y={usY - 5} width="20" height="10" rx="2.5" fill="#0369a1" stroke="#7dd3fc" strokeWidth="1.2" />
            <circle cx={usX - 3} cy={usY} r="2.4" fill="#cbd5e1" />
            <circle cx={usX + 7} cy={usY} r="2.4" fill="#cbd5e1" />
            {/* Ondas ultrasónicas animadas */}
            <g fill="none" stroke="#7dd3fc" strokeWidth="1.3">
              <path d={`M${usX - 5},${usY + 8} Q${usX + 2},${usY + 13} ${usX + 9},${usY + 8}`} className="pt-coop-sonar-1" />
              <path d={`M${usX - 8},${usY + 14} Q${usX + 2},${usY + 21} ${usX + 12},${usY + 14}`} className="pt-coop-sonar-2" />
            </g>
          </g>

          {/* 11. TOLVA DOSIFICADORA (HX711 + SERVO MG996R) */}
          <g className="cursor-pointer" onClick={() => onSelect('tolva')}>
            {isSelected('tolva') && <ellipse cx={hopCenterX} cy={hopChuteY - 12} rx="38" ry="48" fill="#f59e0b" fillOpacity="0.14" stroke="#f59e0b" strokeDasharray="4 3" />}
            {/* Plataforma balanza HX711 */}
            <polygon points={pts([[6.05, 3.0, 0.14], [7.25, 3.0, 0.14], [7.25, 4.1, 0.14], [6.05, 4.1, 0.14]])} fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
            <polygon points={pts([[6.05, 4.1, 0], [7.25, 4.1, 0], [7.25, 4.1, 0.14], [6.05, 4.1, 0.14]])} fill="#0f172a" stroke="#475569" strokeWidth="1" />
            {/* Plato con alimento */}
            <ellipse cx={hopCenterX} cy={hopCenterY - 6} rx="22" ry="9" fill="#b45309" stroke="#fbbf24" strokeWidth="1.2" />
            <ellipse cx={hopCenterX} cy={hopCenterY - 8} rx={11 + clampedFood * 8} ry={4 + clampedFood * 3} fill="#fcd34d" />

            {/* Pellets cayendo si el servo está abierto */}
            {actuators.tolvaAbierta && (
              <g fill="#fde047">
                <circle cx={hopChuteX - 3} cy={hopChuteY + 4} r="2.2" className="pt-coop-pellet-1" />
                <circle cx={hopChuteX + 2} cy={hopChuteY + 2} r="2" className="pt-coop-pellet-2" />
                <circle cx={hopChuteX} cy={hopChuteY + 6} r="2.2" className="pt-coop-pellet-3" />
              </g>
            )}

            {/* Servo MG996R en la boquilla */}
            <rect x={hopChuteX + 10} y={hopChuteY - 12} width="12" height="9" rx="2" fill="#0f172a" stroke="#4ed7ff" strokeWidth="1.2" />
            <line
              x1={hopChuteX + 10}
              y1={hopChuteY - 7}
              x2={hopChuteX + (actuators.tolvaAbierta ? 4 : -4)}
              y2={hopChuteY + (actuators.tolvaAbierta ? -13 : -4)}
              stroke="#4ed7ff"
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            {/* Cuerpo cónico de la tolva */}
            <path
              d={`M${hopTopX - 24},${hopTopY} L${hopTopX + 24},${hopTopY} L${hopChuteX + 10},${hopChuteY - 8} L${hopChuteX - 10},${hopChuteY - 8} Z`}
              fill="#1e293b"
              stroke="#fbbf24"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Ventana de nivel de grano */}
            <path
              d={`M${hopTopX - 21 + (1 - clampedFood) * 10},${hopTopY + (1 - clampedFood) * (hopChuteY - 8 - hopTopY)} L${hopTopX + 21 - (1 - clampedFood) * 10},${hopTopY + (1 - clampedFood) * (hopChuteY - 8 - hopTopY)} L${hopChuteX + 8},${hopChuteY - 10} L${hopChuteX - 8},${hopChuteY - 10} Z`}
              fill={`url(#hopper-grad-${uid})`}
            />
            <ellipse cx={hopTopX} cy={hopTopY} rx="24" ry="8.5" fill="#78350f" stroke="#fcd34d" strokeWidth="1.4" />
          </g>

          {/* 12. SENSOR GASES MQ-135 (NH3 / CO2) */}
          <g className="cursor-pointer" onClick={() => onSelect('gas')}>
            <line x1={gasX} y1={gasY + 26} x2={gasX} y2={gasY + 8} stroke="#64748b" strokeWidth="2.2" />
            {isSelected('gas') && <circle cx={gasX} cy={gasY - 2} r="18" fill={gasDanger ? '#f43f5e' : '#ffcf5a'} fillOpacity="0.18" />}
            <rect
              x={gasX - 10}
              y={gasY - 12}
              width="20"
              height="20"
              rx="4"
              fill={gasDanger ? '#4c0519' : '#1e293b'}
              stroke={gasDanger ? '#f43f5e' : '#ffcf5a'}
              strokeWidth="1.6"
            />
            <circle cx={gasX} cy={gasY - 2} r="5" fill={gasDanger ? '#f43f5e' : '#ffcf5a'} fillOpacity="0.85" />
          </g>

          {/* 13. MÓDULO DE RELÉS 8 CANALES + ESP32 (FRONTAL IZQUIERDO) */}
          <g className="cursor-pointer" onClick={() => onSelect('relays')}>
            {isSelected('relays') && <circle cx={relayX} cy={relayY} r="34" fill="#4ed7ff" fillOpacity="0.14" stroke="#4ed7ff" strokeDasharray="3 3" />}
            <g transform={`translate(${relayX.toFixed(1)}, ${relayY.toFixed(1)}) skewY(27.3) scale(0.9, 1)`}>
              <rect x="-32" y="-14" width="64" height="28" rx="4" fill="#0b1526" stroke="#4ed7ff" strokeOpacity="0.7" strokeWidth="1.6" />
              <text x="-26" y="-5" fill="#94a3b8" fontSize="5.4" fontWeight="700" fontFamily="ui-monospace, monospace">
                RELÉS 8CH · ESP32
              </text>
              {/* 8 LEDs de canal (CH1-CH4 reflejan actuadores, CH5-CH8 reserva) */}
              {[
                { on: actuators.calefactor, c: '#fb923c' },
                { on: fan1On, c: '#54e5b1' },
                { on: fan2On, c: '#4ed7ff' },
                { on: actuators.bomba, c: '#38bdf8' },
                { on: false, c: '#64748b' },
                { on: false, c: '#64748b' },
                { on: false, c: '#64748b' },
                { on: false, c: '#64748b' },
              ].map((ch, idx) => (
                <rect
                  key={`led-${idx}`}
                  x={-26 + idx * 6.8}
                  y="2"
                  width="4.4"
                  height="7"
                  rx="1"
                  fill={ch.on ? ch.c : '#1e293b'}
                  stroke={ch.on ? '#ffffff' : '#334155'}
                  strokeWidth="0.5"
                />
              ))}
            </g>
          </g>

          {/* 14. SIRENA / BALIZA (ESQUINA SUPERIOR DERECHA) */}
          <g className="cursor-pointer" onClick={() => onSelect('siren')}>
            <line x1={sirenX} y1={sirenY + 14} x2={sirenX} y2={sirenY + 32} stroke="#64748b" strokeWidth="2.4" />
            {(sirenActive || isSelected('siren')) && (
              <circle
                cx={sirenX}
                cy={sirenY}
                r="22"
                fill="#f43f5e"
                fillOpacity={sirenActive ? 0.25 : 0.14}
                stroke="#f43f5e"
                strokeWidth="1.5"
                className={sirenActive ? 'pt-coop-siren-pulse' : ''}
              />
            )}
            <path
              d={`M${sirenX - 9},${sirenY + 10} V${sirenY - 2} C${sirenX - 9},${sirenY - 12} ${sirenX + 9},${sirenY - 12} ${sirenX + 9},${sirenY - 2} V${sirenY + 10} Z`}
              fill={sirenActive ? '#f43f5e' : '#334155'}
              stroke={sirenActive ? '#fecdd3' : '#64748b'}
              strokeWidth="1.5"
            />
            <rect x={sirenX - 11} y={sirenY + 9} width="22" height="5" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="1" />
          </g>

          {/* 15. TECHO TRASLÚCIDO EN CORTE (OPCIONAL) */}
          {showRoof && (
            <g className="pointer-events-none">
              <polygon
                points={pts([[0, 0, 3.3], [10, 0, 3.3], [10, 3.2, 4.9], [0, 3.2, 4.9]])}
                fill={blueprintMode ? 'rgba(56,189,248,0.09)' : 'rgba(148,163,184,0.06)'}
                stroke={blueprintMode ? '#7dd3fc' : '#94a3b8'}
                strokeOpacity="0.32"
                strokeWidth="1.2"
              />
              <polygon
                points={pts([[0, 3.2, 4.9], [10, 3.2, 4.9], [10, 6.4, 3.3], [0, 6.4, 3.3]])}
                fill={blueprintMode ? 'rgba(56,189,248,0.05)' : 'rgba(148,163,184,0.03)'}
                stroke={blueprintMode ? '#7dd3fc' : '#94a3b8'}
                strokeOpacity="0.24"
                strokeDasharray="5 4"
                strokeWidth="1.1"
              />
            </g>
          )}

          {/* 16. ETIQUETAS Y LÍNEAS GUÍA DE PLANO */}
          {showLabels &&
            callouts.map((c) => {
              const active = isSelected(c.id);
              const px = c.top ? c.lx + 90 : c.right ? c.tx : c.tx;
              const py = c.top ? c.ly + 36 : c.ly + 20;
              return (
                <g key={c.id} className="cursor-pointer" onClick={() => onSelect(c.id)}>
                  {/* Línea guía */}
                  <polyline
                    points={
                      c.top
                        ? `${px},${py} ${px},${py + 18} ${c.ax},${c.ay}`
                        : c.right
                          ? `${c.tx},${py} ${c.tx - 24},${py} ${c.ax},${c.ay}`
                          : `${c.tx},${py} ${c.tx + 24},${py} ${c.ax},${c.ay}`
                    }
                    fill="none"
                    stroke={active ? c.color : 'rgba(148,163,184,0.45)'}
                    strokeWidth={active ? 1.8 : 1.1}
                    strokeDasharray={active ? undefined : '3 3'}
                  />
                  {/* Punto ancla */}
                  <circle cx={c.ax} cy={c.ay} r={active ? 4.4 : 3} fill={c.color} stroke="#08111f" strokeWidth="1.4" />

                  {/* Pastilla de texto */}
                  <rect
                    x={c.lx}
                    y={c.ly}
                    width="180"
                    height="38"
                    rx="10"
                    fill={active ? '#13243b' : '#0a1322'}
                    fillOpacity="0.94"
                    stroke={active ? c.color : 'rgba(255,255,255,0.12)'}
                    strokeWidth={active ? 1.6 : 1}
                  />
                  <circle cx={c.lx + 16} cy={c.ly + 19} r="9" fill={c.color} fillOpacity="0.18" />
                  <text x={c.lx + 16} y={c.ly + 22.5} textAnchor="middle" fill={c.color} fontSize="8.5" fontWeight="800">
                    {c.num}
                  </text>
                  <text x={c.lx + 32} y={c.ly + 16} fill="#f8fafc" fontSize="10.2" fontWeight="700">
                    {c.label}
                  </text>
                  <text x={c.lx + 32} y={c.ly + 29} fill={c.color} fontSize="8.6" fontWeight="600">
                    {c.sub}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>
    </div>
  );
}

export default function ActuatorsView({
  isSim,
  hasData,
  hasWater,
  telemetry,
  waterCm,
  waterMaxCm,
  waterMinAlertPct,
  waterStopPct,
  foodUnit,
  foodUnits,
  foodConfig,
  rangos,
  actuators,
  fanEval,
  activeLot,
  semanaActual,
  hasCriticalAlarm = false,
  onToggleCalefactor,
  onToggleHeatMode,
  onToggleFan,
  onToggleFanMode,
  onToggleFanFault,
  onTriggerHeatSpike,
  onResetFanTest,
  onToggleBomba,
  onToggleBombaMode,
  onToggleTolva,
  onToggleTolvaMode,
  onSetAllModes,
  onBackToDashboard,
  onOpenAlarms,
}) {
  const [selectedId, setSelectedId] = useState('heat');
  const [showLabels, setShowLabels] = useState(true);
  const [showRoof, setShowRoof] = useState(true);
  const [blueprintMode, setBlueprintMode] = useState(false);
  const [simSirenTest, setSimSirenTest] = useState(false);

  const waterPct = hasWater && Number.isFinite(waterCm) ? Math.max(0, Math.min(100, (waterCm / waterMaxCm) * 100)) : 0;
  const foodPct = hasData ? Math.max(0, Math.min(1, telemetry.alimento / foodConfig.maxKg)) : 0;
  const unitCfg = foodUnits[foodUnit] || foodUnits.g;
  const foodLabel = `${unitCfg.format(telemetry.alimento * unitCfg.factor)} ${unitCfg.label}`;

  const allAuto =
    actuators.heatMode === 'auto' &&
    actuators.fanMode === 'auto' &&
    actuators.bombaMode === 'auto' &&
    actuators.tolvaMode === 'auto';
  const autoCount = [actuators.heatMode, actuators.fanMode, actuators.bombaMode, actuators.tolvaMode].filter((m) => m === 'auto').length;

  const sirenActive = hasCriticalAlarm || (isSim && simSirenTest);
  const fan1On = actuators.fan1 && !actuators.fan1Fault;
  const fan2On = actuators.fan2 && !actuators.fan2Fault;

  const partDetails = useMemo(
    () => ({
      fan1: {
        title: 'Ventilador 1 (Extractor principal · V1)',
        zone: 'Hastial izquierdo · parte trasera alta',
        desc: 'Extrae calor, humedad y amoníaco acumulado. Opera en etapa 1 o junto a V2 en etapa 2 crítica.',
        status: actuators.fan1Fault ? 'Dañado / Sin respuesta' : fan1On ? 'Encendido' : 'Apagado',
        meta: `Modo ${actuators.fanMode.toUpperCase()}`,
      },
      fan2: {
        title: 'Ventilador 2 (Extractor redundante · V2)',
        zone: 'Hastial izquierdo · parte frontal alta',
        desc: 'Respaldo obligatorio si falla V1 y refuerzo automático cuando temperatura, NH₃ o CO₂ suben al umbral crítico.',
        status: actuators.fan2Fault ? 'Dañado / Sin respuesta' : fan2On ? 'Encendido' : 'Apagado',
        meta: `Modo ${actuators.fanMode.toUpperCase()}`,
      },
      heat: {
        title: 'Foco calefactor 12V',
        zone: 'Suspendido al centro sobre la zona de cama',
        desc: 'Irradia calor directo en la zona central para mantener el rango térmico ideal según la semana del lote.',
        status: actuators.calefactor ? 'Encendido' : 'Apagado',
        meta: hasData ? `${telemetry.temperatura.toFixed(1)} °C (ideal ${rangos.temperatura[0]}–${rangos.temperatura[1]} °C)` : 'Sin lectura',
      },
      temp: {
        title: 'Sensor Temperatura y Humedad (DHT / SHT)',
        zone: 'Colgado del riel longitudinal a altura de aves',
        desc: 'Mide temperatura ambiente (°C) y humedad relativa (%) para gobernar la calefacción y la ventilación.',
        status: hasData ? `${telemetry.temperatura.toFixed(1)} °C · ${telemetry.humedad.toFixed(1)}%` : 'Esperando lectura',
        meta: `Rango sem. ${semanaActual}: ${rangos.temperatura[0]}–${rangos.temperatura[1]} °C`,
      },
      gas: {
        title: 'Sensor de Gases (MQ-135 · NH₃ / CO₂)',
        zone: 'Poste frontal izquierdo a nivel respiratorio',
        desc: 'Detecta concentración de amoníaco y calidad de aire para activar los extractores antes de afectar a las aves.',
        status: hasData ? `NH₃ ${telemetry.amoniaco.toFixed(1)} ppm · CO₂ ${Math.round(telemetry.calidad_aire)} ppm` : 'Esperando lectura',
        meta: `Máx ideal: ${rangos.amoniaco[1]} ppm NH₃`,
      },
      ldr: {
        title: 'Sensor de Luminosidad (LDR)',
        zone: 'Travesaño superior del muro longitudinal',
        desc: 'Supervisa la intensidad lumínica dentro del galpón (lux) para evaluar iluminación natural o artificial.',
        status: hasData ? `${Math.round(telemetry.luminosidad)} lux` : 'Esperando lectura',
        meta: `Rango: ${rangos.luminosidad[0]}–${rangos.luminosidad[1]} lux`,
      },
      tolva: {
        title: 'Tolva dosificadora (HX711 + Servo MG996R)',
        zone: 'Sector derecho medio sobre celda de carga',
        desc: 'La celda HX711 mide el peso real en el plato; el servo MG996R abre o cierra la compuerta de la tolva.',
        status: actuators.tolvaAbierta ? 'Abierta (90°)' : 'Cerrada (0°)',
        meta: hasData ? `Peso: ${foodLabel}` : 'Esperando lectura',
      },
      waterTank: {
        title: 'Tanque de reserva de agua',
        zone: 'Esquina trasera derecha en base elevada',
        desc: 'Alimenta por gravedad/impulso a la minibomba para reponer el nivel del bebedero sin intervención manual.',
        status: hasWater ? `${Math.round(waterPct)}% (${waterCm.toFixed(1)} cm)` : 'Esperando nivel',
        meta: `Corte automático al ${waterStopPct}%`,
      },
      pump: {
        title: 'Minibomba de agua',
        zone: 'Base derecha entre tanque y plato bebedero',
        desc: 'Se enciende cuando el nivel detectado por HC-SR04 cae por debajo del mínimo y se apaga al alcanzar el tope.',
        status: actuators.bomba ? 'Bombeando' : 'En espera',
        meta: `Activa < ${waterMinAlertPct}% · Para ≥ ${waterStopPct}%`,
      },
      ultrasonic: {
        title: 'Plato bebedero + Sensor ultrasónico HC-SR04',
        zone: 'Sector frontal derecho a altura de suelo',
        desc: 'Emite pulsos ultrasónicos hacia la superficie del agua para calcular la altura en centímetros sin mojar el sensor.',
        status: hasWater ? `${waterCm.toFixed(1)} cm (${Math.round(waterPct)}%)` : 'Esperando eco',
        meta: `Altura útil: ${waterMaxCm} cm`,
      },
      relays: {
        title: 'Módulo de relés (8 CH) + ESP32',
        zone: 'Borde frontal izquierdo exterior del galpón',
        desc: 'Aísla la lógica del ESP32 frente a las cargas de foco, ventiladores y bomba. La asignación de canales se ajusta en C++.',
        status: 'Mapa lógico activo',
        meta: 'CH1–CH4 asignados · MG996R por PWM',
      },
      siren: {
        title: 'Sirena / Baliza de emergencia',
        zone: 'Poste superior derecho del galpón',
        desc: 'Señalización visual y sonora ligada al motor de alarmas críticas del panel PolloTech.',
        status: sirenActive ? 'Activa' : 'En espera',
        meta: isSim ? 'Prueba visual disponible en SIM' : 'Sincronizada con Alarmas',
      },
    }),
    [actuators, fan1On, fan2On, hasData, hasWater, telemetry, rangos, semanaActual, foodLabel, waterPct, waterCm, waterStopPct, waterMinAlertPct, waterMaxCm, sirenActive, isSim]
  );

  const selectedDetail = partDetails[selectedId] || partDetails.heat;

  // Mapa visual de referencia de 8 canales (ajustable según cableado real en C++)
  const relayChannels = [
    { ch: 'CH1', name: 'Foco calefactor', on: actuators.calefactor, color: '#fb923c' },
    { ch: 'CH2', name: 'Ventilador 1 (V1)', on: fan1On, fault: actuators.fan1Fault, color: '#54e5b1' },
    { ch: 'CH3', name: 'Ventilador 2 (V2)', on: fan2On, fault: actuators.fan2Fault, color: '#4ed7ff' },
    { ch: 'CH4', name: 'Minibomba agua', on: actuators.bomba, color: '#38bdf8' },
    { ch: 'CH5', name: 'Reserva / Luz', on: false, spare: true, color: '#64748b' },
    { ch: 'CH6', name: 'Reserva', on: false, spare: true, color: '#64748b' },
    { ch: 'CH7', name: 'Reserva', on: false, spare: true, color: '#64748b' },
    { ch: 'CH8', name: 'Reserva', on: false, spare: true, color: '#64748b' },
  ];

  const cardBase = (id) =>
    `group relative cursor-pointer overflow-hidden rounded-2xl border p-4 transition duration-200 ${
      selectedId === id
        ? 'border-[#4ed7ff]/55 bg-[#14233b] shadow-[0_0_24px_rgba(78,215,255,0.14)]'
        : 'border-white/[.08] bg-[#101b2d]/90 hover:border-white/[.2]'
    }`;

  return (
    <div className="space-y-5 py-7">
      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className={`mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[.22em] ${isSim ? 'text-[#4ed7ff]' : 'text-[#54e5b1]'}`}>
            <Layers size={13} />
            Plano físico 3D · {activeLot?.codigo ?? 'Galpón 1'}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Actuadores y relés
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Maqueta en corte del galpón con ubicación de sensores, actuadores y el estado lógico de los relés.
            Haz clic en cualquier elemento del plano o en las tarjetas para inspeccionarlo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Switch maestro Modo Automático (igual que en tu maqueta) */}
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0b1526] px-3.5 py-2">
            <div className="text-right leading-tight">
              <p className="text-xs font-semibold text-white">Modo Automático</p>
              <p className="text-[10px] text-slate-400">{autoCount}/4 en AUTO</p>
            </div>
            <ToggleSwitch
              checked={allAuto}
              onChange={() => onSetAllModes(allAuto ? 'manual' : 'auto')}
              activeColor="bg-[#4ed7ff]"
              label="Alternar modo automático en todos los actuadores"
            />
          </div>

          <button
            type="button"
            onClick={() => setBlueprintMode((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              blueprintMode
                ? 'border-[#4ed7ff]/50 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                : 'border-white/10 bg-white/[.04] text-slate-200 hover:border-white/25'
            }`}
          >
            <Layers size={14} />
            {blueprintMode ? 'Plano CAD' : 'Maqueta 3D'}
          </button>

          <button
            type="button"
            onClick={() => setShowRoof((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25"
          >
            {showRoof ? <Eye size={14} /> : <EyeOff size={14} />}
            Techo
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25"
          >
            <Info size={14} />
            Etiquetas
          </button>

          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.03] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/25 hover:text-white"
            >
              <ArrowLeft size={14} />
              Tablero
            </button>
          )}
        </div>
      </div>

      {/* BARRA DE PRUEBAS (SOLO MODO SIMULADOR) */}
      {isSim && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#4ed7ff]/30 bg-[#4ed7ff]/[0.07] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[#4ed7ff]">
            <FlaskConical size={15} />
            <span className="font-semibold">Banco de pruebas en la maqueta (SIM):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTriggerHeatSpike}
              className="flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/25"
            >
              <Zap size={12} />
              Pico calor / NH₃
            </button>
            <button
              type="button"
              onClick={() => onToggleFanFault(1)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                actuators.fan1Fault
                  ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                  : 'border-white/15 bg-white/[.04] text-slate-200 hover:border-rose-400/40'
              }`}
            >
              {actuators.fan1Fault ? 'Reparar V1' : 'Falla V1'}
            </button>
            <button
              type="button"
              onClick={() => onToggleFanFault(2)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                actuators.fan2Fault
                  ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                  : 'border-white/15 bg-white/[.04] text-slate-200 hover:border-rose-400/40'
              }`}
            >
              {actuators.fan2Fault ? 'Reparar V2' : 'Falla V2'}
            </button>
            <button
              type="button"
              onClick={() => setSimSirenTest((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                simSirenTest
                  ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                  : 'border-white/15 bg-white/[.04] text-slate-200 hover:border-rose-400/40'
              }`}
            >
              {simSirenTest ? 'Detener sirena' : 'Probar sirena'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSimSirenTest(false);
                onResetFanTest();
              }}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/[.04] px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:text-white"
            >
              <RotateCcw size={12} />
              Restaurar
            </button>
          </div>
        </div>
      )}

      {/* MAQUETA 3D PRINCIPAL */}
      <section className="overflow-hidden rounded-3xl border border-white/[.09] bg-[#0c1626] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-5 py-3.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#4ed7ff]">
              Granja experimental ITB · Galpón 1
            </p>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-white">
              Plano interactivo en corte ({blueprintMode ? 'Vista CAD' : 'Maqueta 3D'})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#54e5b1]" />
              Ventilación / Temp
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#fb923c]" />
              Calefacción / Tolva
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#4ed7ff]" />
              Agua / Relés
            </span>
          </div>
        </div>

        <CoopDiorama3D
          telemetry={telemetry}
          rangos={rangos}
          hasData={hasData}
          hasWater={hasWater}
          waterPct={waterPct}
          foodPct={foodPct}
          foodLabel={foodLabel}
          actuators={actuators}
          sirenActive={sirenActive}
          showLabels={showLabels}
          showRoof={showRoof}
          blueprintMode={blueprintMode}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />

        {/* Inspector inferior de la pieza seleccionada */}
        <div className="flex flex-col gap-3 border-t border-white/[.07] bg-[#08111f]/85 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-white">{selectedDetail.title}</span>
              <span className="rounded-md border border-white/10 bg-white/[.04] px-2 py-0.5 text-[10px] font-medium text-[#4ed7ff]">
                {selectedDetail.zone}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{selectedDetail.desc}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span className="rounded-xl border border-white/[.09] bg-[#101b2d] px-3 py-1.5 text-xs font-semibold text-white">
              {selectedDetail.status}
            </span>
            <span className="rounded-xl border border-white/[.07] bg-white/[.03] px-3 py-1.5 text-[11px] text-slate-400">
              {selectedDetail.meta}
            </span>
          </div>
        </div>
      </section>

      {/* TARJETAS 3×2 DE CONTROL (adaptadas de la maqueta de referencia) */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* 1. Ventilador 1 */}
        <article className={cardBase('fan1')} onClick={() => setSelectedId('fan1')}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${actuators.fan1Fault ? 'border-rose-500/40 bg-rose-500/15 text-rose-400' : fan1On ? 'border-[#54e5b1]/40 bg-[#54e5b1]/15 text-[#54e5b1]' : 'border-white/10 bg-white/[.04] text-slate-400'}`}>
                <Wind size={19} className={fan1On ? 'animate-pulse' : ''} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Ventilador 1 (V1)</h3>
                <p className="text-xs text-slate-400">
                  {actuators.fan1Fault ? 'Dañado / Sin respuesta' : fan1On ? 'Extracción activa' : 'En espera'}
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={fan1On}
              disabled={actuators.fan1Fault}
              onChange={() => onToggleFan(1)}
              activeColor="bg-[#54e5b1]"
              label="Encender o apagar Ventilador 1"
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">{fanEval.needed === 2 ? 'Etapa 2 obligatoria' : fanEval.needed === 1 ? 'Etapa 1 sugerida' : 'Ambiente normal'}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFanMode();
              }}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                actuators.fanMode === 'auto'
                  ? 'border-[#4ed7ff]/35 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
              }`}
            >
              {actuators.fanMode}
            </button>
          </div>
        </article>

        {/* 2. Ventilador 2 */}
        <article className={cardBase('fan2')} onClick={() => setSelectedId('fan2')}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${actuators.fan2Fault ? 'border-rose-500/40 bg-rose-500/15 text-rose-400' : fan2On ? 'border-[#4ed7ff]/40 bg-[#4ed7ff]/15 text-[#4ed7ff]' : 'border-white/10 bg-white/[.04] text-slate-400'}`}>
                <Wind size={19} className={fan2On ? 'animate-pulse' : ''} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Ventilador 2 (V2)</h3>
                <p className="text-xs text-slate-400">
                  {actuators.fan2Fault
                    ? 'Dañado / Sin respuesta'
                    : actuators.fan1Fault
                      ? fan2On ? 'Respaldo obligatorio ON' : 'Asignado como respaldo'
                      : fan2On ? 'Extracción activa' : 'Respaldo listo'}
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={fan2On}
              disabled={actuators.fan2Fault}
              onChange={() => onToggleFan(2)}
              activeColor="bg-[#4ed7ff]"
              label="Encender o apagar Ventilador 2"
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="truncate text-slate-500">Redundancia activa ante fallas</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFanMode();
              }}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                actuators.fanMode === 'auto'
                  ? 'border-[#4ed7ff]/35 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
              }`}
            >
              {actuators.fanMode}
            </button>
          </div>
        </article>

        {/* 3. Calefacción 12V */}
        <article className={cardBase('heat')} onClick={() => setSelectedId('heat')}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${actuators.calefactor ? 'border-amber-400/45 bg-amber-500/15 text-amber-300' : 'border-white/10 bg-white/[.04] text-slate-400'}`}>
                {actuators.calefactor ? <Lightbulb size={19} /> : <Thermometer size={19} />}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Calefacción 12V</h3>
                <p className="text-xs text-slate-400">
                  {actuators.calefactor ? 'Foco encendido' : 'Apagado'}
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={actuators.calefactor}
              onChange={onToggleCalefactor}
              activeColor="bg-amber-400"
              label="Encender o apagar calefacción"
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              {hasData ? `Actual ${telemetry.temperatura.toFixed(1)} °C · Ideal ${rangos.temperatura[0]}–${rangos.temperatura[1]} °C` : 'Esperando lectura °C'}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleHeatMode();
              }}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                actuators.heatMode === 'auto'
                  ? 'border-[#4ed7ff]/35 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
              }`}
            >
              {actuators.heatMode}
            </button>
          </div>
        </article>

        {/* 4. Minibomba de agua */}
        <article className={cardBase('pump')} onClick={() => setSelectedId('pump')}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${actuators.bomba ? 'border-[#4ed7ff]/45 bg-[#4ed7ff]/15 text-[#4ed7ff]' : 'border-white/10 bg-white/[.04] text-slate-400'}`}>
                <Droplets size={19} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Minibomba de agua</h3>
                <p className="text-xs text-slate-400">
                  {actuators.bomba ? 'Llenando bebedero' : 'Apagada'}
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={actuators.bomba}
              onChange={onToggleBomba}
              activeColor="bg-[#4ed7ff]"
              label="Encender o apagar minibomba"
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              {hasWater ? `HC-SR04: ${waterCm.toFixed(1)} cm (${Math.round(waterPct)}%)` : 'Esperando nivel HC-SR04'}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBombaMode();
              }}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                actuators.bombaMode === 'auto'
                  ? 'border-[#4ed7ff]/35 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
              }`}
            >
              {actuators.bombaMode}
            </button>
          </div>
        </article>

        {/* 5. Tolva dosificadora */}
        <article className={cardBase('tolva')} onClick={() => setSelectedId('tolva')}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${actuators.tolvaAbierta ? 'border-amber-400/45 bg-amber-500/15 text-amber-300' : 'border-white/10 bg-white/[.04] text-slate-400'}`}>
                <Wheat size={19} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Tolva dosificadora</h3>
                <p className="text-xs text-slate-400">
                  {hasData ? `${foodLabel} · ${actuators.tolvaAbierta ? 'Servo 90°' : 'Servo 0°'}` : 'HX711 + MG996R'}
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={actuators.tolvaAbierta}
              onChange={onToggleTolva}
              activeColor="bg-[#f59e0b]"
              label="Abrir o cerrar tolva dosificadora"
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              Objetivo {unitCfg.format(foodConfig.refillHighKg * unitCfg.factor)} {unitCfg.label}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleTolvaMode();
              }}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                actuators.tolvaMode === 'auto'
                  ? 'border-[#4ed7ff]/35 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
              }`}
            >
              {actuators.tolvaMode}
            </button>
          </div>
        </article>

        {/* 6. Sirena / Alertas críticas */}
        <article className={cardBase('siren')} onClick={() => setSelectedId('siren')}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${sirenActive ? 'border-rose-500/50 bg-rose-500/20 text-rose-400' : 'border-white/10 bg-white/[.04] text-slate-400'}`}>
                <Bell size={19} className={sirenActive ? 'animate-pulse' : ''} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Sirena / Alerta</h3>
                <p className={`text-xs ${sirenActive ? 'font-semibold text-rose-300' : 'text-slate-400'}`}>
                  {sirenActive ? 'Baliza disparada' : 'Sin alertas críticas'}
                </p>
              </div>
            </div>
            {onOpenAlarms && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenAlarms();
                }}
                className="rounded-lg border border-white/15 bg-white/[.04] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-[#4ed7ff]/40 hover:text-white"
              >
                Ver alarmas
              </button>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500">
            <span>Ligada a alarmas críticas del panel</span>
            {sirenActive ? (
              <span className="flex items-center gap-1 font-semibold text-rose-400">
                <AlertTriangle size={12} /> Activa
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 size={12} /> OK
              </span>
            )}
          </div>
        </article>
      </section>

      {/* MAPA LÓGICO DEL MÓDULO DE RELÉS (8 CANALES) */}
      <section className="rounded-3xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#4ed7ff]/30 bg-[#4ed7ff]/10 text-[#4ed7ff]">
              <Cpu size={17} />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-white">Módulo de relés (8 canales) · Mapa lógico</h3>
              <p className="text-[11px] text-slate-400">
                Referencia visual de salidas controladas por el ESP32; ajusta el orden exacto de pines cuando cierres el firmware C++.
              </p>
            </div>
          </div>
          <span className="rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
            Servo MG996R: PWM directo
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
          {relayChannels.map((item) => (
            <button
              key={item.ch}
              type="button"
              onClick={() => setSelectedId(item.ch === 'CH1' ? 'heat' : item.ch === 'CH2' ? 'fan1' : item.ch === 'CH3' ? 'fan2' : item.ch === 'CH4' ? 'pump' : 'relays')}
              className={`flex flex-col items-center rounded-xl border px-2 py-3 text-center transition ${
                item.fault
                  ? 'border-rose-500/45 bg-rose-500/10'
                  : item.on
                    ? 'border-white/25 bg-[#16263f] shadow-inner'
                    : 'border-white/[.06] bg-[#091220]/70 hover:border-white/15'
              }`}
            >
              <span
                className={`mb-2 h-2.5 w-2.5 rounded-full transition ${
                  item.fault
                    ? 'bg-rose-500 shadow-[0_0_10px_#f43f5e]'
                    : item.on
                      ? 'shadow-[0_0_10px_currentColor]'
                      : 'bg-slate-700'
                }`}
                style={item.on && !item.fault ? { backgroundColor: item.color, color: item.color } : undefined}
              />
              <span className="font-mono text-[11px] font-bold text-white">{item.ch}</span>
              <span className={`mt-0.5 text-[10px] leading-tight ${item.spare ? 'text-slate-600' : 'text-slate-300'}`}>
                {item.name}
              </span>
              <span className="mt-1.5 text-[9px] font-bold uppercase tracking-wider" style={{ color: item.fault ? '#fb7185' : item.on ? item.color : '#64748b' }}>
                {item.fault ? 'FALLA' : item.on ? 'ACTIVO' : item.spare ? 'LIBRE' : 'REPOSO'}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}