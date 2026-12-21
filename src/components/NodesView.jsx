import { useEffect, useId, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Database,
  HardDrive,
  Layers,
  Radio,
  RotateCcw,
  Router,
  Server,
  Terminal,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';

const NODES_CATALOG = [
  {
    id: 'ESP32-G1-01',
    shortLabel: 'G1-01',
    roleTitle: 'Nodo principal · Sensores y relés',
    subtitle: 'Nodo experimental ITB · Galpón 1',
    badge: 'DonPollo',
    network: 'DonPollo_Red',
    chip: 'ESP32-WROOM-32',
    freq: '240 MHz · Dual Core',
    defaultFlashMb: 4,
    defaultFw: 'v2.1.0',
    defaultIp: '192.168.4.12',
    defaultMac: 'A4:CF:12:8B:41:01',
    peripherals: ['DHT22/SHT', 'MQ-135', 'LDR', 'HX711', 'HC-SR04', 'Relés 12V', 'MG996R'],
  },
  {
    id: 'ESP32-G1-02',
    shortLabel: 'G1-02',
    roleTitle: 'Nodo secundario · AP y respaldo',
    subtitle: 'Enlace local Wi-Fi · Galpón 1',
    badge: 'Respaldo',
    network: 'DonPollo_Red',
    chip: 'ESP32-WROOM-32',
    freq: '240 MHz · SoftAP',
    defaultFlashMb: 4,
    defaultFw: 'v2.0.4',
    defaultIp: '192.168.4.1',
    defaultMac: 'A4:CF:12:8B:41:02',
    peripherals: ['SoftAP Local', 'Puente MQTT', 'Keepalive', 'Watchdog'],
  },
];

function formatUptime(totalSec) {
  if (!Number.isFinite(totalSec) || totalSec < 0) return '—';
  const s = Math.floor(totalSec);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${String(sec).padStart(2, '0')}s`;
  return `${m}m ${String(sec).padStart(2, '0')}s`;
}

function getRssiMeta(rssi) {
  if (!Number.isFinite(rssi)) {
    return { bars: 0, label: 'Sin lectura', color: '#64748b', textCls: 'text-slate-400' };
  }
  if (rssi >= -55) return { bars: 5, label: 'Excelente', color: '#54e5b1', textCls: 'text-[#54e5b1]' };
  if (rssi >= -67) return { bars: 4, label: 'Muy buena', color: '#34d399', textCls: 'text-emerald-300' };
  if (rssi >= -76) return { bars: 3, label: 'Estable', color: '#4ed7ff', textCls: 'text-[#4ed7ff]' };
  if (rssi >= -85) return { bars: 2, label: 'Débil', color: '#fbbf24', textCls: 'text-amber-300' };
  return { bars: 1, label: 'Crítica', color: '#f43f5e', textCls: 'text-rose-400' };
}

/** Icono isométrico de cubo wireframe flotante (esquina superior derecha) */
function WireframeCubeSvg({ accent = '#4ed7ff' }) {
  return (
    <svg viewBox="0 0 64 64" width={54} height={54} className="pt-node-cube overflow-visible">
      <polygon
        points="32,8 54,20 54,44 32,56 10,44 10,20"
        fill={accent}
        fillOpacity="0.06"
        stroke={accent}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polyline points="10,20 32,32 54,20" fill="none" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
      <line x1="32" y1="32" x2="32" y2="56" stroke={accent} strokeWidth="1.6" />
      <polyline
        points="10,44 32,32 54,44"
        fill="none"
        stroke={accent}
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <circle cx="32" cy="32" r="2.6" fill={accent} />
      <circle cx="32" cy="8" r="2.2" fill={accent} />
      <circle cx="54" cy="20" r="2" fill={accent} fillOpacity="0.8" />
      <circle cx="10" cy="20" r="2" fill={accent} fillOpacity="0.8" />
    </svg>
  );
}

/** Fondo de malla poligonal sutil estilo red IoT */
function HeroMeshBg({ accent = '#4ed7ff' }) {
  return (
    <svg
      viewBox="0 0 360 160"
      className="pointer-events-none absolute right-0 top-0 h-full w-[420px] opacity-30"
      preserveAspectRatio="xMaxYMid slice"
    >
      <g stroke={accent} strokeWidth="0.9" strokeOpacity="0.45" fill="none">
        <line x1="120" y1="20" x2="195" y2="58" />
        <line x1="195" y1="58" x2="265" y2="28" />
        <line x1="265" y1="28" x2="335" y2="62" />
        <line x1="195" y1="58" x2="230" y2="122" />
        <line x1="230" y1="122" x2="310" y2="132" />
        <line x1="265" y1="28" x2="310" y2="132" />
        <line x1="120" y1="20" x2="108" y2="96" />
        <line x1="108" y1="96" x2="195" y2="58" />
        <line x1="108" y1="96" x2="168" y2="148" />
        <line x1="168" y1="148" x2="230" y2="122" />
        <line x1="335" y1="62" x2="310" y2="132" />
      </g>
      <g fill={accent}>
        <circle cx="120" cy="20" r="2.2" />
        <circle cx="195" cy="58" r="2.8" />
        <circle cx="265" cy="28" r="2.3" />
        <circle cx="335" cy="62" r="2" />
        <circle cx="230" cy="122" r="2.6" />
        <circle cx="310" cy="132" r="2.1" />
        <circle cx="108" cy="96" r="2.1" />
        <circle cx="168" cy="148" r="2" />
      </g>
    </svg>
  );
}

/** Medidor animado de barras Wi-Fi RSSI */
function SignalBars({ bars, color }) {
  const heights = [35, 52, 68, 84, 100];
  return (
    <div className="flex h-8 items-end gap-1.5" aria-label={`Señal ${bars} de 5`}>
      {heights.map((h, i) => {
        const active = i < bars;
        return (
          <span
            key={h}
            style={{
              height: `${h}%`,
              backgroundColor: active ? color : 'rgba(148,163,184,0.18)',
              boxShadow: active ? `0 0 10px ${color}66` : 'none',
            }}
            className="w-2 rounded-sm transition-all duration-500"
          />
        );
      })}
    </div>
  );
}

/** Placa ESP32-WROOM-32 isométrica en 3D con 3 capas reales y paralaje de ratón */
function Esp32Board3D({ label = 'G1-01', online = true, accent = '#54e5b1', exploded = false, burst = false }) {
  const uid = useId().replace(/:/g, '');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: Number((-py * 18).toFixed(1)), y: Number((px * 22).toFixed(1)) });
  };

  const handleLeave = () => setTilt({ x: 0, y: 0 });

  const layerBaseTransform = exploded
    ? 'translateZ(-30px) translateY(22px)'
    : 'translateZ(-8px) translateY(4px)';
  const layerMidTransform = 'translateZ(0px) translateY(0px)';
  const layerTopTransform = exploded
    ? 'translateZ(42px) translateY(-22px)'
    : 'translateZ(10px) translateY(-4px)';

  return (
    <div
      className="pt-node-stage relative flex h-[148px] w-[196px] shrink-0 cursor-grab items-center justify-center active:cursor-grabbing"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      title="Pasa el mouse para inclinar en 3D"
    >
      {/* Halo inferior */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full blur-2xl transition-opacity duration-500"
        style={{
          backgroundColor: online ? accent : '#f43f5e',
          opacity: burst ? 0.42 : online ? 0.2 : 0.16,
        }}
      />

      <div
        className="pt-node-tilt pt-node-float relative h-[134px] w-[184px]"
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {/* Guías verticales visibles en modo explotado */}
        {exploded && (
          <svg viewBox="0 0 184 134" className="pointer-events-none absolute inset-0 h-full w-full opacity-55">
            <g stroke="#4ed7ff" strokeWidth="1" strokeDasharray="3 3">
              <line x1="60" y1="30" x2="60" y2="104" />
              <line x1="126" y1="32" x2="126" y2="102" />
              <line x1="92" y1="16" x2="92" y2="112" />
            </g>
          </svg>
        )}

        {/* CAPA 1: Base, sombra isométrica y pines */}
        <svg
          viewBox="0 0 184 134"
          className="pt-node-layer absolute inset-0 h-full w-full overflow-visible"
          style={{ transform: layerBaseTransform }}
        >
          <polygon points="22,74 96,34 166,68 92,108" fill="#040812" fillOpacity="0.68" />
          {/* Pines izquierdos */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const x = 34 + i * 7.8;
            const y = 78 + i * 3.8;
            return (
              <line
                key={`pl-${i}`}
                x1={x}
                y1={y}
                x2={x}
                y2={y + 10}
                stroke="#f5c542"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            );
          })}
          {/* Pines derechos */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const x = 104 + i * 7.8;
            const y = 101 - i * 4.2;
            return (
              <line
                key={`pr-${i}`}
                x1={x}
                y1={y}
                x2={x}
                y2={y + 10}
                stroke="#f5c542"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            );
          })}
          <polygon
            points="26,72 96,34 160,65 90,103"
            fill="#0b1322"
            stroke="#334155"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>

        {/* CAPA 2: PCB principal + pistas + antena + USB + LEDs */}
        <svg
          viewBox="0 0 184 134"
          className="pt-node-layer absolute inset-0 h-full w-full overflow-visible"
          style={{ transform: layerMidTransform }}
        >
          <defs>
            <linearGradient id={`pcb-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="60%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#091322" />
            </linearGradient>
          </defs>

          {/* Canto 3D inferior del PCB */}
          <polygon points="26,64 90,95 90,101 26,70" fill="#070d19" />
          <polygon points="90,95 160,57 160,63 90,101" fill="#0d1b2d" />

          {/* Superficie del PCB */}
          <polygon
            points="26,64 96,26 160,57 90,95"
            fill={`url(#pcb-${uid})`}
            stroke={online ? accent : '#f43f5e'}
            strokeOpacity="0.6"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Pistas doradas / cian */}
          <g fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.1">
            <polyline points="50,64 62,70 76,63" />
            <polyline points="58,58 72,65 86,58" />
            <polyline points="116,58 130,65 142,58" />
            <polyline points="90,34 104,41" />
          </g>

          {/* Pads dorados de borde */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <circle key={`padl-${i}`} cx={35 + i * 7.4} cy={67.5 + i * 3.5} r="1.4" fill="#fbbf24" />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <circle key={`padr-${i}`} cx={102 + i * 7.4} cy={88 - i * 4} r="1.4" fill="#fbbf24" />
          ))}

          {/* Puerto Micro-USB metálico (izquierda abajo) */}
          <g>
            <polygon points="34,70 48,77 56,72 42,65" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="0.6" />
            <polygon points="34,70 48,77 48,82 34,75" fill="#475569" />
            <polygon points="48,77 56,72 56,77 48,82" fill="#334155" />
          </g>

          {/* Botones EN / BOOT */}
          <polygon points="56,82 62,85 67,82 61,79" fill="#cbd5e1" />
          <polygon points="44,61 50,64 55,61 49,58" fill="#cbd5e1" />

          {/* Antena serpenteante Wi-Fi PCB */}
          <polyline
            points="126,48 132,45 137,48 142,45 147,48 151,46"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Ondas Wi-Fi animadas saliendo de la antena */}
          {online && (
            <g fill="none" stroke={accent} strokeLinecap="round">
              <path d="M138,34 Q152,32 154,44" strokeWidth="1.8" className="pt-node-wifi-1" />
              <path d="M136,24 Q161,21 164,41" strokeWidth="1.5" className="pt-node-wifi-2" />
            </g>
          )}

          {/* LEDs de estado */}
          <circle cx="67" cy="77" r="2.2" fill={online ? '#34d399' : '#f43f5e'} />
          <circle
            cx="75"
            cy="81"
            r="2.2"
            fill="#4ed7ff"
            className={online ? (burst ? 'pt-node-led-tx' : 'pt-node-led-rx') : 'opacity-20'}
          />
          <circle cx="83" cy="85" r="1.9" fill="#fbbf24" className={online ? 'pt-node-led-tx' : 'opacity-20'} />
        </svg>

        {/* CAPA 3: Blindaje metálico RF ESP-WROOM-32 */}
        <svg
          viewBox="0 0 184 134"
          className="pt-node-layer absolute inset-0 h-full w-full overflow-visible"
          style={{ transform: layerTopTransform }}
        >
          <defs>
            <linearGradient id={`shield-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="48%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <clipPath id={`shield-clip-${uid}`}>
              <polygon points="72,56 108,37 137,51 101,70" />
            </clipPath>
          </defs>

          {/* Laterales 3D del blindaje */}
          <polygon points="72,56 101,70 101,78 72,64" fill="#475569" stroke="#334155" strokeWidth="0.6" />
          <polygon points="101,70 137,51 137,59 101,78" fill="#334155" stroke="#1e293b" strokeWidth="0.6" />

          {/* Tapa superior metálica */}
          <polygon
            points="72,56 108,37 137,51 101,70"
            fill={`url(#shield-${uid})`}
            stroke="#f8fafc"
            strokeOpacity="0.6"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />

          {/* Destello diagonal metálico */}
          <g clipPath={`url(#shield-clip-${uid})`}>
            <rect x="65" y="34" width="22" height="44" fill="#ffffff" className="pt-node-sheen" />
          </g>

          {/* Grabado láser */}
          <g transform="translate(104, 53) rotate(-27) skewX(26)">
            <text
              x="0"
              y="-1"
              textAnchor="middle"
              fill="#0f172a"
              fillOpacity="0.82"
              fontSize="7"
              fontWeight="800"
              fontFamily="ui-monospace, monospace"
            >
              ESP32
            </text>
            <text
              x="0"
              y="7"
              textAnchor="middle"
              fill="#1e293b"
              fillOpacity="0.72"
              fontSize="5.2"
              fontWeight="700"
              fontFamily="ui-monospace, monospace"
            >
              {label}
            </text>
          </g>
        </svg>
      </div>

      {/* Etiqueta sutil en vista explotada */}
      {exploded && (
        <span className="pointer-events-none absolute -bottom-1 rounded-full border border-[#4ed7ff]/35 bg-[#08111f]/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#4ed7ff]">
          3 capas activas
        </span>
      )}
    </div>
  );
}

/** Diagrama interactivo de arquitectura Edge IoT con paquetes animados */
function ArchitectureFlow3D({
  selectedBlock,
  onSelectBlock,
  selectedNodeId,
  onSelectNode,
  isSim,
  online,
  wifiUp,
  brokerConnected,
  mqttUrl,
  mqttTopic,
  burst,
  actuators,
}) {
  const uid = useId().replace(/:/g, '');
  const edgeOk = online && wifiUp;
  const flowCls = burst ? 'pt-node-flow-fast' : 'pt-node-flow';
  const activeActCount =
    (actuators.calefactor ? 1 : 0) +
    (actuators.fan1 && !actuators.fan1Fault ? 1 : 0) +
    (actuators.fan2 && !actuators.fan2Fault ? 1 : 0) +
    (actuators.bomba ? 1 : 0) +
    (actuators.tolvaAbierta ? 1 : 0);

  const infoMap = {
    sensores: {
      title: 'Capa Física · Sensores',
      protocol: 'GPIO / I2C / ADC',
      target: 'Temp, HR, MQ-135 (NH₃/CO₂), LDR, HX711, HC-SR04',
      status: edgeOk ? 'Capturando lecturas' : 'Sin enlace con nodo',
      detail: 'Los sensores entregan datos crudos al ESP32-G1-01 para filtrado y control autónomo local.',
    },
    actuadores: {
      title: 'Capa Física · Actuadores',
      protocol: 'Relés / PWM Servo',
      target: `Foco 12V · V1/V2 · Minibomba · MG996R (${activeActCount} activos)`,
      status: activeActCount > 0 ? `${activeActCount} en operación` : 'En espera',
      detail: 'Reciben comandos locales del microcontrolador y órdenes manuales desde el tablero web vía MQTT.',
    },
    'ESP32-G1-01': {
      title: 'ESP32-G1-01 (Nodo Principal)',
      protocol: 'Wi-Fi · MQTT TCP',
      target: mqttTopic,
      status: edgeOk ? 'Publicando telemetría' : 'Desconectado',
      detail: 'Controla la lógica de histéresis del galpón (temperatura, ventilación redundante, nivel de agua y tolva).',
    },
    'ESP32-G1-02': {
      title: 'ESP32-G1-02 (SoftAP / Respaldo)',
      protocol: 'Wi-Fi AP · DonPollo_Red',
      target: '192.168.4.1 · Enlace local',
      status: isSim ? 'En espera / AP activo' : wifiUp ? 'Red local lista' : 'Sin confirmación',
      detail: 'Mantiene la red Wi-Fi dedicada DonPollo_Red cuando no hay internet externo en el galpón.',
    },
    mosquitto: {
      title: 'Broker Mosquitto (Docker)',
      protocol: 'MQTT 1883 · WS 9001',
      target: mqttUrl,
      status: isSim ? 'Aislado (SIM)' : brokerConnected ? 'Conectado' : 'Fuera de línea',
      detail: 'Enruta publicaciones de telemetría hacia Telegraf y el dashboard, y devuelve órdenes de control.',
    },
    storage: {
      title: 'Telegraf + InfluxDB',
      protocol: 'HTTP · Puerto 8086',
      target: 'Suscripción donpollo/+/telemetria',
      status: isSim ? 'Protegido (sin escritura SIM)' : brokerConnected ? 'Listo para persistir' : 'Esperando broker',
      detail: 'Almacena series de tiempo históricas sin bloquear la operación del microcontrolador.',
    },
    web: {
      title: 'PolloTech Web Dashboard',
      protocol: 'WebSockets (React + Vite)',
      target: 'Tablero · Historial · Alarmas · Nodos',
      status: 'En vivo',
      detail: 'Visualiza sensores en tiempo real, gestiona lotes y separa de forma estricta SIMULADOR de REAL.',
    },
  };

  const currentInfo = infoMap[selectedBlock] || infoMap[selectedNodeId];
  const nodeColor = (id) => (selectedBlock === id ? '#4ed7ff' : 'rgba(255,255,255,0.14)');
  const linkColor = edgeOk ? (isSim ? '#4ed7ff' : '#54e5b1') : '#f43f5e';
  const brokerColor = isSim ? '#4ed7ff' : brokerConnected ? '#54e5b1' : '#f43f5e';

  return (
    <div className="overflow-hidden rounded-3xl border border-white/[.08] bg-[#0c1626]/90 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-5 py-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#4ed7ff]">Arquitectura Edge IoT en vivo</p>
          <h3 className="mt-1 font-display text-lg font-semibold text-white">Flujo de datos · DonPollo_Red</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 rounded bg-[#54e5b1]" />
            Telemetría (↑)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 rounded border-t border-dashed border-[#f59e0b]" />
            Comandos (↓)
          </span>
          <span className="text-slate-500">Haz clic en un bloque para inspeccionar</span>
        </div>
      </div>

      {/* Lienzo con cuadrícula sutil */}
      <div className="pt-node-grid-bg relative overflow-x-auto px-3 py-5">
        <svg viewBox="0 0 960 258" className="mx-auto block w-full min-w-[760px] max-w-[1160px]">
          <defs>
            <linearGradient id={`arch-card-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16243b" />
              <stop offset="100%" stopColor="#0f192b" />
            </linearGradient>
            <filter id={`arch-glow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* CONEXIONES TELEMETRÍA (↑) */}
          <g fill="none" strokeLinecap="round">
            {/* Sensores -> ESP32-G1-01 */}
            <path d="M188,78 C222,78 228,88 266,88" stroke={linkColor} strokeOpacity="0.24" strokeWidth="5" />
            <path
              d="M188,78 C222,78 228,88 266,88"
              stroke={linkColor}
              strokeWidth="2.2"
              className={edgeOk ? flowCls : ''}
            />

            {/* ESP32-G1-01 -> Actuadores (comandos locales) */}
            <path d="M266,112 C230,112 222,174 188,174" stroke="#f59e0b" strokeOpacity="0.2" strokeWidth="4" />
            <path
              d="M266,112 C230,112 222,174 188,174"
              stroke="#f59e0b"
              strokeWidth="1.9"
              className={edgeOk ? 'pt-node-flow-rev' : ''}
            />

            {/* ESP32-G1-01 <-> ESP32-G1-02 (DonPollo_Red) */}
            <line x1="354" y1="126" x2="354" y2="156" stroke="#4ed7ff" strokeOpacity="0.26" strokeWidth="4" />
            <line
              x1="354"
              y1="126"
              x2="354"
              y2="156"
              stroke="#4ed7ff"
              strokeWidth="1.8"
              className={wifiUp ? flowCls : ''}
            />

            {/* ESP32-G1-01 -> Mosquitto */}
            <path d="M442,90 C486,90 484,116 532,116" stroke={linkColor} strokeOpacity="0.24" strokeWidth="5" />
            <path
              d="M442,90 C486,90 484,116 532,116"
              stroke={linkColor}
              strokeWidth="2.2"
              className={edgeOk ? flowCls : ''}
            />

            {/* Mosquitto -> ESP32-G1-01 (órdenes de vuelta) */}
            <path d="M532,136 C488,136 486,104 442,104" stroke="#f59e0b" strokeOpacity="0.18" strokeWidth="3.5" />
            <path
              d="M532,136 C488,136 486,104 442,104"
              stroke="#f59e0b"
              strokeWidth="1.7"
              className={edgeOk && (brokerConnected || isSim) ? 'pt-node-flow-rev' : ''}
            />

            {/* Mosquitto -> Web Dashboard */}
            <path d="M694,104 C732,104 734,76 774,76" stroke={brokerColor} strokeOpacity="0.24" strokeWidth="5" />
            <path
              d="M694,104 C732,104 734,76 774,76"
              stroke={brokerColor}
              strokeWidth="2.2"
              className={brokerConnected || isSim ? flowCls : ''}
            />

            {/* Mosquitto -> Telegraf + InfluxDB */}
            <path d="M694,136 C732,136 734,176 774,176" stroke={isSim ? '#64748b' : '#bd8cff'} strokeOpacity="0.22" strokeWidth="4.5" />
            <path
              d="M694,136 C732,136 734,176 774,176"
              stroke={isSim ? '#64748b' : '#bd8cff'}
              strokeWidth="2"
              className={!isSim && brokerConnected ? flowCls : ''}
            />
          </g>

          {/* Etiqueta DonPollo_Red sobre el enlace inalámbrico */}
          <g transform="translate(486, 68)">
            <rect x="-46" y="-11" width="92" height="20" rx="10" fill="#08111f" stroke="#4ed7ff" strokeOpacity="0.4" />
            <text x="0" y="3" textAnchor="middle" fill="#4ed7ff" fontSize="9.5" fontWeight="700">
              DonPollo_Red
            </text>
          </g>

          {/* BLOQUE 1A: SENSORES */}
          <g className="cursor-pointer" onClick={() => onSelectBlock('sensores')}>
            <rect x="20" y="42" width="168" height="72" rx="14" fill="#040812" fillOpacity="0.55" transform="translate(4,5)" />
            <rect
              x="20"
              y="42"
              width="168"
              height="72"
              rx="14"
              fill={`url(#arch-card-${uid})`}
              stroke={nodeColor('sensores')}
              strokeWidth={selectedBlock === 'sensores' ? 2 : 1.2}
            />
            <circle cx="42" cy="66" r="10" fill="#54e5b1" fillOpacity="0.16" stroke="#54e5b1" strokeOpacity="0.45" />
            <circle cx="42" cy="66" r="3.4" fill="#54e5b1" />
            <text x="60" y="65" fill="#f8fafc" fontSize="12" fontWeight="700">Sensores Galpón</text>
            <text x="60" y="80" fill="#94a3b8" fontSize="9.5">DHT · MQ-135 · LDR</text>
            <text x="34" y="100" fill="#64748b" fontSize="9">HX711 (tolva) · HC-SR04 (agua)</text>
          </g>

          {/* BLOQUE 1B: ACTUADORES */}
          <g className="cursor-pointer" onClick={() => onSelectBlock('actuadores')}>
            <rect x="20" y="140" width="168" height="72" rx="14" fill="#040812" fillOpacity="0.55" transform="translate(4,5)" />
            <rect
              x="20"
              y="140"
              width="168"
              height="72"
              rx="14"
              fill={`url(#arch-card-${uid})`}
              stroke={nodeColor('actuadores')}
              strokeWidth={selectedBlock === 'actuadores' ? 2 : 1.2}
            />
            <circle cx="42" cy="164" r="10" fill="#f59e0b" fillOpacity="0.16" stroke="#f59e0b" strokeOpacity="0.45" />
            <circle cx="42" cy="164" r="3.4" fill="#f59e0b" />
            <text x="60" y="163" fill="#f8fafc" fontSize="12" fontWeight="700">Actuadores</text>
            <text x="60" y="178" fill="#94a3b8" fontSize="9.5">Foco 12V · V1 / V2</text>
            <text x="34" y="198" fill={activeActCount > 0 ? '#fbbf24' : '#64748b'} fontSize="9">
              {activeActCount > 0 ? `${activeActCount} activos ahora` : 'Bomba · Servo MG996R'}
            </text>
          </g>

          {/* BLOQUE 2A: ESP32-G1-01 */}
          <g
            className="cursor-pointer"
            onClick={() => {
              onSelectNode('ESP32-G1-01');
              onSelectBlock('ESP32-G1-01');
            }}
          >
            <rect x="266" y="48" width="176" height="78" rx="15" fill="#040812" fillOpacity="0.6" transform="translate(4,6)" />
            <rect
              x="266"
              y="48"
              width="176"
              height="78"
              rx="15"
              fill={`url(#arch-card-${uid})`}
              stroke={selectedBlock === 'ESP32-G1-01' || selectedNodeId === 'ESP32-G1-01' ? '#54e5b1' : 'rgba(255,255,255,0.16)'}
              strokeWidth={selectedBlock === 'ESP32-G1-01' ? 2.2 : 1.3}
              filter={edgeOk ? `url(#arch-glow-${uid})` : undefined}
            />
            <rect x="282" y="64" width="28" height="28" rx="7" fill="#54e5b1" fillOpacity="0.16" stroke="#54e5b1" strokeOpacity="0.5" />
            <rect x="289" y="71" width="14" height="14" rx="2" fill="#cbd5e1" fillOpacity="0.85" />
            <text x="320" y="74" fill="#ffffff" fontSize="12.5" fontWeight="700">ESP32-G1-01</text>
            <text x="320" y="89" fill="#94a3b8" fontSize="9.5">Principal · Sensores</text>
            <circle cx="288" cy="109" r="3.5" fill={edgeOk ? '#54e5b1' : '#f43f5e'} />
            <text x="298" y="112" fill={edgeOk ? '#54e5b1' : '#fda4af'} fontSize="9.2" fontWeight="600">
              {edgeOk ? 'Publicando MQTT' : 'Sin enlace'}
            </text>
          </g>

          {/* BLOQUE 2B: ESP32-G1-02 */}
          <g
            className="cursor-pointer"
            onClick={() => {
              onSelectNode('ESP32-G1-02');
              onSelectBlock('ESP32-G1-02');
            }}
          >
            <rect x="266" y="156" width="176" height="68" rx="15" fill="#040812" fillOpacity="0.55" transform="translate(4,5)" />
            <rect
              x="266"
              y="156"
              width="176"
              height="68"
              rx="15"
              fill={`url(#arch-card-${uid})`}
              stroke={selectedBlock === 'ESP32-G1-02' || selectedNodeId === 'ESP32-G1-02' ? '#4ed7ff' : 'rgba(255,255,255,0.14)'}
              strokeWidth={selectedBlock === 'ESP32-G1-02' ? 2 : 1.2}
            />
            <rect x="282" y="170" width="26" height="26" rx="7" fill="#4ed7ff" fillOpacity="0.14" stroke="#4ed7ff" strokeOpacity="0.45" />
            <circle cx="295" cy="183" r="4" fill="#4ed7ff" />
            <text x="318" y="180" fill="#f8fafc" fontSize="12" fontWeight="700">ESP32-G1-02</text>
            <text x="318" y="195" fill="#94a3b8" fontSize="9.5">SoftAP / Respaldo</text>
            <text x="282" y="212" fill="#64748b" fontSize="9">IP local 192.168.4.1</text>
          </g>

          {/* BLOQUE 3: MOSQUITTO BROKER */}
          <g className="cursor-pointer" onClick={() => onSelectBlock('mosquitto')}>
            <rect x="532" y="80" width="162" height="84" rx="15" fill="#040812" fillOpacity="0.6" transform="translate(4,6)" />
            <rect
              x="532"
              y="80"
              width="162"
              height="84"
              rx="15"
              fill={`url(#arch-card-${uid})`}
              stroke={selectedBlock === 'mosquitto' ? '#4ed7ff' : brokerColor}
              strokeOpacity={selectedBlock === 'mosquitto' ? 1 : 0.45}
              strokeWidth={selectedBlock === 'mosquitto' ? 2.2 : 1.3}
            />
            <text x="550" y="106" fill="#ffffff" fontSize="12.5" fontWeight="700">Mosquitto</text>
            <text x="550" y="122" fill="#94a3b8" fontSize="9.5">Broker MQTT local</text>
            <text x="550" y="138" fill="#64748b" fontSize="9">TCP :1883 · WS :9001</text>
            <rect
              x="550"
              y="145"
              width={isSim ? 72 : 66}
              height="13"
              rx="6"
              fill={brokerColor}
              fillOpacity="0.16"
            />
            <text x={isSim ? 586 : 583} y="154.5" textAnchor="middle" fill={brokerColor} fontSize="8" fontWeight="700">
              {isSim ? 'AISLADO SIM' : brokerConnected ? 'CONECTADO' : 'OFFLINE'}
            </text>
          </g>

          {/* BLOQUE 4A: WEB DASHBOARD */}
          <g className="cursor-pointer" onClick={() => onSelectBlock('web')}>
            <rect x="774" y="40" width="166" height="72" rx="14" fill="#040812" fillOpacity="0.55" transform="translate(4,5)" />
            <rect
              x="774"
              y="40"
              width="166"
              height="72"
              rx="14"
              fill={`url(#arch-card-${uid})`}
              stroke={nodeColor('web')}
              strokeWidth={selectedBlock === 'web' ? 2 : 1.2}
            />
            <circle cx="796" cy="64" r="10" fill="#4ed7ff" fillOpacity="0.16" stroke="#4ed7ff" strokeOpacity="0.45" />
            <circle cx="796" cy="64" r="3.4" fill="#4ed7ff" />
            <text x="814" y="63" fill="#f8fafc" fontSize="12" fontWeight="700">PolloTech Web</text>
            <text x="814" y="78" fill="#94a3b8" fontSize="9.5">React + Vite + MQTT.js</text>
            <text x="788" y="98" fill="#4ed7ff" fontSize="9">Control &amp; alertas en vivo</text>
          </g>

          {/* BLOQUE 4B: TELEGRAF + INFLUXDB */}
          <g className="cursor-pointer" onClick={() => onSelectBlock('storage')}>
            <rect x="774" y="140" width="166" height="72" rx="14" fill="#040812" fillOpacity="0.55" transform="translate(4,5)" />
            <rect
              x="774"
              y="140"
              width="166"
              height="72"
              rx="14"
              fill={`url(#arch-card-${uid})`}
              stroke={selectedBlock === 'storage' ? '#bd8cff' : 'rgba(189,140,255,0.3)'}
              strokeWidth={selectedBlock === 'storage' ? 2 : 1.2}
            />
            <circle cx="796" cy="164" r="10" fill="#bd8cff" fillOpacity="0.16" stroke="#bd8cff" strokeOpacity="0.45" />
            <circle cx="796" cy="164" r="3.4" fill="#bd8cff" />
            <text x="814" y="163" fill="#f8fafc" fontSize="12" fontWeight="700">InfluxDB</text>
            <text x="814" y="178" fill="#94a3b8" fontSize="9.5">vía Telegraf · :8086</text>
            <text x="788" y="198" fill={isSim ? '#64748b' : '#bd8cff'} fontSize="9">
              {isSim ? 'Bloqueado en modo SIM' : 'Histórico de telemetría'}
            </text>
          </g>
        </svg>
      </div>

      {/* Inspector inferior del bloque seleccionado */}
      <div className="flex flex-col gap-3 border-t border-white/[.07] bg-[#08111f]/70 px-5 py-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-white">{currentInfo.title}</span>
            <span className="rounded-md border border-white/10 bg-white/[.04] px-2 py-0.5 text-[10px] font-medium text-[#4ed7ff]">
              {currentInfo.protocol}
            </span>
            <span className="rounded-md border border-white/10 bg-white/[.04] px-2 py-0.5 text-[10px] text-slate-300">
              {currentInfo.status}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{currentInfo.detail}</p>
        </div>
        <div className="shrink-0 rounded-xl border border-white/[.08] bg-[#101b2d] px-3 py-2 text-[11px] font-mono text-slate-300">
          {currentInfo.target}
        </div>
      </div>
    </div>
  );
}

export default function NodesView({
  isSim,
  connection,
  hasRealData,
  mqttUrl,
  mqttTopic,
  actuators,
  realNodeMeta = null,
  realPacketCount = 0,
  lastRealMsgTs = null,
  activeLot,
  onBackToDashboard,
}) {
  const [selectedNodeId, setSelectedNodeId] = useState('ESP32-G1-01');
  const [selectedBlock, setSelectedBlock] = useState('ESP32-G1-01');
  const [exploded, setExploded] = useState(false);
  const [simWifiDown, setSimWifiDown] = useState(false);
  const [burst, setBurst] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [copied, setCopied] = useState(false);

  // Métricas simuladas aisladas (solo activas cuando isSim === true)
  const [simStats, setSimStats] = useState({
    rssiG1: -58,
    rssiG2: -64,
    uptimeSec: 15140, // ~4h 12m
    freeHeapKb: 214,
    queueCount: 0,
    latencyMs: 18,
    packets: 142,
    msgPerMin: 28,
  });

  useEffect(() => {
    if (!isSim) return undefined;
    const t = setInterval(() => {
      setSimStats((prev) => ({
        rssiG1: Math.max(-88, Math.min(-48, Math.round(prev.rssiG1 + (Math.random() - 0.5) * 4))),
        rssiG2: Math.max(-86, Math.min(-54, Math.round(prev.rssiG2 + (Math.random() - 0.5) * 3))),
        uptimeSec: prev.uptimeSec + 1,
        freeHeapKb: Math.max(168, Math.min(248, Math.round(prev.freeHeapKb + (Math.random() - 0.5) * 5))),
        queueCount: simWifiDown ? Math.min(50, prev.queueCount + 1) : 0,
        latencyMs: simWifiDown ? null : Math.max(11, Math.min(48, Math.round(19 + (Math.random() - 0.5) * 14))),
        packets: simWifiDown ? prev.packets : prev.packets + 1,
        msgPerMin: simWifiDown ? 0 : Math.max(18, Math.min(34, Math.round(28 + (Math.random() - 0.5) * 6))),
      }));
    }, 1000);
    return () => clearInterval(t);
  }, [isSim, simWifiDown]);

  const handleBurst = () => {
    setBurst(true);
    if (isSim && !simWifiDown) {
      setSimStats((prev) => ({ ...prev, packets: prev.packets + 6, msgPerMin: 42 }));
    }
    setTimeout(() => setBurst(false), 1800);
  };

  const selectedNode = useMemo(
    () => NODES_CATALOG.find((n) => n.id === selectedNodeId) ?? NODES_CATALOG[0],
    [selectedNodeId]
  );

  const isPrimary = selectedNode.id === 'ESP32-G1-01';
  const accent = isSim ? '#4ed7ff' : '#54e5b1';

  // Estado unificado estrictamente separado REAL vs SIM
  const online = isSim ? !simWifiDown : connection === 'connected' && hasRealData;
  const brokerConnected = connection === 'connected';
  const wifiUp = isSim ? !simWifiDown : connection === 'connected';

  const rssiValue = isSim
    ? (simWifiDown ? null : (isPrimary ? simStats.rssiG1 : simStats.rssiG2))
    : (isPrimary && Number.isFinite(realNodeMeta?.rssi) ? realNodeMeta.rssi : null);
  const rssiInfo = getRssiMeta(rssiValue);

  const uptimeSec = isSim
    ? simStats.uptimeSec + (isPrimary ? 0 : 860)
    : (isPrimary && Number.isFinite(realNodeMeta?.uptimeSec) ? realNodeMeta.uptimeSec : null);

  const flashMb = isSim
    ? selectedNode.defaultFlashMb
    : (isPrimary && Number.isFinite(realNodeMeta?.flashMb) ? realNodeMeta.flashMb : null);

  const freeHeapKb = isSim
    ? (isPrimary ? simStats.freeHeapKb : 228)
    : (isPrimary && Number.isFinite(realNodeMeta?.freeHeapKb) ? realNodeMeta.freeHeapKb : null);

  const fwVersion = isSim
    ? selectedNode.defaultFw
    : (isPrimary && realNodeMeta?.fwVersion ? realNodeMeta.fwVersion : null);

  const nodeIp = isSim
    ? selectedNode.defaultIp
    : (isPrimary && realNodeMeta?.ip ? realNodeMeta.ip : null);

  const nodeMac = isSim
    ? selectedNode.defaultMac
    : (isPrimary && realNodeMeta?.mac ? realNodeMeta.mac : null);

  const packetsTotal = isSim ? simStats.packets : (isPrimary ? realPacketCount : 0);

  const connectionLabel = isSim
    ? (simWifiDown ? 'Enlace perdido (SIM)' : 'En línea')
    : connection === 'connected'
      ? (hasRealData ? 'En línea' : 'Sin lecturas')
      : connection === 'connecting'
        ? 'Conectando...'
        : 'Desconectado';

  const connectionSub = isSim
    ? (simWifiDown ? `Cola offline: ${simStats.queueCount}/50 tramas` : `${simStats.latencyMs ?? 18} ms · ${simStats.msgPerMin} msg/min`)
    : lastRealMsgTs
      ? `Última trama: ${new Date(lastRealMsgTs).toLocaleTimeString()}`
      : 'Esperando JSON del ESP32';

  const actuatorSummary = [
    { key: 'bomba', label: 'Bomba', on: actuators.bomba, color: '#4ed7ff' },
    { key: 'heat', label: 'Foco', on: actuators.calefactor, color: '#fb923c' },
    { key: 'v1', label: 'V1', on: actuators.fan1 && !actuators.fan1Fault, fault: actuators.fan1Fault, color: '#54e5b1' },
    { key: 'v2', label: 'V2', on: actuators.fan2 && !actuators.fan2Fault, fault: actuators.fan2Fault, color: '#54e5b1' },
    { key: 'servo', label: 'Servo', on: actuators.tolvaAbierta, color: '#fbbf24' },
  ];
  const activeCount = actuatorSummary.filter((a) => a.on).length;

  const samplePayload = useMemo(
    () =>
      JSON.stringify(
        {
          temperatura: 28.4,
          humedad: 64.2,
          amoniaco: 7.5,
          calidad_aire: 612,
          luminosidad: 310,
          alimento: 0.155,
          nivel_agua_cm: 7.4,
          estado_calefactor: false,
          estado_fan1: true,
          estado_fan2: false,
          estado_bomba: false,
          estado_tolva: false,
          // Campos opcionales de diagnóstico para la pestaña Nodos ESP32:
          nodo_id: 'ESP32-G1-01',
          rssi: -58,
          uptime_s: 15140,
          free_heap_kb: 214,
          flash_mb: 4,
          fw_version: 'v2.1.0',
          ip: '192.168.4.12',
          mac: 'A4:CF:12:8B:41:01',
        },
        null,
        2
      ),
    []
  );

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(samplePayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-5 py-7">
      {/* ENCABEZADO + SELECTOR DE NODOS Y CONTROLES */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className={`mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[.22em] ${isSim ? 'text-[#4ed7ff]' : 'text-[#54e5b1]'}`}>
            <Cpu size={13} />
            Infraestructura Edge · {activeLot?.codigo ?? 'Galpón 1'}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Nodos ESP32
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Inspección 3D, estado de red <strong className="text-slate-200">DonPollo_Red</strong> y arquitectura local MQTT sobre{' '}
            <span className="font-mono text-xs text-slate-300">{mqttUrl}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de nodo dual */}
          <div className="inline-flex rounded-xl border border-white/10 bg-[#0b1526] p-1">
            {NODES_CATALOG.map((node) => {
              const active = node.id === selectedNodeId;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    setSelectedNodeId(node.id);
                    setSelectedBlock(node.id);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? isSim
                        ? 'bg-[#4ed7ff]/20 text-[#4ed7ff]'
                        : 'bg-[#54e5b1]/20 text-[#54e5b1]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {node.id}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              exploded
                ? 'border-[#4ed7ff]/50 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                : 'border-white/10 bg-white/[.04] text-slate-200 hover:border-white/25'
            }`}
          >
            <Layers size={14} />
            {exploded ? 'Unir capas 3D' : 'Vista explotada 3D'}
          </button>

          {isSim && (
            <>
              <button
                type="button"
                onClick={handleBurst}
                className="flex items-center gap-1.5 rounded-xl border border-[#54e5b1]/35 bg-[#54e5b1]/10 px-3 py-2 text-xs font-semibold text-[#54e5b1] transition hover:bg-[#54e5b1]/20"
              >
                <Zap size={14} />
                Ráfaga MQTT
              </button>
              <button
                type="button"
                onClick={() => setSimWifiDown((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  simWifiDown
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                }`}
              >
                {simWifiDown ? <RotateCcw size={14} /> : <WifiOff size={14} />}
                {simWifiDown ? 'Restaurar Wi-Fi' : 'Simular caída'}
              </button>
            </>
          )}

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

      {/* TARJETA HERO 3D (inspirada en tu maqueta) */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[.09] bg-[#101b2d]/95 p-6 shadow-2xl">
        <div
          className="absolute inset-x-0 top-0 h-px opacity-75"
          style={{ backgroundColor: online ? accent : '#f43f5e' }}
        />
        <HeroMeshBg accent={online ? accent : '#f43f5e'} />

        <div className="relative flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
          {/* Izquierda: Placa 3D + Identidad */}
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            <Esp32Board3D
              label={selectedNode.shortLabel}
              online={online}
              accent={accent}
              exploded={exploded}
              burst={burst}
            />

            <div className="text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">
                  {selectedNode.roleTitle}
                </span>
                {isSim && (
                  <span className="rounded border border-[#4ed7ff]/35 bg-[#4ed7ff]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#4ed7ff]">
                    SIM
                  </span>
                )}
              </div>

              <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
                {selectedNode.id}
              </h2>
              <p className="mt-0.5 text-sm text-slate-400">{selectedNode.subtitle}</p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                  {selectedNode.badge}
                </span>
                <span className="rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-1 text-[11px] text-slate-300">
                  {selectedNode.chip}
                </span>
                {selectedNode.peripherals.slice(0, 4).map((p) => (
                  <span
                    key={p}
                    className="rounded-lg border border-white/[.07] bg-[#08111f]/80 px-2 py-0.5 text-[10px] text-slate-400"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Derecha: Topología DonPollo_Red + Cubo 3D */}
          <div className="flex items-center gap-6 rounded-2xl border border-white/[.07] bg-[#08111f]/75 px-5 py-4 backdrop-blur-sm">
            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">Topología</p>
              <div className="mx-auto my-2 flex h-11 w-11 items-center justify-center rounded-xl border border-[#4ed7ff]/30 bg-[#4ed7ff]/10 text-[#4ed7ff]">
                <Router size={22} />
              </div>
              <p className="font-display text-sm font-bold text-white">{selectedNode.network}</p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {nodeIp ?? 'IP pendiente'}
              </p>
            </div>
            <div className="h-16 w-px bg-white/[.08]" />
            <div className="flex flex-col items-center">
              <WireframeCubeSvg accent={online ? accent : '#f43f5e'} />
              <span className="mt-1 text-[9px] font-semibold uppercase tracking-[.16em] text-slate-500">
                {exploded ? 'Explotado' : 'Isométrico'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CUADRÍCULA 3×2 DE MÉTRICAS DEL NODO */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* 1. Señal Wi-Fi / RSSI */}
        <article className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl transition hover:border-white/[.18]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[.18em] text-slate-500">Señal Wi-Fi</p>
              <p className={`mt-1 text-xs font-semibold ${rssiInfo.textCls}`}>{rssiInfo.label}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] text-slate-300">
              {wifiUp ? <Wifi size={18} style={{ color: rssiInfo.color }} /> : <WifiOff size={18} className="text-rose-400" />}
            </div>
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <SignalBars bars={rssiInfo.bars} color={rssiInfo.color} />
            <div className="text-right">
              <span className="font-display text-3xl font-semibold text-white">
                {rssiValue !== null ? rssiValue : '—'}
              </span>
              {rssiValue !== null && <span className="ml-1 text-xs text-slate-500">dBm</span>}
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            {isSim ? 'Potencia simulada sobre DonPollo_Red' : 'Añade "rssi" al JSON del ESP32 para lectura real'}
          </p>
        </article>

        {/* 2. Memoria / Buffer Local */}
        <article className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl transition hover:border-white/[.18]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[.18em] text-slate-500">Memoria / Buffer</p>
              <p className="mt-1 text-xs font-semibold text-[#4ed7ff]">
                {freeHeapKb !== null ? `Heap libre: ${freeHeapKb} KB` : 'Esperando diagnóstico'}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] text-[#4ed7ff]">
              <HardDrive size={18} />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-display text-3xl font-semibold text-white">
              {flashMb !== null ? `${flashMb} MB` : '—'}
            </span>
            <span className="text-xs text-slate-500">Flash SPI</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[.07]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4ed7ff] to-[#54e5b1] transition-all duration-700"
              style={{ width: freeHeapKb !== null ? `${Math.min(100, Math.round((freeHeapKb / 320) * 100))}%` : '6%' }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {isSim ? `Cola offline: ${simStats.queueCount}/50 tramas en buffer` : 'Reserva local para contingencia sin broker'}
          </p>
        </article>

        {/* 3. Tiempo Activo / Energía */}
        <article className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl transition hover:border-white/[.18]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[.18em] text-slate-500">Tiempo activo</p>
              <p className="mt-1 text-xs font-semibold text-amber-300">Alimentación 5V regulada</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] text-amber-300">
              <Clock size={18} />
            </div>
          </div>
          <div className="mt-4">
            <span className="font-display text-3xl font-semibold tracking-tight text-white">
              {formatUptime(uptimeSec)}
            </span>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            {selectedNode.freq} · {isSim ? 'Reloj activo en simulación' : 'Añade "uptime_s" al JSON real'}
          </p>
        </article>

        {/* 4. Actuadores / Salidas */}
        <article className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl transition hover:border-white/[.18]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[.18em] text-slate-500">Salidas / Actuadores</p>
              <p className="mt-1 text-xs font-semibold text-[#54e5b1]">
                {activeCount > 0 ? `${activeCount} salida${activeCount > 1 ? 's' : ''} energizada${activeCount > 1 ? 's' : ''}` : 'Todas en reposo'}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] text-[#54e5b1]">
              <Activity size={18} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {actuatorSummary.map((item) => (
              <span
                key={item.key}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  item.fault
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                    : item.on
                      ? 'border-emerald-400/35 bg-emerald-500/15 text-white'
                      : 'border-white/[.07] bg-[#08111f]/70 text-slate-500'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: item.fault ? '#f43f5e' : item.on ? item.color : '#475569',
                  }}
                />
                {item.label}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">Sincronizado en vivo con el Tablero principal</p>
        </article>

        {/* 5. Firmware y Dirección */}
        <article className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl transition hover:border-white/[.18]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[.18em] text-slate-500">Firmware</p>
              <p className="mt-1 text-xs font-semibold text-violet-300">PlatformIO · Arduino C++</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] text-violet-300">
              <Server size={18} />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-display text-3xl font-semibold text-white">
              {fwVersion ?? '—'}
            </span>
            <span className="text-xs text-slate-500">{isSim ? 'OTA listo' : 'sin reporte'}</span>
          </div>
          <p className="mt-3 truncate font-mono text-[11px] text-slate-500">
            MAC: {nodeMac ?? '—'}
          </p>
        </article>

        {/* 6. Estado de Conexión */}
        <article
          className={`group relative overflow-hidden rounded-2xl border p-5 shadow-xl transition ${
            online
              ? 'border-[#54e5b1]/30 bg-[#101b2d]/90'
              : 'border-rose-500/35 bg-[#101b2d]/90'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[.18em] text-slate-500">Estado de conexión</p>
              <p className="mt-1 text-xs font-semibold text-slate-300">
                Tramas recibidas: <span className="font-display text-white">{packetsTotal}</span>
              </p>
            </div>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                online
                  ? 'border-[#54e5b1]/35 bg-[#54e5b1]/15 text-[#54e5b1]'
                  : connection === 'connecting' && !isSim
                    ? 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                    : 'border-rose-500/35 bg-rose-500/15 text-rose-400'
              }`}
            >
              {online ? (
                <CheckCircle2 size={18} />
              ) : connection === 'connecting' && !isSim ? (
                <Radio size={18} className="animate-pulse" />
              ) : (
                <AlertTriangle size={18} />
              )}
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                online
                  ? 'bg-[#54e5b1] shadow-[0_0_12px_#54e5b1]'
                  : connection === 'connecting' && !isSim
                    ? 'animate-pulse bg-amber-300'
                    : 'bg-rose-500'
              }`}
            />
            <span className={`font-display text-2xl font-semibold ${online ? 'text-[#54e5b1]' : 'text-white'}`}>
              {connectionLabel}
            </span>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">{connectionSub}</p>
        </article>
      </section>

      {/* DIAGRAMA DE ARQUITECTURA INTERACTIVO */}
      <ArchitectureFlow3D
        selectedBlock={selectedBlock}
        onSelectBlock={setSelectedBlock}
        selectedNodeId={selectedNodeId}
        onSelectNode={setSelectedNodeId}
        isSim={isSim}
        online={online}
        wifiUp={wifiUp}
        brokerConnected={brokerConnected}
        mqttUrl={mqttUrl}
        mqttTopic={mqttTopic}
        burst={burst}
        actuators={actuators}
      />

      {/* ESQUEMA JSON OPCIONAL PARA EL C++ DEL ESP32 */}
      <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#101b2d]/80">
        <button
          type="button"
          onClick={() => setShowJson((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-white/[.02]"
        >
          <div className="flex items-center gap-2.5">
            <Terminal size={16} className="text-[#4ed7ff]" />
            <span className="text-sm font-semibold text-white">Esquema JSON de diagnóstico para el ESP32 (PlatformIO)</span>
            <span className="hidden rounded-md border border-white/10 bg-white/[.04] px-2 py-0.5 text-[10px] text-slate-400 sm:inline">
              {mqttTopic}
            </span>
          </div>
          <span className="text-xs font-semibold text-[#4ed7ff]">{showJson ? 'Ocultar' : 'Ver JSON'}</span>
        </button>

        {showJson && (
          <div className="border-t border-white/[.07] bg-[#08111f] px-5 py-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Los campos de diagnóstico (<code className="text-[#4ed7ff]">rssi</code>,{' '}
                <code className="text-[#4ed7ff]">uptime_s</code>, <code className="text-[#4ed7ff]">free_heap_kb</code>,{' '}
                <code className="text-[#4ed7ff]">fw_version</code>) son opcionales: cuando los agregues al C++, se llenarán solos en modo REAL.
              </span>
              <button
                type="button"
                onClick={handleCopyJson}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[.04] px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-[#4ed7ff]/40 hover:text-white"
              >
                {copied ? <Check size={13} className="text-[#54e5b1]" /> : <Copy size={13} />}
                {copied ? 'Copiado' : 'Copiar JSON'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/[.06] bg-[#040a14] p-4 font-mono text-xs leading-relaxed text-[#a5f3fc]">
              {samplePayload}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}