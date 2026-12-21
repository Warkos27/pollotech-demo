import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Send,
  Server,
  ShieldAlert,
  Terminal,
  Trash2,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';

const BROKER_ANIMATIONS_CSS = `
@keyframes ptFloat {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-4px); }
}
@keyframes ptRingPulse {
  0% { transform: scale(0.72); opacity: 0.75; }
  100% { transform: scale(1.38); opacity: 0; }
}
@keyframes ptDashFlow {
  0% { stroke-dashoffset: 24; }
  100% { stroke-dashoffset: 0; }
}
@keyframes ptCorePulse {
  0%, 100% { opacity: 0.85; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.06); }
}
.pt-float {
  animation: ptFloat 3.4s ease-in-out infinite;
  transform-origin: center;
}
.pt-ring-1 {
  animation: ptRingPulse 2.1s ease-out infinite;
  transform-origin: 32px 32px;
}
.pt-ring-2 {
  animation: ptRingPulse 2.1s ease-out 0.7s infinite;
  transform-origin: 32px 32px;
}
.pt-dash-flow {
  animation: ptDashFlow 1.05s linear infinite;
}
.pt-core-pulse {
  animation: ptCorePulse 2.4s ease-in-out infinite;
  transform-origin: 32px 32px;
}
`;

const DOCKER_COMPOSE_SNIPPET = `services:
  mosquitto:
    image: eclipse-mosquitto:2
    container_name: pollotech-mosquitto
    restart: unless-stopped
    ports:
      - "1883:1883"   # MQTT TCP (ESP32 / Telegraf)
      - "9001:9001"   # WebSockets (Dashboard React)
    volumes:
      - ./mosquitto/config:/mosquitto/config
      - ./mosquitto/data:/mosquitto/data

  influxdb:
    image: influxdb:2.7
    container_name: pollotech-influxdb
    restart: unless-stopped
    ports:
      - "8086:8086"
    environment:
      DOCKER_INFLUXDB_INIT_MODE: setup
      DOCKER_INFLUXDB_INIT_USERNAME: admin
      DOCKER_INFLUXDB_INIT_PASSWORD: \${INFLUX_ADMIN_PASSWORD}
      DOCKER_INFLUXDB_INIT_ORG: pollotech
      DOCKER_INFLUXDB_INIT_BUCKET: galpon
      DOCKER_INFLUXDB_INIT_ADMIN_TOKEN: \${INFLUX_TOKEN}
    volumes:
      - influxdb_data:/var/lib/influxdb2

  telegraf:
    image: telegraf:1.30
    container_name: pollotech-telegraf
    restart: unless-stopped
    depends_on:
      - mosquitto
      - influxdb
    environment:
      INFLUX_TOKEN: \${INFLUX_TOKEN}
    volumes:
      - ./telegraf/telegraf.conf:/etc/telegraf/telegraf.conf:ro

volumes:
  influxdb_data:`;

const CLI_SNIPPET = `# Levantar la pila completa en segundo plano
docker compose up -d

# Ver estado de los contenedores
docker ps --filter "name=pollotech-"

# Ver logs en vivo del broker y puente
docker logs -f pollotech-mosquitto
docker logs -f pollotech-telegraf

# Probar suscripción MQTT desde terminal
docker exec -it pollotech-mosquitto mosquitto_sub -t "donpollo/#" -v

# Reiniciar un servicio específico
docker restart pollotech-telegraf`;

const MOSQUITTO_CONF_SNIPPET = `# mosquitto/config/mosquitto.conf
persistence true
persistence_location /mosquitto/data/

# Puerto TCP para ESP32 y Telegraf
listener 1883
protocol mqtt

# Puerto WebSockets para la web React
listener 9001
protocol websockets

# Solo red local de laboratorio (en producción usar password_file)
allow_anonymous true`;

const TELEGRAF_CONF_SNIPPET = `# telegraf/telegraf.conf
[agent]
  interval = "5s"
  flush_interval = "5s"

[[inputs.mqtt_consumer]]
  servers = ["tcp://mosquitto:1883"]
  topics = ["donpollo/+/telemetria"]
  data_format = "json"
  topic_tag = "topic"

[[outputs.influxdb_v2]]
  urls = ["http://influxdb:8086"]
  token = "\${INFLUX_TOKEN}"
  organization = "pollotech"
  bucket = "galpon"`;

function DockerLogoSvg({ activeCount = 3, running = true }) {
  const accent = running ? '#4ed7ff' : '#ff5c6c';
  const blockColor = (idx) => {
    if (!running) return '#334155';
    return idx < activeCount ? '#ffcf5a' : '#1e293b';
  };
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#081220"
        stroke={running ? 'rgba(78,215,255,0.35)' : 'rgba(255,92,108,0.45)'}
        strokeWidth="1.5"
      />
      <g className={running ? 'pt-float' : ''}>
        {/* Contenedores apilados */}
        <rect x="17" y="21" width="7" height="6" rx="1.2" fill={blockColor(0)} />
        <rect x="26" y="21" width="7" height="6" rx="1.2" fill={blockColor(1)} />
        <rect x="35" y="21" width="7" height="6" rx="1.2" fill={blockColor(2)} />
        <rect x="26" y="13" width="7" height="6" rx="1.2" fill={running && activeCount >= 2 ? accent : '#1e293b'} />
        <rect x="17" y="29" width="7" height="6" rx="1.2" fill={running ? accent : '#334155'} />
        <rect x="26" y="29" width="7" height="6" rx="1.2" fill={running ? accent : '#334155'} />
        <rect x="35" y="29" width="7" height="6" rx="1.2" fill={running ? accent : '#334155'} />
        {/* Casco / ballena estilizada */}
        <path
          d="M11 36.5H45.5C47.5 34.5 49.5 32.5 52.5 33.2C51.8 35.8 50.8 37.5 49 38.6C46.8 45.2 40.5 49.2 31.2 49.2C20.2 49.2 12.6 44.5 11 36.5Z"
          fill={running ? 'rgba(78,215,255,0.18)' : 'rgba(255,92,108,0.12)'}
          stroke={accent}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="43.5" cy="41.5" r="1.4" fill={running ? '#f8fafc' : '#ff5c6c'} />
      </g>
    </svg>
  );
}

function MosquittoLogoSvg({ active = true }) {
  const color = active ? '#54e5b1' : '#ff5c6c';
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#081220"
        stroke={active ? 'rgba(84,229,177,0.35)' : 'rgba(255,92,108,0.45)'}
        strokeWidth="1.5"
      />
      {active && (
        <>
          <circle cx="32" cy="32" r="16" stroke="#54e5b1" strokeWidth="1.4" className="pt-ring-1" />
          <circle cx="32" cy="32" r="16" stroke="#ffcf5a" strokeWidth="1.2" className="pt-ring-2" />
        </>
      )}
      <path
        d="M32 48V28"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M25 48H39"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M22 21C25 18 28.4 16.5 32 16.5C35.6 16.5 39 18 42 21"
        stroke={active ? '#ffcf5a' : '#64748b'}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="27" r="4.5" fill={active ? '#0d2e2a' : '#2a1218'} stroke={color} strokeWidth="2.2" />
      <circle cx="32" cy="27" r="1.6" fill={active ? '#ffcf5a' : '#ff5c6c'} />
    </svg>
  );
}

function TelegrafLogoSvg({ active = true }) {
  const color = active ? '#ff9f43' : '#ff5c6c';
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#081220"
        stroke={active ? 'rgba(255,159,67,0.38)' : 'rgba(255,92,108,0.45)'}
        strokeWidth="1.5"
      />
      {/* Línea base */}
      <path
        d="M11 35H19L23 23L29 44L35 19L41 38L45 31H53"
        stroke={active ? 'rgba(255,159,67,0.28)' : 'rgba(255,92,108,0.35)'}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Onda animada */}
      <path
        id="pt-telegraf-wave"
        d="M11 35H19L23 23L29 44L35 19L41 38L45 31H53"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={active ? '16 8' : '4 5'}
        className={active ? 'pt-dash-flow' : ''}
      />
      {active && (
        <circle r="2.8" fill="#ffcf5a">
          <animateMotion
            dur="2.2s"
            repeatCount="indefinite"
            path="M11 35H19L23 23L29 44L35 19L41 38L45 31H53"
          />
        </circle>
      )}
    </svg>
  );
}

function InfluxLogoSvg({ active = true }) {
  const color = active ? '#4ed7ff' : '#ff5c6c';
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#081220"
        stroke={active ? 'rgba(78,215,255,0.35)' : 'rgba(255,92,108,0.45)'}
        strokeWidth="1.5"
      />
      <g className={active ? 'pt-core-pulse' : ''}>
        <polygon
          points="32,12 49,22 49,42 32,52 15,42 15,22"
          fill={active ? 'rgba(78,215,255,0.12)' : 'rgba(255,92,108,0.1)'}
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <polyline
          points="15,22 32,32 49,22"
          stroke={active ? '#ffcf5a' : '#64748b'}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <line
          x1="32"
          y1="32"
          x2="32"
          y2="52"
          stroke={active ? '#54e5b1' : '#64748b'}
          strokeWidth="1.7"
        />
        <circle cx="32" cy="32" r="4" fill={active ? '#ff9f43' : '#ff5c6c'} />
      </g>
    </svg>
  );
}

function JsonHighlight({ data }) {
  const entries = Object.entries(data || {});
  return (
    <span className="font-mono text-[11px] leading-relaxed">
      <span className="text-slate-500">{'{ '}</span>
      {entries.map(([key, val], idx) => {
        let valEl;
        if (typeof val === 'number') {
          valEl = <span className="text-[#ffcf5a]">{val}</span>;
        } else if (typeof val === 'boolean') {
          valEl = <span className={val ? 'text-[#54e5b1]' : 'text-slate-400'}>{String(val)}</span>;
        } else if (val === null || val === undefined) {
          valEl = <span className="text-slate-500">null</span>;
        } else {
          valEl = <span className="text-[#4ed7ff]">&quot;{String(val)}&quot;</span>;
        }
        return (
          <span key={key}>
            <span className="text-[#ff9f43]">&quot;{key}&quot;</span>
            <span className="text-slate-500">: </span>
            {valEl}
            {idx < entries.length - 1 && <span className="text-slate-500">, </span>}
          </span>
        );
      })}
      <span className="text-slate-500">{' }'}</span>
    </span>
  );
}

function FlowConnector({ active, label, port }) {
  const stroke = active ? '#54e5b1' : '#ff5c6c';
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-1 lg:min-w-[82px]">
      <span className="font-mono text-[10px] text-slate-400">{label}</span>
      <svg viewBox="0 0 80 18" className="h-5 w-20 rotate-90 lg:rotate-0" fill="none" aria-hidden="true">
        <line
          x1="4"
          y1="9"
          x2="68"
          y2="9"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="6 6"
          className={active ? 'pt-dash-flow' : ''}
          opacity={active ? 0.95 : 0.65}
        />
        <polygon points="66,4 76,9 66,14" fill={stroke} opacity={active ? 1 : 0.65} />
      </svg>
      <span
        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
          active ? 'bg-[#54e5b1]/10 text-[#54e5b1]' : 'bg-[#ff5c6c]/15 text-[#ff8a96]'
        }`}
      >
        {active ? port : 'DETENIDO'}
      </span>
    </div>
  );
}

export default function BrokerView({
  isSim = false,
  activeLot,
  realLog = [],
  simLog = [],
  wsStatus,
  wsUrl = 'ws://localhost:9001',
  onBackToDashboard,
  onPublishTest,
}) {
  const [services, setServices] = useState({
    docker: true,
    mosquitto: true,
    telegraf: true,
    influxdb: true,
  });

  const [paused, setPaused] = useState(false);
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [clearedAt, setClearedAt] = useState(0);
  const [manualTx, setManualTx] = useState([]);
  const [txTopic, setTxTopic] = useState('donpollo/prueba/ping');
  const [txPayload, setTxPayload] = useState('{"cmd":"ping","origen":"pollotech-web"}');
  const [txNotice, setTxNotice] = useState('');
  const [snippetTab, setSnippetTab] = useState('compose');
  const [copiedKey, setCopiedKey] = useState(null);
  const [health, setHealth] = useState({ status: 'idle', detail: 'Sin probar' });
  const [nowTs, setNowTs] = useState(() => Date.now());
  const frozenRef = useRef([]);

  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 2000);
    return () => clearInterval(timer);
  }, []);

  const dockerUp = services.docker;
  const mosqUp = dockerUp && services.mosquitto;
  const teleUp = mosqUp && services.telegraf;
  const influxUp = dockerUp && services.influxdb;
  const pipelineWriteUp = teleUp && influxUp;

  const activeContainersCount = [
    services.mosquitto,
    services.telegraf,
    services.influxdb,
  ].filter(Boolean).length;

  const toggleService = (key) => {
    setServices((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Unificar logs reales / simulador en formato de mensajes MQTT crudos
  const liveMessages = useMemo(() => {
    const sourceLog = isSim ? simLog : realLog;
    const mapped = sourceLog
      .filter((r) => (r.ts || 0) > clearedAt)
      .slice(-30)
      .map((r) => ({
        id: `rx-${r.id}`,
        ts: r.ts || Date.now(),
        dir: 'RX',
        origin: isSim ? 'SIM' : 'ESP32',
        kind: 'telemetria',
        topic: `donpollo/${r.nodo || 'nodo1'}/telemetria`,
        payload: {
          temp: Number(Number(r.temperatura ?? 0).toFixed(1)),
          nh3: Number(Number(r.amoniaco ?? 0).toFixed(1)),
          agua_pct: r.aguaPct ?? null,
          foco: Boolean(r.calefactor),
          v1: Boolean(r.fan1 && !r.fan1Fault),
          v2: Boolean(r.fan2 && !r.fan2Fault),
          bomba: Boolean(r.bomba),
          tolva: Boolean(r.tolvaAbierta),
        },
      }));

    const txFiltered = manualTx.filter((m) => m.ts > clearedAt);
    const merged = [...txFiltered, ...mapped].sort((a, b) => b.ts - a.ts);
    return merged.slice(0, 40);
  }, [isSim, realLog, simLog, clearedAt, manualTx]);

  useEffect(() => {
    if (!paused) {
      frozenRef.current = liveMessages;
    }
  }, [paused, liveMessages]);

  const displayedMessages = useMemo(() => {
    const base = paused ? frozenRef.current : liveMessages;
    return topicFilter === 'ALL' ? base : base.filter((m) => m.kind === topicFilter);
  }, [paused, liveMessages, topicFilter]);

  const lastMessage = liveMessages[0] || null;
  const msgPerMin = useMemo(
    () => liveMessages.filter((m) => nowTs - m.ts <= 60000).length,
    [liveMessages, nowTs]
  );
  const lastAgeSec = lastMessage ? Math.max(0, Math.floor((nowTs - lastMessage.ts) / 1000)) : null;

  const detectedNodes = useMemo(() => {
    const set = new Set();
    liveMessages.forEach((m) => {
      const part = m.topic.split('/')[1];
      if (part && part !== 'prueba') set.add(part);
    });
    return set.size;
  }, [liveMessages]);

  const handlePublish = (e) => {
    e.preventDefault();
    if (isSim) {
      setTxNotice('Bloqueado en modo SIMULADOR para no enviar órdenes al ESP32.');
      return;
    }
    const cleanTopic = txTopic.trim() || 'donpollo/prueba/ping';
    let parsed;
    try {
      parsed = JSON.parse(txPayload);
    } catch {
      setTxNotice('JSON inválido. Verifica comillas y llaves.');
      return;
    }

    if (typeof onPublishTest === 'function') {
      onPublishTest(cleanTopic, txPayload);
      setTxNotice(`Enviado al broker: ${cleanTopic}`);
    } else {
      setTxNotice(`Registrado localmente (pasa onPublishTest en App.jsx para enviarlo por MQTT).`);
    }

    const kind = cleanTopic.includes('comando')
      ? 'comandos'
      : cleanTopic.includes('estado')
        ? 'estado'
        : 'telemetria';

    setManualTx((prev) => [
      {
        id: `tx-${Date.now()}`,
        ts: Date.now(),
        dir: 'TX',
        origin: typeof onPublishTest === 'function' ? 'WEB->MQTT' : 'TX-LOCAL',
        kind,
        topic: cleanTopic,
        payload: parsed,
      },
      ...prev.slice(0, 15),
    ]);
  };

  const handleCheckInfluxHealth = async () => {
    setHealth({ status: 'checking', detail: 'Consultando http://localhost:8086/health...' });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch('http://localhost:8086/health', { signal: controller.signal });
      if (res.ok) {
        const body = await res.json().catch(() => ({}));
        setHealth({
          status: 'ok',
          detail: `OK (${res.status}) · ${body.status || 'pass'} ${body.version ? `· v${body.version}` : ''}`,
        });
      } else {
        setHealth({ status: 'fail', detail: `HTTP ${res.status} en :8086` });
      }
    } catch {
      setHealth({
        status: 'fail',
        detail: 'Sin respuesta o bloqueado por CORS (revisa Docker en :8086)',
      });
    } finally {
      clearTimeout(timeout);
    }
  };

  const activeSnippet = useMemo(() => {
    switch (snippetTab) {
      case 'cli':
        return { key: 'cli', label: 'Comandos CLI', code: CLI_SNIPPET };
      case 'mosquitto':
        return { key: 'mosquitto', label: 'mosquitto.conf', code: MOSQUITTO_CONF_SNIPPET };
      case 'telegraf':
        return { key: 'telegraf', label: 'telegraf.conf', code: TELEGRAF_CONF_SNIPPET };
      default:
        return { key: 'compose', label: 'docker-compose.yml', code: DOCKER_COMPOSE_SNIPPET };
    }
  }, [snippetTab]);

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const cardSurface =
    'rounded-2xl border border-slate-700/40 bg-gradient-to-b from-[#0f1e34]/90 to-[#0b1627]/95 shadow-[0_10px_30px_-12px_rgba(2,6,23,0.65)]';

  const statusPill = (ok, okText = 'Activo', failText = 'Detenido') => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
        ok
          ? 'border-[#54e5b1]/35 bg-[#54e5b1]/10 text-[#54e5b1]'
          : 'border-[#ff5c6c]/40 bg-[#ff5c6c]/10 text-[#ff8a96]'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-[#54e5b1]' : 'bg-[#ff5c6c]'}`} />
      {ok ? okText : failText}
    </span>
  );

  return (
    <div className="space-y-5 py-7">
      <style>{BROKER_ANIMATIONS_CSS}</style>

      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[.18em] text-[#ffcf5a]">
            <Server size={13} />
            Infraestructura Edge · {activeLot?.codigo ?? 'Lote activo'} · {wsUrl}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Broker, Docker e InfluxDB
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Supervisión visual de la pila local (Mosquitto 1883/9001, Telegraf e InfluxDB 8086), inspector de tramas MQTT en vivo y plantillas listas para Docker Compose.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckInfluxHealth}
            className="flex items-center gap-1.5 rounded-xl border border-[#4ed7ff]/45 bg-[#0e2942] px-3.5 py-2 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#133657]"
          >
            <RefreshCw size={14} className={health.status === 'checking' ? 'animate-spin' : ''} />
            Probar /health :8086
          </button>
          <a
            href="http://localhost:8086"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-xl border border-[#ff9f43]/45 bg-[#2a1b0d] px-3.5 py-2 text-xs font-semibold text-[#ff9f43] transition hover:bg-[#3a2511]"
          >
            <ExternalLink size={14} />
            Abrir InfluxDB UI
          </a>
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

      {/* AVISO HONESTIDAD DE CONTROLES */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ffcf5a]/25 bg-[#1b190d]/75 px-4 py-2.5 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <ShieldAlert size={15} className="shrink-0 text-[#ffcf5a]" />
          <span>
            Los interruptores de contenedores de abajo son un <strong className="text-[#ffcf5a]">simulador visual de topología</strong> (desde el navegador no se apagan contenedores reales). Para probar conectividad real usa <strong className="text-[#4ed7ff]">Probar /health :8086</strong>.
          </span>
        </div>
        {health.status !== 'idle' && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold ${
              health.status === 'ok'
                ? 'bg-[#54e5b1]/15 text-[#54e5b1]'
                : health.status === 'checking'
                  ? 'bg-[#4ed7ff]/15 text-[#4ed7ff]'
                  : 'bg-[#ff5c6c]/15 text-[#ff8a96]'
            }`}
          >
            {health.status === 'ok' ? <CheckCircle2 size={13} /> : health.status === 'fail' ? <XCircle size={13} /> : null}
            {health.detail}
          </span>
        )}
      </div>

      {/* 4 CUADROS DE SERVICIOS CON LOGOS SVG ANIMADOS */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* 1. Docker */}
        <article className={`${cardSurface} flex flex-col justify-between gap-4 border-t-2 border-t-[#4ed7ff] p-5`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <DockerLogoSvg activeCount={activeContainersCount} running={dockerUp} />
              <div>
                <h2 className="font-display text-base font-bold text-white">Docker Engine</h2>
                <p className="font-mono text-[11px] text-slate-400">
                  {dockerUp ? `${activeContainersCount} / 3 activos` : 'Motor apagado'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleService('docker')}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                dockerUp
                  ? 'border-[#4ed7ff]/40 bg-[#4ed7ff]/10 text-[#4ed7ff] hover:bg-[#4ed7ff]/20'
                  : 'border-[#ff5c6c]/45 bg-[#ff5c6c]/10 text-[#ff8a96] hover:bg-[#ff5c6c]/20'
              }`}
            >
              {dockerUp ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="space-y-1.5 border-t border-slate-800/80 pt-3 text-xs">
            {[
              { key: 'mosquitto', label: 'pollotech-mosquitto', port: '1883/9001' },
              { key: 'telegraf', label: 'pollotech-telegraf', port: 'worker' },
              { key: 'influxdb', label: 'pollotech-influxdb', port: '8086' },
            ].map((c) => {
              const on = dockerUp && services[c.key];
              return (
                <div key={c.key} className="flex items-center justify-between rounded-lg bg-[#081220]/80 px-2.5 py-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-[#54e5b1]' : 'bg-[#ff5c6c]'}`} />
                    <span className="font-mono text-[11px] text-slate-200">{c.label}</span>
                  </div>
                  <button
                    type="button"
                    disabled={!dockerUp}
                    onClick={() => toggleService(c.key)}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold transition disabled:opacity-40 ${
                      on ? 'bg-[#54e5b1]/15 text-[#54e5b1]' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {on ? c.port : 'stop'}
                  </button>
                </div>
              );
            })}
          </div>
        </article>

        {/* 2. Mosquitto */}
        <article className={`${cardSurface} flex flex-col justify-between gap-4 border-t-2 border-t-[#54e5b1] p-5`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <MosquittoLogoSvg active={mosqUp} />
              <div>
                <h2 className="font-display text-base font-bold text-white">Mosquitto</h2>
                <p className="font-mono text-[11px] text-slate-400">Broker MQTT v2</p>
              </div>
            </div>
            {statusPill(mosqUp, 'En línea', 'Caído')}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3 font-mono text-[11px]">
            <div className="rounded-xl bg-[#081220]/80 p-2.5">
              <span className="text-[10px] text-slate-400">TCP / ESP32</span>
              <p className="mt-0.5 font-bold text-white">:1883</p>
            </div>
            <div className="rounded-xl bg-[#081220]/80 p-2.5">
              <span className="text-[10px] text-slate-400">WebSockets</span>
              <p className="mt-0.5 font-bold text-[#54e5b1]">:9001</p>
            </div>
          </div>
          <p className="font-mono text-[11px] text-slate-400">
            Estado WS: <strong className="text-slate-200">{wsStatus || (isSim ? 'Aislado (Sim)' : 'Configurado')}</strong>
          </p>
        </article>

        {/* 3. Telegraf */}
        <article className={`${cardSurface} flex flex-col justify-between gap-4 border-t-2 border-t-[#ff9f43] p-5`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <TelegrafLogoSvg active={teleUp} />
              <div>
                <h2 className="font-display text-base font-bold text-white">Telegraf</h2>
                <p className="font-mono text-[11px] text-slate-400">Puente / Worker</p>
              </div>
            </div>
            {statusPill(teleUp, 'Escuchando', 'Pausado')}
          </div>

          <div className="space-y-1.5 border-t border-slate-800/80 pt-3 font-mono text-[11px]">
            <div className="flex items-center justify-between rounded-lg bg-[#081220]/80 px-2.5 py-1.5">
              <span className="text-slate-400">Suscripción</span>
              <span className="text-[#ffcf5a]">donpollo/+/telemetria</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#081220]/80 px-2.5 py-1.5">
              <span className="text-slate-400">Formato</span>
              <span className="text-slate-200">JSON · flush 5s</span>
            </div>
          </div>
          <p className="font-mono text-[11px] text-slate-400">
            Escritura DB: <strong className={pipelineWriteUp ? 'text-[#54e5b1]' : 'text-[#ff8a96]'}>{pipelineWriteUp ? 'Flujo activo' : 'Interrumpido'}</strong>
          </p>
        </article>

        {/* 4. InfluxDB */}
        <article className={`${cardSurface} flex flex-col justify-between gap-4 border-t-2 border-t-[#ffcf5a] p-5`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <InfluxLogoSvg active={influxUp} />
              <div>
                <h2 className="font-display text-base font-bold text-white">InfluxDB 2.7</h2>
                <p className="font-mono text-[11px] text-slate-400">Series temporales</p>
              </div>
            </div>
            {statusPill(influxUp, 'Puerto :8086', 'Offline')}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3 font-mono text-[11px]">
            <div className="rounded-xl bg-[#081220]/80 p-2.5">
              <span className="text-[10px] text-slate-400">Org</span>
              <p className="mt-0.5 font-bold text-white">pollotech</p>
            </div>
            <div className="rounded-xl bg-[#081220]/80 p-2.5">
              <span className="text-[10px] text-slate-400">Bucket</span>
              <p className="mt-0.5 font-bold text-[#ffcf5a]">galpon</p>
            </div>
          </div>
          <p className="font-mono text-[11px] text-slate-400">
            Health HTTP:{' '}
            <strong className={health.status === 'ok' ? 'text-[#54e5b1]' : health.status === 'fail' ? 'text-[#ff8a96]' : 'text-slate-300'}>
              {health.status === 'idle' ? 'sin consultar' : health.status === 'ok' ? 'saludable' : health.status === 'checking' ? 'probando…' : 'sin respuesta'}
            </strong>
          </p>
        </article>
      </section>

      {/* DIAGRAMA DE FLUJO + MÉTRICAS DE SESIÓN */}
      <section className={`${cardSurface} p-6`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Flujo de datos de la tubería local
            </h2>
            <p className="text-xs text-slate-400">
              Cadena en tiempo real desde la red <span className="font-mono text-slate-200">DonPollo_Red</span> hasta el historial y el tablero React.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="rounded-lg border border-slate-700/80 bg-[#081220] px-2.5 py-1 text-slate-300">
              <strong className="text-[#4ed7ff]">{msgPerMin}</strong> msg/min
            </span>
            <span className="rounded-lg border border-slate-700/80 bg-[#081220] px-2.5 py-1 text-slate-300">
              Nodos: <strong className="text-[#54e5b1]">{detectedNodes}</strong>
            </span>
            <span className="rounded-lg border border-slate-700/80 bg-[#081220] px-2.5 py-1 text-slate-300">
              Último: <strong className="text-[#ffcf5a]">{lastAgeSec !== null ? `hace ${lastAgeSec}s` : 'sin datos'}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-col items-stretch justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#081220]/90 p-5 lg:flex-row lg:items-center">
          {/* ESP32 */}
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-700/60 bg-[#0c1829] p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ffcf5a]/10 text-[#ffcf5a]">
              <Cpu size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-white">ESP32 · Galpón</p>
              <p className="font-mono text-[10px] text-slate-400">
                {isSim ? 'Emulador memoria' : 'DonPollo_Red (Wi-Fi)'}
              </p>
            </div>
          </div>

          <FlowConnector active={!isSim && mosqUp} label="MQTT TCP" port=":1883" />

          {/* Mosquitto */}
          <div className={`flex flex-1 items-center gap-3 rounded-xl border p-3.5 ${mosqUp ? 'border-[#54e5b1]/35 bg-[#0c1829]' : 'border-[#ff5c6c]/40 bg-[#1a1016]'}`}>
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${mosqUp ? 'bg-[#54e5b1]/10 text-[#54e5b1]' : 'bg-[#ff5c6c]/15 text-[#ff5c6c]'}`}>
              <Radio size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-white">Mosquitto</p>
              <p className="font-mono text-[10px] text-slate-400">WS :9001 → React UI</p>
            </div>
          </div>

          <FlowConnector active={teleUp} label="Subscribe" port="JSON" />

          {/* Telegraf */}
          <div className={`flex flex-1 items-center gap-3 rounded-xl border p-3.5 ${teleUp ? 'border-[#ff9f43]/35 bg-[#0c1829]' : 'border-[#ff5c6c]/40 bg-[#1a1016]'}`}>
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${teleUp ? 'bg-[#ff9f43]/10 text-[#ff9f43]' : 'bg-[#ff5c6c]/15 text-[#ff5c6c]'}`}>
              <Activity size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-white">Telegraf</p>
              <p className="font-mono text-[10px] text-slate-400">Parser telemetría</p>
            </div>
          </div>

          <FlowConnector active={pipelineWriteUp} label="Write API" port=":8086" />

          {/* InfluxDB */}
          <div className={`flex flex-1 items-center gap-3 rounded-xl border p-3.5 ${influxUp ? 'border-[#4ed7ff]/35 bg-[#0c1829]' : 'border-[#ff5c6c]/40 bg-[#1a1016]'}`}>
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${influxUp ? 'bg-[#4ed7ff]/10 text-[#4ed7ff]' : 'bg-[#ff5c6c]/15 text-[#ff5c6c]'}`}>
              <Database size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-white">InfluxDB</p>
              <p className="font-mono text-[10px] text-slate-400">Bucket: galpon</p>
            </div>
          </div>
        </div>
      </section>

      {/* INSPECTOR MQTT + CONFIGURACIÓN COPIABLE */}
      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Consola Inspector MQTT (7 cols) */}
        <article className={`${cardSurface} flex flex-col gap-4 p-6 xl:col-span-7`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Terminal size={16} className="text-[#54e5b1]" />
              <h2 className="font-display text-lg font-semibold text-white">
                Inspector MQTT ({displayedMessages.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-700/70 bg-[#081220] p-1">
                {['ALL', 'telemetria', 'comandos', 'estado'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTopicFilter(f)}
                    className={`rounded-lg px-2 py-1 font-mono text-[10px] font-semibold transition ${
                      topicFilter === f ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f === 'ALL' ? 'Todos' : f}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-[#081220] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                {paused ? <Play size={12} className="text-[#54e5b1]" /> : <Pause size={12} className="text-[#ffcf5a]" />}
                {paused ? 'Reanudar' : 'Pausar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setClearedAt(Date.now());
                  setManualTx([]);
                  frozenRef.current = [];
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-[#081220] px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-rose-400/40 hover:text-rose-300"
              >
                <Trash2 size={12} />
                Limpiar
              </button>
            </div>
          </div>

          <div className="max-h-[300px] min-h-[220px] space-y-2 overflow-auto rounded-xl border border-slate-800/80 bg-[#050b14] p-3">
            {displayedMessages.length === 0 ? (
              <div className="flex h-[190px] flex-col items-center justify-center gap-2 text-center text-xs text-slate-500">
                {mosqUp ? <Wifi size={22} className="text-slate-600" /> : <WifiOff size={22} className="text-[#ff5c6c]/70" />}
                <p>Sin mensajes en esta vista todavía.</p>
                <p className="text-[11px]">
                  {isSim
                    ? 'Activa el banco de simulación o genera lecturas para inspeccionarlas aquí.'
                    : 'Cuando el ESP32 publique en donpollo/+/telemetria aparecerá el JSON crudo.'}
                </p>
              </div>
            ) : (
              displayedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-lg border border-slate-800/80 bg-[#0a1424]/90 px-3 py-2 transition hover:border-slate-700"
                >
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-bold ${
                          msg.dir === 'TX'
                            ? 'bg-[#ff9f43]/15 text-[#ff9f43]'
                            : 'bg-[#54e5b1]/15 text-[#54e5b1]'
                        }`}
                      >
                        {msg.dir}
                      </span>
                      <span className="text-slate-200">{msg.topic}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <span>{msg.origin}</span>
                      <span>
                        {new Date(msg.ts).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="break-all">
                    <JsonHighlight data={msg.payload} />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Formulario de prueba Publish / TX */}
          <form onSubmit={handlePublish} className="space-y-2.5 border-t border-slate-800/80 pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">Publicación de prueba (TX)</span>
              {isSim && (
                <span className="rounded bg-[#4ed7ff]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4ed7ff]">
                  Bloqueado en SIMULADOR
                </span>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-[200px_minmax(0,1fr)_auto]">
              <input
                type="text"
                disabled={isSim}
                value={txTopic}
                onChange={(e) => setTxTopic(e.target.value)}
                placeholder="donpollo/prueba/ping"
                className="rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-[#ff9f43] disabled:opacity-50"
              />
              <input
                type="text"
                disabled={isSim}
                value={txPayload}
                onChange={(e) => setTxPayload(e.target.value)}
                placeholder='{"cmd":"ping"}'
                className="rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-[#ff9f43] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isSim}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ff9f43] px-4 py-2 text-xs font-bold text-[#2b1502] transition hover:bg-[#ffb66e] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={13} />
                Enviar
              </button>
            </div>
            {txNotice && <p className="font-mono text-[11px] text-[#ffcf5a]">{txNotice}</p>}
          </form>
        </article>

        {/* Plantillas copiables de Docker / Mosquitto / Telegraf (5 cols) */}
        <article className={`${cardSurface} flex flex-col gap-4 p-6 xl:col-span-5`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCode2 size={16} className="text-[#ffcf5a]" />
              <h2 className="font-display text-lg font-semibold text-white">
                Archivos y comandos
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(activeSnippet.key, activeSnippet.code)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-200 transition hover:border-[#54e5b1]/50 hover:text-[#54e5b1]"
            >
              {copiedKey === activeSnippet.key ? (
                <>
                  <Check size={13} className="text-[#54e5b1]" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy size={13} />
                  Copiar
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'compose', label: 'docker-compose.yml' },
              { id: 'cli', label: 'Comandos CLI' },
              { id: 'mosquitto', label: 'mosquitto.conf' },
              { id: 'telegraf', label: 'telegraf.conf' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSnippetTab(t.id)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                  snippetTab === t.id
                    ? 'border-[#ffcf5a]/45 bg-[#2a2410] text-[#ffcf5a]'
                    : 'border-slate-800 bg-[#081220] text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <pre className="max-h-[385px] overflow-auto rounded-xl border border-slate-800/80 bg-[#050b14] p-4 font-mono text-[11px] leading-relaxed text-slate-200">
            <code>{activeSnippet.code}</code>
          </pre>
        </article>
      </section>
    </div>
  );
}