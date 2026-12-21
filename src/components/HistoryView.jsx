import { useMemo, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Clock,
  Database, Download, Filter, FlaskConical, Radio, RefreshCw,
  SlidersHorizontal, Trash2,
} from 'lucide-react';
import {
  Area, CartesianGrid, ComposedChart, Line, ReferenceArea,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

const INFLUX_CFG_KEY = 'pollotech_influx_cfg_v1';
const PAGE_SIZE = 12;
const MAX_CHART_POINTS = 320;

const RANGE_OPTIONS = [
  { key: '1h', label: 'Última 1 h', ms: 60 * 60 * 1000, fluxRange: '-1h', window: '30s' },
  { key: '6h', label: 'Últimas 6 h', ms: 6 * 60 * 60 * 1000, fluxRange: '-6h', window: '2m' },
  { key: '24h', label: 'Últimas 24 h', ms: 24 * 60 * 60 * 1000, fluxRange: '-24h', window: '5m' },
  { key: '7d', label: 'Últimos 7 días', ms: 7 * 24 * 60 * 60 * 1000, fluxRange: '-7d', window: '30m' },
  { key: 'todo', label: 'Todo el registro', ms: null, fluxRange: '-30d', window: '2h' },
];

const VARIABLES = [
  {
    key: 'temperatura',
    label: 'Temperatura',
    color: '#54e5b1',
    getUnit: () => '°C',
    getValue: (r) => r.temperatura,
    format: (v) => v.toFixed(1),
    getRange: (ctx) => ctx.rangos.temperatura,
    includeRangeInDomain: true,
    isMinOnly: false,
  },
  {
    key: 'humedad',
    label: 'Humedad relativa',
    color: '#4ed7ff',
    getUnit: () => '%',
    getValue: (r) => r.humedad,
    format: (v) => v.toFixed(1),
    getRange: (ctx) => ctx.rangos.humedad,
    includeRangeInDomain: true,
    isMinOnly: false,
  },
  {
    key: 'amoniaco',
    label: 'Amoníaco NH₃',
    color: '#ffcf5a',
    getUnit: () => 'ppm',
    getValue: (r) => r.amoniaco,
    format: (v) => v.toFixed(1),
    getRange: (ctx) => ctx.rangos.amoniaco,
    includeRangeInDomain: true,
    isMinOnly: false,
  },
  {
    key: 'calidad_aire',
    label: 'Calidad del aire CO₂',
    color: '#bd8cff',
    getUnit: () => 'ppm',
    getValue: (r) => r.calidad_aire,
    format: (v) => Math.round(v).toString(),
    getRange: (ctx) => ctx.rangos.calidad_aire,
    includeRangeInDomain: true,
    isMinOnly: false,
  },
  {
    key: 'luminosidad',
    label: 'Luminosidad',
    color: '#ff8f70',
    getUnit: () => 'lux',
    getValue: (r) => r.luminosidad,
    format: (v) => Math.round(v).toString(),
    getRange: (ctx) => ctx.rangos.luminosidad,
    includeRangeInDomain: false,
    isMinOnly: false,
  },
  {
    key: 'alimento',
    label: 'Alimento restante',
    color: '#f59e0b',
    getUnit: (ctx) => ctx.foodUnitCfg.label,
    getValue: (r, ctx) => (r.alimento === null || r.alimento === undefined ? null : r.alimento * ctx.foodUnitCfg.factor),
    format: (v, ctx) => ctx.foodUnitCfg.format(v),
    getRange: (ctx) => [
      ctx.rangos.alimento[0] * ctx.foodUnitCfg.factor,
      ctx.rangos.alimento[1] * ctx.foodUnitCfg.factor,
    ],
    includeRangeInDomain: false,
    isMinOnly: true,
  },
  {
    key: 'aguaPct',
    label: 'Nivel de agua (%)',
    color: '#38bdf8',
    getUnit: () => '%',
    getValue: (r) => r.aguaPct,
    format: (v) => Math.round(v).toString(),
    getRange: (ctx) => [ctx.waterMinAlertPct, 100],
    includeRangeInDomain: false,
    isMinOnly: true,
  },
  {
    key: 'aguaCm',
    label: 'Nivel de agua (cm)',
    color: '#0ea5e9',
    getUnit: () => 'cm',
    getValue: (r) => r.aguaCm,
    format: (v) => v.toFixed(1),
    getRange: (ctx) => [(ctx.waterMinAlertPct / 100) * ctx.waterMaxCm, ctx.waterMaxCm],
    includeRangeInDomain: false,
    isMinOnly: true,
  },
];

const VAR_MAP = Object.fromEntries(VARIABLES.map((v) => [v.key, v]));

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatFullDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function formatAxisTick(ts, rangeKey) {
  const d = new Date(ts);
  const hhmm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if (rangeKey === '7d' || rangeKey === 'todo') {
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${hhmm}`;
  }
  return hhmm;
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function safeFluxStr(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function buildFluxQuery(cfg, rangeOpt) {
  const bucket = safeFluxStr(cfg.bucket.trim() || 'sensores');
  const measurement = safeFluxStr(cfg.measurement.trim() || 'mqtt_consumer');
  return [
    `from(bucket: "${bucket}")`,
    `  |> range(start: ${rangeOpt.fluxRange})`,
    `  |> filter(fn: (r) => r["_measurement"] == "${measurement}")`,
    `  |> filter(fn: (r) => r["_field"] == "temperatura" or r["_field"] == "humedad" or r["_field"] == "amoniaco" or r["_field"] == "calidad_aire" or r["_field"] == "luminosidad" or r["_field"] == "alimento" or r["_field"] == "nivel_agua_cm" or r["_field"] == "agua_cm" or r["_field"] == "distancia_agua_cm" or r["_field"] == "nivel_agua" or r["_field"] == "estado_fan1" or r["_field"] == "estado_fan2" or r["_field"] == "falla_fan1" or r["_field"] == "falla_fan2" or r["_field"] == "estado_calefactor" or r["_field"] == "estado_bomba" or r["_field"] == "estado_tolva")`,
    `  |> aggregateWindow(every: ${rangeOpt.window}, fn: mean, createEmpty: false)`,
    `  |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")`,
    `  |> sort(columns: ["_time"], desc: true)`,
    `  |> limit(n: 2000)`,
  ].join('\n');
}

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function parseBoolField(raw) {
  if (raw === undefined || raw === '') return null;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  const n = Number(raw);
  return Number.isFinite(n) ? n > 0 : null;
}

function parseNumField(raw) {
  if (raw === undefined || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function parseInfluxCsv(csvText, waterMaxCm) {
  const lines = csvText.replace(/\r/g, '').split('\n');
  let headers = null;
  let expectHeader = false;
  const rows = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      headers = null;
      expectHeader = false;
      continue;
    }
    if (line.startsWith('#')) {
      expectHeader = true;
      continue;
    }
    const cols = splitCsvLine(line);
    if (!headers || expectHeader) {
      headers = cols;
      expectHeader = false;
      continue;
    }
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] ?? '';
    });
    if (!obj._time) continue;
    const ts = Date.parse(obj._time);
    if (!Number.isFinite(ts)) continue;

    let rawWaterCm = parseNumField(obj.nivel_agua_cm);
    if (rawWaterCm === null) rawWaterCm = parseNumField(obj.agua_cm);
    if (rawWaterCm === null && parseNumField(obj.distancia_agua_cm) !== null) {
      rawWaterCm = Math.max(0, waterMaxCm - parseNumField(obj.distancia_agua_cm));
    }
    if (rawWaterCm === null && parseNumField(obj.nivel_agua) !== null) {
      rawWaterCm = (Math.max(0, Math.min(100, parseNumField(obj.nivel_agua))) / 100) * waterMaxCm;
    }
    const aguaCm = rawWaterCm !== null ? Math.max(0, Math.min(waterMaxCm, rawWaterCm)) : null;

    rows.push({
      id: `influx-${ts}-${rows.length}`,
      ts,
      origen: 'INFLUXDB',
      lote: obj.lote || obj.topic || '—',
      temperatura: parseNumField(obj.temperatura),
      humedad: parseNumField(obj.humedad),
      amoniaco: parseNumField(obj.amoniaco),
      calidad_aire: parseNumField(obj.calidad_aire),
      luminosidad: parseNumField(obj.luminosidad),
      alimento: parseNumField(obj.alimento),
      aguaCm,
      aguaPct: aguaCm !== null ? Math.round((aguaCm / waterMaxCm) * 100) : null,
      fan1: parseBoolField(obj.estado_fan1),
      fan2: parseBoolField(obj.estado_fan2),
      fan1Fault: parseBoolField(obj.falla_fan1) ?? false,
      fan2Fault: parseBoolField(obj.falla_fan2) ?? false,
      calefactor: parseBoolField(obj.estado_calefactor),
      bomba: parseBoolField(obj.estado_bomba),
      tolvaAbierta: parseBoolField(obj.estado_tolva),
    });
  }
  return rows;
}

function OriginBadge({ origen }) {
  if (origen === 'SIMULADOR') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#4ed7ff]/35 bg-[#4ed7ff]/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#4ed7ff]">
        <FlaskConical size={10} />
        SIMULADOR
      </span>
    );
  }
  if (origen === 'INFLUXDB') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-indigo-300">
        <Database size={10} />
        INFLUXDB
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#54e5b1]/35 bg-[#54e5b1]/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#54e5b1]">
      <Radio size={10} />
      REAL
    </span>
  );
}

function ActuatorBadges({ row }) {
  const tags = [];
  if (row.fan1Fault) tags.push({ k: 'v1f', text: 'V1!', cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300' });
  else if (row.fan1) tags.push({ k: 'v1', text: 'V1', cls: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-300' });

  if (row.fan2Fault) tags.push({ k: 'v2f', text: 'V2!', cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300' });
  else if (row.fan2) tags.push({ k: 'v2', text: 'V2', cls: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-300' });

  if (row.calefactor) tags.push({ k: 'cal', text: 'CAL', cls: 'border-orange-500/35 bg-orange-500/15 text-orange-300' });
  if (row.bomba) tags.push({ k: 'bom', text: 'AGUA', cls: 'border-sky-500/35 bg-sky-500/15 text-sky-300' });
  if (row.tolvaAbierta) tags.push({ k: 'tol', text: 'TOLVA', cls: 'border-amber-500/35 bg-amber-500/15 text-amber-300' });

  if (tags.length === 0) {
    return <span className="text-[11px] text-slate-600">—</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <span
          key={t.k}
          className={`rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${t.cls}`}
        >
          {t.text}
        </span>
      ))}
    </div>
  );
}

function computeAxisScale(values, range, includeRange) {
  if (values.length === 0) return { domain: ['auto', 'auto'], ticks: undefined };
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (includeRange && range && Number.isFinite(range[0]) && Number.isFinite(range[1])) {
    min = Math.min(min, range[0]);
    max = Math.max(max, range[1]);
  }
  const span = max - min > 0 ? max - min : Math.max(Math.abs(max) * 0.2, 0.1);
  const rawStep = span / 4;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const norm = rawStep / mag;
  const step = norm <= 1 ? mag : norm <= 2 ? 2 * mag : norm <= 5 ? 5 * mag : 10 * mag;

  let lo = Math.floor((min - span * 0.1) / step) * step;
  if (min >= 0 && lo < 0) lo = 0;
  const hi = Math.ceil((max + span * 0.1) / step) * step;
  const ticks = [];
  for (let t = lo; t <= hi + step * 0.001; t += step) {
    ticks.push(Number(t.toFixed(3)));
  }
  return { domain: [lo, hi], ticks };
}

function movingAverage(arr, key, halfWindow) {
  return arr.map((item, idx) => {
    if (item[key] === null || item[key] === undefined) return null;
    let sum = 0;
    let count = 0;
    const start = Math.max(0, idx - halfWindow);
    const end = Math.min(arr.length - 1, idx + halfWindow);
    for (let i = start; i <= end; i += 1) {
      const v = arr[i][key];
      if (v !== null && v !== undefined && Number.isFinite(v)) {
        sum += v;
        count += 1;
      }
    }
    return count > 0 ? Number((sum / count).toFixed(3)) : null;
  });
}

function formatTickWithShortUnit(val, varDef, ctx) {
  const txt = varDef.format(Number(val), ctx);
  const u = varDef.getUnit(ctx);
  if (u === '°C') return `${txt}°`;
  if (u === '%') return `${txt}%`;
  return txt;
}

function CustomHistoryTooltip({ active, payload, primaryVar, secondaryVar, primaryRange, ctx }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const pRaw = row.primaryRaw;
  const sRaw = row.secondaryRaw;
  const pOut = pRaw !== null && Number.isFinite(pRaw) && (
    primaryVar.isMinOnly ? pRaw < primaryRange[0] : pRaw < primaryRange[0] || pRaw > primaryRange[1]
  );

  return (
    <div className="min-w-[205px] rounded-xl border border-white/15 bg-[#091221]/95 px-3.5 py-2.5 text-[11px] shadow-2xl backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-white/[.08] pb-1.5">
        <span className="font-display text-slate-300">{row.fullDate}</span>
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{row.origen}</span>
      </div>
      <div className="space-y-1.5">
        {pRaw !== null && Number.isFinite(pRaw) && (
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: primaryVar.color }} />
              {primaryVar.label}
            </span>
            <span className="flex items-center gap-1.5 font-display font-semibold text-white">
              {primaryVar.format(pRaw, ctx)} {primaryVar.getUnit(ctx)}
              <span
                className={`rounded px-1 py-0.5 text-[9px] font-bold ${
                  pOut ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {pOut ? 'FUERA' : 'OK'}
              </span>
            </span>
          </div>
        )}
        {secondaryVar && sRaw !== null && Number.isFinite(sRaw) && (
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="h-0.5 w-2.5 rounded-full" style={{ backgroundColor: secondaryVar.color }} />
              {secondaryVar.label}
            </span>
            <span className="font-display text-slate-200">
              {secondaryVar.format(sRaw, ctx)} {secondaryVar.getUnit(ctx)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function HistoryView({
  realLog,
  simLog,
  onSeedSim24h,
  onClearSimLog,
  rangos,
  semanaActual,
  activeLot,
  foodUnit,
  foodUnits,
  onChangeFoodUnit,
  waterMaxCm,
  waterMinAlertPct,
}) {
  const [primaryKey, setPrimaryKey] = useState('temperatura');
  const [secondaryKey, setSecondaryKey] = useState('amoniaco');
  const [rangeKey, setRangeKey] = useState('24h');
  const [originFilter, setOriginFilter] = useState('todos'); // 'todos' | 'REAL' | 'SIMULADOR'
  const [page, setPage] = useState(1);
  const [smoothMode, setSmoothMode] = useState(true);

  // Panel desplegable para conexión a InfluxDB v2
  const [showInfluxPanel, setShowInfluxPanel] = useState(false);
  const [influxCfg, setInfluxCfg] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(INFLUX_CFG_KEY) || '{}');
      return {
        url: saved.url || 'http://localhost:8086',
        org: saved.org || 'granja',
        bucket: saved.bucket || 'sensores',
        measurement: saved.measurement || 'mqtt_consumer',
        token: '', // El token no se persiste en localStorage por precaución
      };
    } catch {
      return {
        url: 'http://localhost:8086',
        org: 'granja',
        bucket: 'sensores',
        measurement: 'mqtt_consumer',
        token: '',
      };
    }
  });
  const [influxRows, setInfluxRows] = useState([]);
  const [influxStatus, setInfluxStatus] = useState({ state: 'idle', msg: '' });

  const foodUnitCfg = foodUnits[foodUnit] || foodUnits.g;
  const ctx = useMemo(
    () => ({ rangos, foodUnitCfg, waterMaxCm, waterMinAlertPct }),
    [rangos, foodUnitCfg, waterMaxCm, waterMinAlertPct]
  );

  const rangeOpt = RANGE_OPTIONS.find((r) => r.key === rangeKey) || RANGE_OPTIONS[2];
  const primaryVar = VAR_MAP[primaryKey] || VARIABLES[0];
  const secondaryVar = secondaryKey !== 'ninguna' ? VAR_MAP[secondaryKey] : null;
  const primaryRange = primaryVar.getRange(ctx);

  const updateCfg = (patch) => {
    setInfluxCfg((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(
          INFLUX_CFG_KEY,
          JSON.stringify({
            url: next.url,
            org: next.org,
            bucket: next.bucket,
            measurement: next.measurement,
          })
        );
      } catch {
        // Sin acceso a localStorage
      }
      return next;
    });
  };

  const handleQueryInflux = async () => {
    const baseUrl = influxCfg.url.trim().replace(/\/+$/, '');
    if (!baseUrl) {
      setInfluxStatus({ state: 'error', msg: 'Indica la URL de InfluxDB (ej. http://localhost:8086 o /influx).' });
      return;
    }
    setInfluxStatus({ state: 'loading', msg: 'Consultando InfluxDB...' });
    try {
      const headers = {
        'Content-Type': 'application/vnd.flux',
        Accept: 'application/csv',
      };
      if (influxCfg.token.trim()) {
        headers.Authorization = `Token ${influxCfg.token.trim()}`;
      }
      const queryUrl = `${baseUrl}/api/v2/query?org=${encodeURIComponent(influxCfg.org.trim() || 'granja')}`;
      const res = await fetch(queryUrl, {
        method: 'POST',
        headers,
        body: buildFluxQuery(influxCfg, rangeOpt),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}${body ? ` · ${body.slice(0, 120)}` : ''}`);
      }
      const text = await res.text();
      const parsed = parseInfluxCsv(text, waterMaxCm);
      setInfluxRows(parsed);
      setPage(1);
      setInfluxStatus({
        state: 'ok',
        msg: parsed.length
          ? `${parsed.length} lecturas cargadas desde ${influxCfg.bucket} (${rangeOpt.label}).`
          : `Conexión exitosa, pero no hay lecturas en "${influxCfg.bucket}" para ${rangeOpt.label}. Revisa _measurement.`,
      });
    } catch (err) {
      setInfluxStatus({
        state: 'error',
        msg: `No se pudo consultar InfluxDB (${err.message}). Revisa que el contenedor esté activo, el token y CORS/proxy en Vite.`,
      });
    }
  };

  // Combina registros reales (InfluxDB + MQTT de la sesión) y simulador sin mezclarlos
  const filteredRows = useMemo(() => {
    const now = Date.now();
    const cutoff = rangeOpt.ms ? now - rangeOpt.ms : 0;

    let pool = [];
    if (originFilter === 'todos' || originFilter === 'REAL') {
      pool = pool.concat(influxRows, realLog);
    }
    if (originFilter === 'todos' || originFilter === 'SIMULADOR') {
      pool = pool.concat(simLog);
    }

    return pool
      .filter((r) => r.ts >= cutoff)
      .sort((a, b) => b.ts - a.ts);
  }, [influxRows, realLog, simLog, rangeOpt.ms, originFilter]);

  // Datos para gráfica: orden cronológico ascendente + submuestreo suave si hay muchos puntos
  const { chartData, leftAxis, rightAxis, stats } = useMemo(() => {
    const asc = [...filteredRows].reverse();
    const step = asc.length > MAX_CHART_POINTS ? Math.ceil(asc.length / MAX_CHART_POINTS) : 1;

    const pVals = [];
    const sVals = [];
    let outCount = 0;

    for (const r of asc) {
      const pv = primaryVar.getValue(r, ctx);
      if (pv !== null && Number.isFinite(pv)) {
        pVals.push(pv);
        const isOut = primaryVar.isMinOnly
          ? pv < primaryRange[0]
          : pv < primaryRange[0] || pv > primaryRange[1];
        if (isOut) outCount += 1;
      }
      if (secondaryVar) {
        const sv = secondaryVar.getValue(r, ctx);
        if (sv !== null && Number.isFinite(sv)) sVals.push(sv);
      }
    }

    const rawPoints = [];
    for (let i = 0; i < asc.length; i += step) {
      const r = asc[i];
      const pv = primaryVar.getValue(r, ctx);
      const sv = secondaryVar ? secondaryVar.getValue(r, ctx) : null;
      rawPoints.push({
        ts: r.ts,
        fullDate: formatFullDate(r.ts),
        origen: r.origen,
        primaryRaw: pv !== null && Number.isFinite(pv) ? Number(pv.toFixed(3)) : null,
        secondaryRaw: sv !== null && Number.isFinite(sv) ? Number(sv.toFixed(3)) : null,
      });
    }
    if (asc.length > 0 && (asc.length - 1) % step !== 0) {
      const last = asc[asc.length - 1];
      const pv = primaryVar.getValue(last, ctx);
      const sv = secondaryVar ? secondaryVar.getValue(last, ctx) : null;
      rawPoints.push({
        ts: last.ts,
        fullDate: formatFullDate(last.ts),
        origen: last.origen,
        primaryRaw: pv !== null && Number.isFinite(pv) ? Number(pv.toFixed(3)) : null,
        secondaryRaw: sv !== null && Number.isFinite(sv) ? Number(sv.toFixed(3)) : null,
      });
    }

    const pSmooth = smoothMode ? movingAverage(rawPoints, 'primaryRaw', 2) : null;
    const sSmooth = smoothMode && secondaryVar ? movingAverage(rawPoints, 'secondaryRaw', 2) : null;

    const points = rawPoints.map((pt, idx) => ({
      ...pt,
      primaryPlot: pSmooth ? pSmooth[idx] : pt.primaryRaw,
      secondaryPlot: sSmooth ? sSmooth[idx] : pt.secondaryRaw,
    }));

    const statObj = pVals.length
      ? {
          min: Math.min(...pVals),
          max: Math.max(...pVals),
          avg: pVals.reduce((a, b) => a + b, 0) / pVals.length,
          outPct: (outCount / pVals.length) * 100,
        }
      : null;

    return {
      chartData: points,
      leftAxis: computeAxisScale(pVals, primaryRange, primaryVar.includeRangeInDomain),
      rightAxis: secondaryVar
        ? computeAxisScale(sVals, secondaryVar.getRange(ctx), secondaryVar.includeRangeInDomain)
        : { domain: ['auto', 'auto'], ticks: undefined },
      stats: statObj,
    };
  }, [filteredRows, primaryVar, secondaryVar, primaryRange, ctx, smoothMode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const countRealVisible = filteredRows.filter((r) => r.origen === 'REAL' || r.origen === 'INFLUXDB').length;
  const countSimVisible = filteredRows.filter((r) => r.origen === 'SIMULADOR').length;

  const handleExportCsv = () => {
    if (filteredRows.length === 0) return;
    const headers = [
      'fecha',
      'origen',
      'lote',
      'temperatura_c',
      'humedad_pct',
      'amoniaco_ppm',
      'co2_ppm',
      'luminosidad_lux',
      `alimento_${foodUnitCfg.label}`,
      'agua_pct',
      'agua_cm',
      'ventilador_1',
      'ventilador_2',
      'falla_v1',
      'falla_v2',
      'calefactor',
      'bomba',
      'tolva',
    ];
    const lines = [headers.join(',')];
    for (const r of filteredRows) {
      const foodVal = r.alimento === null || r.alimento === undefined
        ? ''
        : foodUnitCfg.format(r.alimento * foodUnitCfg.factor);
      lines.push(
        [
          formatFullDate(r.ts),
          r.origen,
          r.lote || activeLot?.codigo || '',
          r.temperatura ?? '',
          r.humedad ?? '',
          r.amoniaco ?? '',
          r.calidad_aire ?? '',
          r.luminosidad ?? '',
          foodVal,
          r.aguaPct ?? '',
          r.aguaCm ?? '',
          r.fan1 === null ? '' : r.fan1 ? 'ON' : 'OFF',
          r.fan2 === null ? '' : r.fan2 ? 'ON' : 'OFF',
          r.fan1Fault ? 'SI' : 'NO',
          r.fan2Fault ? 'SI' : 'NO',
          r.calefactor === null ? '' : r.calefactor ? 'ON' : 'OFF',
          r.bomba === null ? '' : r.bomba ? 'ON' : 'OFF',
          r.tolvaAbierta === null ? '' : r.tolvaAbierta ? 'ABIERTA' : 'CERRADA',
        ]
          .map(csvEscape)
          .join(',')
      );
    }

    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pollotech_historial_${rangeKey}_${originFilter}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="py-7 space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[.22em] text-[#4ed7ff]">
            <Database size={13} />
            Registros y series de tiempo
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Historial
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Series históricas por variable y rango de fechas con banda ideal de Semana {semanaActual}, separación por origen (REAL / INFLUXDB / SIMULADOR) y exportación CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Unidad de alimento rápida */}
          <div
            role="group"
            aria-label="Unidad de alimento en historial"
            className="inline-flex items-center rounded-xl border border-white/10 bg-[#0b1526] p-1"
          >
            {Object.keys(foodUnits).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onChangeFoodUnit(u)}
                aria-pressed={foodUnit === u}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  foodUnit === u
                    ? 'bg-[#f59e0b]/25 text-[#fbbf24]'
                    : 'text-slate-500 hover:text-slate-200'
                }`}
              >
                {u}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowInfluxPanel((v) => !v)}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              showInfluxPanel
                ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                : 'border-white/10 bg-white/[.04] text-slate-200 hover:border-white/20 hover:bg-white/[.08]'
            }`}
          >
            <SlidersHorizontal size={14} />
            InfluxDB
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRows.length === 0}
            className="flex items-center gap-2 rounded-xl border border-[#54e5b1]/35 bg-[#54e5b1]/15 px-3.5 py-2 text-xs font-semibold text-[#54e5b1] transition hover:bg-[#54e5b1]/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={14} />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Panel desplegable de conexión a InfluxDB v2 */}
      {showInfluxPanel && (
        <div className="rounded-2xl border border-indigo-400/25 bg-[#0c1628]/90 p-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">Consulta directa a donpollo_influxdb (Flux API v2)</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                El token solo se usa en memoria durante esta sesión (no se guarda en localStorage). Si el navegador bloquea por CORS, agrega un proxy <code className="text-indigo-300">/influx</code> en <code className="text-indigo-300">vite.config.js</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleQueryInflux}
              disabled={influxStatus.state === 'loading'}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-50"
            >
              <RefreshCw size={13} className={influxStatus.state === 'loading' ? 'animate-spin' : ''} />
              {influxStatus.state === 'loading' ? 'Consultando...' : 'Consultar InfluxDB'}
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs text-slate-400">
              URL
              <input
                type="text"
                value={influxCfg.url}
                onChange={(e) => updateCfg({ url: e.target.value })}
                placeholder="http://localhost:8086"
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-indigo-400/60 focus:outline-none"
              />
            </label>
            <label className="text-xs text-slate-400">
              Org
              <input
                type="text"
                value={influxCfg.org}
                onChange={(e) => updateCfg({ org: e.target.value })}
                placeholder="granja"
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-indigo-400/60 focus:outline-none"
              />
            </label>
            <label className="text-xs text-slate-400">
              Bucket
              <input
                type="text"
                value={influxCfg.bucket}
                onChange={(e) => updateCfg({ bucket: e.target.value })}
                placeholder="sensores"
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-indigo-400/60 focus:outline-none"
              />
            </label>
            <label className="text-xs text-slate-400">
              _measurement
              <input
                type="text"
                value={influxCfg.measurement}
                onChange={(e) => updateCfg({ measurement: e.target.value })}
                placeholder="mqtt_consumer"
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-indigo-400/60 focus:outline-none"
              />
            </label>
            <label className="text-xs text-slate-400">
              Token de lectura
              <input
                type="password"
                value={influxCfg.token}
                onChange={(e) => setInfluxCfg((p) => ({ ...p, token: e.target.value }))}
                placeholder="Pega tu token local"
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-indigo-400/60 focus:outline-none"
              />
            </label>
          </div>

          {influxStatus.msg && (
            <div
              className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                influxStatus.state === 'ok'
                  ? 'border-[#54e5b1]/35 bg-[#54e5b1]/10 text-[#54e5b1]'
                  : influxStatus.state === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                    : 'border-indigo-400/30 bg-indigo-500/10 text-indigo-200'
              }`}
            >
              {influxStatus.state === 'ok' ? (
                <CheckCircle2 size={14} className="shrink-0" />
              ) : (
                <AlertTriangle size={14} className="shrink-0" />
              )}
              <span>{influxStatus.msg}</span>
            </div>
          )}
        </div>
      )}

      {/* Fila principal: Filtros (izquierda) + Gráfica doble eje (derecha) */}
      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* FILTROS */}
        <aside className="flex flex-col justify-between rounded-2xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.18em] text-slate-400">
              <Filter size={13} />
              Filtros
            </div>

            <label className="block text-xs text-slate-300">
              Variable principal
              <select
                value={primaryKey}
                onChange={(e) => setPrimaryKey(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-[#4ed7ff]/60 focus:outline-none"
              >
                {VARIABLES.map((v) => (
                  <option key={v.key} value={v.key} className="bg-[#080f1c]">
                    {v.label} ({v.getUnit(ctx)})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-slate-300">
              Variable secundaria (eje derecho)
              <select
                value={secondaryKey}
                onChange={(e) => setSecondaryKey(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-[#4ed7ff]/60 focus:outline-none"
              >
                <option value="ninguna" className="bg-[#080f1c]">Ninguna</option>
                {VARIABLES.map((v) => (
                  <option key={v.key} value={v.key} className="bg-[#080f1c]">
                    {v.label} ({v.getUnit(ctx)})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-slate-300">
              Rango
              <select
                value={rangeKey}
                onChange={(e) => {
                  setRangeKey(e.target.value);
                  setPage(1);
                }}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-[#4ed7ff]/60 focus:outline-none"
              >
                {RANGE_OPTIONS.map((r) => (
                  <option key={r.key} value={r.key} className="bg-[#080f1c]">
                    {r.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-slate-300">
              Origen
              <select
                value={originFilter}
                onChange={(e) => {
                  setOriginFilter(e.target.value);
                  setPage(1);
                }}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#080f1c] px-3 py-2 text-xs text-white focus:border-[#4ed7ff]/60 focus:outline-none"
              >
                <option value="todos" className="bg-[#080f1c]">Todos</option>
                <option value="REAL" className="bg-[#080f1c]">REAL · ESP32 / InfluxDB</option>
                <option value="SIMULADOR" className="bg-[#080f1c]">Solo SIMULADOR</option>
              </select>
            </label>

            <div className="rounded-xl border border-white/[.06] bg-black/20 p-3 text-[11px] leading-relaxed text-slate-400">
              <p className="font-semibold text-slate-200">
                {filteredRows.length.toLocaleString('es-ES')} lecturas en el rango
              </p>
              <p className="mt-1">
                REAL/Influx: <span className="text-[#54e5b1] font-semibold">{countRealVisible}</span>
                {' · '}
                SIM: <span className="text-[#4ed7ff] font-semibold">{countSimVisible}</span>
              </p>
              <p className="mt-1 text-slate-500">
                Ventana InfluxDB: {rangeOpt.window} · sesión local máx. 2 000 pts por modo.
              </p>
            </div>
          </div>

          {/* Utilidades de prueba aisladas solo para SIMULADOR */}
          <div className="mt-5 space-y-2 border-t border-white/[.07] pt-4">
            <button
              type="button"
              onClick={() => {
                onSeedSim24h();
                setRangeKey('24h');
                setPage(1);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#4ed7ff]/35 bg-[#4ed7ff]/10 px-3 py-2 text-[11px] font-semibold text-[#4ed7ff] transition hover:bg-[#4ed7ff]/20"
            >
              <FlaskConical size={13} />
              Cargar demo 24 h (SIM)
            </button>
            {simLog.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearSimLog();
                  setPage(1);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-[11px] font-medium text-slate-400 transition hover:border-rose-400/35 hover:text-rose-300"
              >
                <Trash2 size={12} />
                Limpiar buffer SIM
              </button>
            )}
          </div>
        </aside>

        {/* GRÁFICA DOBLE EJE + KPIs */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-slate-300">
              <Clock size={14} style={{ color: primaryVar.color }} />
              <span>
                {primaryVar.label} · {rangeOpt.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {/* Selector Suavizada / Exacta */}
              <div
                role="group"
                aria-label="Estilo de trazo"
                className="inline-flex items-center rounded-lg border border-white/10 bg-[#080f1c] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setSmoothMode(true)}
                  aria-pressed={smoothMode}
                  className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                    smoothMode ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Suavizada
                </button>
                <button
                  type="button"
                  onClick={() => setSmoothMode(false)}
                  aria-pressed={!smoothMode}
                  className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                    !smoothMode ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Exacta
                </button>
              </div>

              {stats && (
                <>
                  <span className="rounded-lg border border-white/[.07] bg-black/25 px-2.5 py-1 text-slate-400">
                    Mín: <strong className="font-display text-white">{primaryVar.format(stats.min, ctx)}</strong>
                  </span>
                  <span className="rounded-lg border border-white/[.07] bg-black/25 px-2.5 py-1 text-slate-400">
                    Prom: <strong className="font-display text-white">{primaryVar.format(stats.avg, ctx)}</strong>
                  </span>
                  <span className="rounded-lg border border-white/[.07] bg-black/25 px-2.5 py-1 text-slate-400">
                    Máx: <strong className="font-display text-white">{primaryVar.format(stats.max, ctx)}</strong>
                  </span>
                  <span
                    className={`rounded-lg border px-2.5 py-1 ${
                      stats.outPct > 10
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                        : 'border-white/[.07] bg-black/25 text-slate-400'
                    }`}
                  >
                    Fuera rango: <strong className="font-display">{stats.outPct.toFixed(1)}%</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 h-[330px] w-full">
            {chartData.length < 2 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/[.08] bg-black/15 px-4 text-center">
                <p className="text-sm font-medium text-slate-300">
                  Aún no hay suficientes lecturas en este filtro
                </p>
                <p className="max-w-md text-xs text-slate-500">
                  Conecta <strong className="text-slate-300">InfluxDB</strong> arriba para ver datos históricos reales del ESP32, deja correr el tablero recibiendo telemetría o pulsa <strong className="text-[#4ed7ff]">Cargar demo 24 h (SIM)</strong> para probar la vista.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 12, right: secondaryVar ? 10 : 6, left: 0, bottom: 4 }}>
                  <defs>
                    <linearGradient id={`hist-fill-${primaryVar.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={primaryVar.color} stopOpacity={0.28} />
                      <stop offset="70%" stopColor={primaryVar.color} stopOpacity={0.05} />
                      <stop offset="100%" stopColor={primaryVar.color} stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid stroke="rgba(255,255,255,.05)" strokeDasharray="3 6" vertical={false} />

                  <XAxis
                    dataKey="ts"
                    type="number"
                    scale="time"
                    domain={['dataMin', 'dataMax']}
                    tickCount={8}
                    stroke="#64748b"
                    fontSize={10}
                    minTickGap={34}
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(255,255,255,.08)' }}
                    tickFormatter={(ts) => formatAxisTick(ts, rangeKey)}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={leftAxis.domain}
                    ticks={leftAxis.ticks}
                    stroke={primaryVar.color}
                    fontSize={10}
                    width={48}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatTickWithShortUnit(v, primaryVar, ctx)}
                  />
                  {secondaryVar && (
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={rightAxis.domain}
                      ticks={rightAxis.ticks}
                      stroke={secondaryVar.color}
                      strokeOpacity={0.85}
                      fontSize={10}
                      width={48}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => formatTickWithShortUnit(v, secondaryVar, ctx)}
                    />
                  )}

                  <ReferenceArea
                    yAxisId="left"
                    y1={primaryRange[0]}
                    y2={primaryRange[1]}
                    fill={primaryVar.color}
                    fillOpacity={0.08}
                    strokeOpacity={0}
                  />
                  <ReferenceLine
                    yAxisId="left"
                    y={primaryRange[0]}
                    stroke={primaryVar.color}
                    strokeOpacity={0.45}
                    strokeDasharray="4 4"
                    label={{
                      value: `mín ${primaryVar.format(primaryRange[0], ctx)}`,
                      position: 'insideBottomLeft',
                      dx: 6,
                      fill: primaryVar.color,
                      fillOpacity: 0.8,
                      fontSize: 10,
                    }}
                  />
                  {!primaryVar.isMinOnly && (
                    <ReferenceLine
                      yAxisId="left"
                      y={primaryRange[1]}
                      stroke={primaryVar.color}
                      strokeOpacity={0.45}
                      strokeDasharray="4 4"
                      label={{
                        value: `máx ${primaryVar.format(primaryRange[1], ctx)}`,
                        position: 'insideTopLeft',
                        dx: 6,
                        fill: primaryVar.color,
                        fillOpacity: 0.8,
                        fontSize: 10,
                      }}
                    />
                  )}

                  <Tooltip
                    cursor={{ stroke: 'rgba(255,255,255,0.22)', strokeWidth: 1, strokeDasharray: '4 4' }}
                    content={(
                      <CustomHistoryTooltip
                        primaryVar={primaryVar}
                        secondaryVar={secondaryVar}
                        primaryRange={primaryRange}
                        ctx={ctx}
                      />
                    )}
                  />

                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="primaryPlot"
                    baseValue="dataMin"
                    stroke={primaryVar.color}
                    strokeWidth={2.5}
                    fill={`url(#hist-fill-${primaryVar.key})`}
                    dot={false}
                    activeDot={{ r: 5, fill: primaryVar.color, stroke: '#080f1c', strokeWidth: 2 }}
                    connectNulls
                    isAnimationActive={false}
                  />

                  {secondaryVar && (
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="secondaryPlot"
                      stroke={secondaryVar.color}
                      strokeWidth={1.7}
                      strokeOpacity={0.82}
                      strokeDasharray="5 4"
                      dot={false}
                      activeDot={{ r: 4, fill: secondaryVar.color, stroke: '#080f1c', strokeWidth: 2 }}
                      connectNulls
                      isAnimationActive={false}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Leyenda */}
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-white/[.06] pt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm" style={{ background: `linear-gradient(180deg, ${primaryVar.color} 0%, ${primaryVar.color}22 100%)`, borderTop: `2px solid ${primaryVar.color}` }} />
              {primaryVar.label} ({primaryVar.getUnit(ctx)})
            </span>
            {secondaryVar && (
              <span className="flex items-center gap-1.5">
                <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: secondaryVar.color }} />
                {secondaryVar.label} ({secondaryVar.getUnit(ctx)})
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-4 rounded border border-dashed"
                style={{
                  borderColor: primaryVar.color,
                  backgroundColor: `${primaryVar.color}22`,
                }}
              />
              Banda ideal S{semanaActual}: {primaryVar.format(primaryRange[0], ctx)}–{primaryVar.format(primaryRange[1], ctx)} {primaryVar.getUnit(ctx)}
            </span>
            {smoothMode && (
              <span className="ml-auto text-[11px] text-slate-500">
                Trazo suavizado · KPIs y tooltip muestran valores reales
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabla paginada: ÚLTIMAS LECTURAS */}
      <div className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#101b2d]/90 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.07] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {originFilter === 'SIMULADOR' ? (
              <OriginBadge origen="SIMULADOR" />
            ) : originFilter === 'REAL' ? (
              <OriginBadge origen="REAL" />
            ) : null}
            <h2 className="text-xs font-semibold uppercase tracking-[.18em] text-slate-200">
              Últimas lecturas
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">
            {filteredRows.length.toLocaleString('es-ES')} registros totales
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[.06] bg-black/20 text-[10px] uppercase tracking-[.14em] text-slate-500">
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Origen</th>
                <th className="px-4 py-3 font-semibold">T °C</th>
                <th className="px-4 py-3 font-semibold">HR %</th>
                <th className="px-4 py-3 font-semibold">NH₃</th>
                <th className="px-4 py-3 font-semibold">CO₂</th>
                <th className="px-4 py-3 font-semibold">Lux</th>
                <th className="px-4 py-3 font-semibold">Alim. ({foodUnitCfg.label})</th>
                <th className="px-4 py-3 font-semibold">Agua</th>
                <th className="px-4 py-3 font-semibold">Actuadores</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[.04]">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-xs text-slate-500">
                    No hay filas para mostrar con el filtro actual.
                  </td>
                </tr>
              ) : (
                pageRows.map((r) => {
                  const tOut = r.temperatura !== null && (r.temperatura < rangos.temperatura[0] || r.temperatura > rangos.temperatura[1]);
                  const nhOut = r.amoniaco !== null && r.amoniaco > rangos.amoniaco[1];
                  const waterOut = r.aguaPct !== null && r.aguaPct < waterMinAlertPct;
                  const foodDisplay = r.alimento === null || r.alimento === undefined
                    ? '—'
                    : foodUnitCfg.format(r.alimento * foodUnitCfg.factor);

                  return (
                    <tr key={r.id} className="transition hover:bg-white/[.025]">
                      <td className="whitespace-nowrap px-4 py-2.5 font-display text-slate-300">
                        {formatFullDate(r.ts)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <OriginBadge origen={r.origen} />
                      </td>
                      <td className={`whitespace-nowrap px-4 py-2.5 font-display font-semibold ${tOut ? 'text-rose-400' : 'text-white'}`}>
                        {r.temperatura !== null ? r.temperatura.toFixed(1) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-display text-slate-300">
                        {r.humedad !== null ? r.humedad.toFixed(0) : '—'}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-2.5 font-display font-semibold ${nhOut ? 'text-amber-300' : 'text-slate-200'}`}>
                        {r.amoniaco !== null ? r.amoniaco.toFixed(1) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-display text-slate-300">
                        {r.calidad_aire !== null ? Math.round(r.calidad_aire) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-display text-slate-400">
                        {r.luminosidad !== null ? Math.round(r.luminosidad) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-display text-amber-200/90">
                        {foodDisplay}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-2.5 font-display ${waterOut ? 'font-semibold text-rose-400' : 'text-sky-300'}`}>
                        {r.aguaPct !== null ? `${r.aguaPct}% (${r.aguaCm.toFixed(1)} cm)` : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <ActuatorBadges row={r} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[.07] px-5 py-3 text-xs text-slate-400">
          <span>
            Página <strong className="text-white">{safePage}</strong> de <strong className="text-white">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0b1526] px-3 py-1.5 font-medium text-slate-200 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft size={14} />
              Anterior
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0b1526] px-3 py-1.5 font-medium text-slate-200 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              Siguiente
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}