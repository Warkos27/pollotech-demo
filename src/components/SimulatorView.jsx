import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Camera,
  Cloud,
  Droplets,
  Flame,
  History,
  Lightbulb,
  Pause,
  Play,
  Radar,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Thermometer,
  Trash2,
  Wheat,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const SPEEDS = [
  { label: '1x', ms: 1000 },
  { label: '2x', ms: 500 },
  { label: '5x', ms: 200 },
];

const METRICS = [
  { key: 'temperatura', label: 'Temperatura', unit: '°C', color: '#54e5b1', icon: Thermometer, format: (v) => v.toFixed(1) },
  { key: 'humedad', label: 'Humedad', unit: '%', color: '#4ed7ff', icon: Droplets, format: (v) => v.toFixed(1) },
  { key: 'amoniaco', label: 'Amoníaco NH₃', unit: 'ppm', color: '#ffcf5a', icon: Cloud, format: (v) => v.toFixed(1) },
  { key: 'calidad_aire', label: 'CO₂', unit: 'ppm', color: '#bd8cff', icon: Wind, format: (v) => Math.round(v).toString() },
  { key: 'luminosidad', label: 'Luminosidad', unit: 'lux', color: '#ff8f70', icon: Lightbulb, format: (v) => Math.round(v).toString() },
];

function formatClock(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatDateShort(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString([], { day: '2-digit', month: 'short' });
}

export default function SimulatorView({
  isSim,
  realLog = [],
  simLog = [],
  rangos,
  activeLot,
  foodUnit = 'g',
  foodUnits,
  waterMaxCm = 10,
  onSeedSim24h,
  onClearSimLog,
  onBackToDashboard,
  onOpenActuators,
}) {
  const [source, setSource] = useState(() => (isSim ? 'sim' : realLog.length > 0 ? 'real' : 'sim'));
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [chartMetric, setChartMetric] = useState('temperatura');

  const logs = useMemo(() => (source === 'real' ? realLog : simLog), [source, realLog, simLog]);
  const maxIdx = Math.max(0, logs.length - 1);
  const safeCursor = Math.min(cursor, maxIdx);
  const current = logs[safeCursor] ?? null;

  // Reiniciar cursor cuando cambia la fuente o se vacía el buffer
  useEffect(() => {
    setPlaying(false);
    setCursor(Math.max(0, logs.length - 1));
  }, [source, logs.length === 0]);

  // Motor de reproducción de la Caja Negra
  useEffect(() => {
    if (!playing || logs.length <= 1) return undefined;
    const ms = SPEEDS[speedIdx]?.ms ?? 1000;
    const timer = setInterval(() => {
      setCursor((prev) => {
        if (prev >= logs.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => clearInterval(timer);
  }, [playing, speedIdx, logs.length]);

  const unitCfg = foodUnits?.[foodUnit] || { label: 'g', factor: 1000, format: (v) => Math.round(v).toString() };

  // Detectar momentos clave (saltos rápidos en la línea de tiempo)
  const highlights = useMemo(() => {
    if (logs.length === 0) return [];
    let maxTempIdx = 0;
    let maxNhIdx = 0;
    let minWaterIdx = -1;
    let firstFaultIdx = -1;
    let firstPumpIdx = -1;

    logs.forEach((row, i) => {
      if (row.temperatura > logs[maxTempIdx].temperatura) maxTempIdx = i;
      if (row.amoniaco > logs[maxNhIdx].amoniaco) maxNhIdx = i;
      if (Number.isFinite(row.aguaPct)) {
        if (minWaterIdx === -1 || row.aguaPct < logs[minWaterIdx].aguaPct) minWaterIdx = i;
      }
      if (firstFaultIdx === -1 && (row.fan1Fault || row.fan2Fault)) firstFaultIdx = i;
      if (firstPumpIdx === -1 && row.bomba) firstPumpIdx = i;
    });

    const list = [
      {
        id: 'max-temp',
        idx: maxTempIdx,
        label: 'Pico de temperatura',
        value: `${logs[maxTempIdx].temperatura.toFixed(1)} °C`,
        color: '#fb923c',
        icon: Flame,
      },
      {
        id: 'max-nh',
        idx: maxNhIdx,
        label: 'Pico de amoníaco',
        value: `${logs[maxNhIdx].amoniaco.toFixed(1)} ppm`,
        color: '#ffcf5a',
        icon: Cloud,
      },
    ];

    if (minWaterIdx !== -1) {
      list.push({
        id: 'min-water',
        idx: minWaterIdx,
        label: 'Nivel mínimo de agua',
        value: `${logs[minWaterIdx].aguaPct}%`,
        color: '#4ed7ff',
        icon: Droplets,
      });
    }
    if (firstFaultIdx !== -1) {
      list.push({
        id: 'fault',
        idx: firstFaultIdx,
        label: 'Falla de ventilador',
        value: logs[firstFaultIdx].fan1Fault ? 'V1 dañado' : 'V2 dañado',
        color: '#f43f5e',
        icon: AlertTriangle,
      });
    }
    if (firstPumpIdx !== -1) {
      list.push({
        id: 'pump',
        idx: firstPumpIdx,
        label: 'Activación minibomba',
        value: formatClock(logs[firstPumpIdx].ts),
        color: '#54e5b1',
        icon: Activity,
      });
    }

    return list;
  }, [logs]);

  const chartData = useMemo(
    () =>
      logs.map((row, idx) => ({
        idx,
        time: formatClock(row.ts),
        value: Number(row[chartMetric] ?? 0),
      })),
    [logs, chartMetric]
  );

  const activeMetricMeta = METRICS.find((m) => m.key === chartMetric) || METRICS[0];
  const progressPct = maxIdx > 0 ? Math.round((safeCursor / maxIdx) * 100) : 0;

  const actuatorBadges = current
    ? [
        { label: 'Foco 12V', on: current.calefactor, color: '#fb923c' },
        { label: 'Ventilador 1', on: current.fan1 && !current.fan1Fault, fault: current.fan1Fault, color: '#54e5b1' },
        { label: 'Ventilador 2', on: current.fan2 && !current.fan2Fault, fault: current.fan2Fault, color: '#4ed7ff' },
        { label: 'Minibomba', on: current.bomba, color: '#38bdf8' },
        { label: 'Servo tolva', on: current.tolvaAbierta, color: '#fbbf24' },
      ]
    : [];

  return (
    <div className="space-y-5 py-7">
      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className={`mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[.22em] ${source === 'sim' ? 'text-[#4ed7ff]' : 'text-[#54e5b1]'}`}>
            <History size={13} />
            Caja negra · Replay de eventos · {activeLot?.codigo ?? 'Galpón 1'}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Banco de simulación
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Reproduce lectura por lectura una jornada grabada del galpón para auditar cómo reaccionaron los sensores y actuadores en cada minuto.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de fuente grabada */}
          <div className="inline-flex rounded-xl border border-white/10 bg-[#0b1526] p-1">
            <button
              type="button"
              onClick={() => setSource('sim')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                source === 'sim' ? 'bg-[#4ed7ff]/20 text-[#4ed7ff]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Buffer SIM ({simLog.length})
            </button>
            <button
              type="button"
              onClick={() => setSource('real')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                source === 'real' ? 'bg-[#54e5b1]/20 text-[#54e5b1]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Lecturas REAL ({realLog.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onSeedSim24h();
              setSource('sim');
              setCursor(0);
              setPlaying(false);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-[#4ed7ff]/35 bg-[#4ed7ff]/10 px-3 py-2 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#4ed7ff]/20"
          >
            <Sparkles size={14} />
            Cargar jornada 24 h (SIM)
          </button>

          {source === 'sim' && simLog.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onClearSimLog();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.03] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-400/40 hover:text-rose-300"
            >
              <Trash2 size={14} />
              Limpiar
            </button>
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

      {/* ESTADO VACÍO */}
      {logs.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-white/15 bg-[#101b2d]/70 p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#4ed7ff]/30 bg-[#4ed7ff]/10 text-[#4ed7ff]">
            <History size={26} />
          </div>
          <h2 className="font-display text-xl font-semibold text-white">
            {source === 'real' ? 'Todavía no hay lecturas reales grabadas' : 'El buffer de simulación está vacío'}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
            {source === 'real'
              ? 'Cuando el ESP32 publique por MQTT en esta sesión, podrás rebobinar y reproducir cada trama aquí.'
              : 'Carga una jornada de 24 h (288 lecturas cada 5 min) para probar el reproductor de Caja Negra y los saltos a picos críticos.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onSeedSim24h();
              setSource('sim');
              setCursor(0);
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#4ed7ff]/40 bg-[#4ed7ff]/15 px-5 py-2.5 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#4ed7ff]/25"
          >
            <Sparkles size={14} />
            Cargar 24 h de prueba en Caja Negra
          </button>
        </section>
      ) : (
        <>
          {/* BARRA DEL REPRODUCTOR */}
          <section className="rounded-3xl border border-white/[.09] bg-[#101b2d]/95 p-5 shadow-2xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCursor(0);
                  }}
                  title="Ir al inicio"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0b1526] text-slate-300 transition hover:border-white/25 hover:text-white"
                >
                  <SkipBack size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (safeCursor >= maxIdx) setCursor(0);
                    setPlaying((p) => !p);
                  }}
                  className={`flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
                    playing
                      ? 'bg-amber-400 text-[#2b1a02] hover:bg-amber-300'
                      : source === 'sim'
                        ? 'bg-[#4ed7ff] text-[#051320] hover:bg-[#7ae2ff]'
                        : 'bg-[#54e5b1] text-[#042117] hover:bg-[#7aefca]'
                  }`}
                >
                  {playing ? <Pause size={15} /> : <Play size={15} />}
                  {playing ? 'Pausar' : safeCursor >= maxIdx ? 'Reiniciar y reproducir' : 'Reproducir'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCursor((c) => Math.min(maxIdx, c + 1));
                  }}
                  title="Avanzar 1 lectura"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0b1526] text-slate-300 transition hover:border-white/25 hover:text-white"
                >
                  <SkipForward size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCursor(maxIdx);
                  }}
                  title="Saltar al final"
                  className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-[#0b1526] px-3 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white"
                >
                  <RotateCcw size={13} />
                  Última
                </button>

                {/* Selector de velocidad */}
                <div className="ml-1 inline-flex rounded-xl border border-white/10 bg-[#0b1526] p-1">
                  {SPEEDS.map((s, idx) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSpeedIdx(idx)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        speedIdx === idx ? 'bg-white/15 text-white' : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-xl border border-white/[.08] bg-[#08111f] px-3 py-2 font-mono text-white">
                  {formatDateShort(current?.ts)} · <strong>{formatClock(current?.ts)}</strong>
                </span>
                <span className="text-slate-400">
                  Muestra <strong className="text-white">{safeCursor + 1}</strong> / {logs.length} ({progressPct}%)
                </span>
              </div>
            </div>

            {/* Slider de línea de tiempo */}
            <div className="mt-5">
              <input
                type="range"
                min={0}
                max={maxIdx}
                value={safeCursor}
                onChange={(e) => {
                  setPlaying(false);
                  setCursor(Number(e.target.value));
                }}
                aria-label="Línea de tiempo de la caja negra"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/10 accent-[#4ed7ff]"
              />
              <div className="mt-1.5 flex justify-between text-[10px] font-mono text-slate-500">
                <span>Inicio: {formatClock(logs[0]?.ts)}</span>
                <span>{source === 'sim' ? 'ORIGEN: SIMULADOR' : 'ORIGEN: REAL · ESP32'}</span>
                <span>Fin: {formatClock(logs[maxIdx]?.ts)}</span>
              </div>
            </div>

            {/* Saltos rápidos a eventos detectados */}
            {highlights.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[.07] pt-4">
                <span className="mr-1 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">
                  Saltar a evento:
                </span>
                {highlights.map((h) => {
                  const Icon = h.icon;
                  const active = safeCursor === h.idx;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setCursor(h.idx);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        active
                          ? 'border-white/30 bg-white/15 text-white'
                          : 'border-white/[.08] bg-[#08111f]/70 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <Icon size={12} style={{ color: h.color }} />
                      {h.label}
                      <span className="font-mono text-[10px]" style={{ color: h.color }}>
                        {h.value}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* FOTO INSTANTÁNEA DE SENSORES + ACTUADORES */}
          <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            {/* Gráfica con cursor vertical sincronizado */}
            <div className="rounded-3xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500">
                    Evolución de la jornada
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-semibold text-white">
                    {activeMetricMeta.label} en {formatClock(current?.ts)}:{' '}
                    <span style={{ color: activeMetricMeta.color }}>
                      {current ? `${activeMetricMeta.format(current[chartMetric] ?? 0)} ${activeMetricMeta.unit}` : '—'}
                    </span>
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {METRICS.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setChartMetric(m.key)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        chartMetric === m.key
                          ? 'border-white/25 bg-white/10 text-white'
                          : 'border-white/[.07] bg-[#08111f]/60 text-slate-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                    onClick={(state) => {
                      if (state && typeof state.activeTooltipIndex === 'number') {
                        setPlaying(false);
                        setCursor(state.activeTooltipIndex);
                      }
                    }}
                  >
                    <defs>
                      <linearGradient id="replay-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={activeMetricMeta.color} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={activeMetricMeta.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="rgba(255,255,255,.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} minTickGap={32} />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip
                      formatter={(v) => [`${activeMetricMeta.format(Number(v))} ${activeMetricMeta.unit}`, activeMetricMeta.label]}
                      contentStyle={{ background: '#0e172a', border: '1px solid rgba(255,255,255,.15)', borderRadius: 10, fontSize: 11 }}
                    />
                    <Area type="monotone" dataKey="value" stroke={activeMetricMeta.color} strokeWidth={2.2} fill="url(#replay-fill)" dot={false} isAnimationActive={false} />
                    <ReferenceLine x={chartData[safeCursor]?.time} stroke="#ffffff" strokeWidth={1.8} strokeDasharray="4 4" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Haz clic en cualquier punto de la gráfica para mover la línea de tiempo a ese instante exacto.
              </p>
            </div>

            {/* Columna derecha: Snapshot de actuadores y recursos */}
            <div className="space-y-4">
              <div className="rounded-3xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl">
                <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500">
                  Estado en ese instante
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-white/[.06] bg-[#08111f]/80 p-3">
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Wheat size={12} className="text-amber-400" /> Alimento
                    </span>
                    <p className="mt-1 font-display text-lg font-semibold text-white">
                      {current ? `${unitCfg.format((current.alimento ?? 0) * unitCfg.factor)} ${unitCfg.label}` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[.06] bg-[#08111f]/80 p-3">
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Droplets size={12} className="text-[#4ed7ff]" /> Agua
                    </span>
                    <p className="mt-1 font-display text-lg font-semibold text-white">
                      {current && Number.isFinite(current.aguaPct)
                        ? `${current.aguaPct}%`
                        : current && Number.isFinite(current.aguaCm)
                          ? `${Math.round((current.aguaCm / waterMaxCm) * 100)}%`
                          : '—'}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5">
                  {actuatorBadges.map((b) => (
                    <div
                      key={b.label}
                      className="flex items-center justify-between rounded-xl border border-white/[.06] bg-[#08111f]/70 px-3 py-2 text-xs"
                    >
                      <span className="text-slate-300">{b.label}</span>
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                        style={{
                          color: b.fault ? '#fda4af' : b.on ? b.color : '#64748b',
                          backgroundColor: b.fault
                            ? 'rgba(244,63,94,0.18)'
                            : b.on
                              ? `${b.color}22`
                              : 'rgba(100,116,139,0.12)',
                        }}
                      >
                        {b.fault ? 'FALLA' : b.on ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  ))}
                </div>

                {onOpenActuators && (
                  <button
                    type="button"
                    onClick={onOpenActuators}
                    className="mt-4 w-full rounded-xl border border-white/10 bg-white/[.04] py-2 text-xs font-semibold text-slate-200 transition hover:border-[#4ed7ff]/40 hover:text-white"
                  >
                    Abrir Maqueta 3D
                  </button>
                )}
              </div>

              {/* Ranura futura: ESP32-CAM / Sensor IR */}
              <div className="rounded-3xl border border-dashed border-white/15 bg-[#0b1526]/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Camera size={14} className="text-[#4ed7ff]" />
                  <span>Cámara / Infrarrojo</span>
                  <span className="ml-auto rounded border border-white/10 bg-white/[.04] px-1.5 py-0.5 text-[9px] text-slate-400">
                    FUTURO
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                  Ranura reservada para vincular un <strong className="text-slate-300">ESP32-CAM</strong> o un sensor <strong className="text-slate-300">IR/PIR</strong> a la línea de tiempo y revisar el comportamiento de las aves en esta hora ({formatClock(current?.ts)}).
                </p>
                <div className="mt-2.5 flex items-center gap-2 text-[10px] font-mono text-slate-500">
                  <Radar size={12} />
                  <span>movimiento_ir: pendiente</span>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}