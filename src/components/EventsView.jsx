import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Droplets,
  Flame,
  Plus,
  RotateCcw,
  Scale,
  Skull,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wheat,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const DAILY_STORAGE_KEY = 'pollotech_registros_diarios_v1';
const FINANCE_STORAGE_KEY = 'pollotech_finanzas_cfg_v1';

const ROSS_308_TARGET = [
  { dia: 0, targetG: 42 },
  { dia: 7, targetG: 195 },
  { dia: 14, targetG: 510 },
  { dia: 21, targetG: 980 },
  { dia: 28, targetG: 1580 },
  { dia: 35, targetG: 2250 },
  { dia: 42, targetG: 2920 },
];

const DEFAULT_FINANCE_CFG = {
  precioPollito: 0.65,
  precioAlimentoKg: 0.58,
  precioEnergiaKwh: 0.11,
  precioAguaL: 0.002,
  costoSanitario: 120,
  otrosGastos: 85,
  precioVentaKgPie: 1.65,
};

const EQ_TICKS = ['D0', 'D7', 'D14', 'D21', 'D28', 'D35', 'D42'];

function getTargetWeightForDay(dia) {
  if (dia <= 0) return 42;
  for (let i = 0; i < ROSS_308_TARGET.length - 1; i += 1) {
    const a = ROSS_308_TARGET[i];
    const b = ROSS_308_TARGET[i + 1];
    if (dia >= a.dia && dia <= b.dia) {
      const t = (dia - a.dia) / (b.dia - a.dia);
      return Math.round(a.targetG + t * (b.targetG - a.targetG));
    }
  }
  return 2920;
}

function formatUsd(value, showPlus = false) {
  const num = Number(value) || 0;
  const abs = Math.abs(num).toFixed(2);
  if (num < 0) return `-$${abs}`;
  if (showPlus && num > 0) return `+$${abs}`;
  return `$${abs}`;
}

function buildDemo21Days(avesIniciales = 1500) {
  const rows = [];
  let peso = 42;
  for (let d = 1; d <= 21; d += 1) {
    const target = getTargetWeightForDay(d);
    peso = Math.round(target * (0.95 + Math.random() * 0.08));
    const bajas = d <= 5 ? Math.floor(Math.random() * 4) + 1 : Math.floor(Math.random() * 2);
    const alimentoKg = Number((avesIniciales * (0.018 + d * 0.0046)).toFixed(1));
    const aguaL = Number((alimentoKg * (1.68 + (Math.random() - 0.5) * 0.14)).toFixed(1));
    const energiaKwh = Number((3.8 + (d <= 12 ? 4.2 : 2.1) + Math.random() * 1.4).toFixed(1));

    rows.push({
      id: `demo-d-${d}`,
      dia: d,
      fecha: new Date(Date.now() - (21 - d) * 86400000).toISOString().slice(0, 10),
      bajas: Math.min(bajas, Math.max(0, Math.floor(avesIniciales * 0.02))),
      pesoG: peso,
      alimentoKg,
      aguaL,
      energiaKwh,
      nota:
        d === 1
          ? 'Recepción de pollitos BB'
          : d === 7
            ? 'Vacuna Newcastle / Gumboro'
            : d === 14
              ? 'Refuerzo vitamínico'
              : '',
    });
  }
  return rows;
}

function KpiBox({ label, value, sub, icon: Icon, color = '#54e5b1' }) {
  return (
    <div className="rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#0f1e34]/90 to-[#0b1627]/95 p-4 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">
          {label}
        </span>
        {Icon && <Icon size={15} style={{ color }} />}
      </div>
      <div className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
        {value}
      </div>
      {sub && <p className="mt-1 text-[11px] text-slate-500">{sub}</p>}
    </div>
  );
}

function MiniSparkline({ values, color }) {
  const pts = values && values.length >= 2 ? values : [0, 1, 2, 3, 4];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const coords = pts
    .map((v, i) => {
      const x = 2 + (i / (pts.length - 1)) * 76;
      const y = 24 - ((v - min) / span) * 20;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg className="h-7 w-20 shrink-0" viewBox="0 0 80 28" fill="none" aria-hidden="true">
      <polyline
        points={coords}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function renderBarTopLabel(props) {
  const { x, y, width, value, index } = props;
  if (x == null || y == null || width == null || value == null) return null;
  const color = index === 0 ? '#54e5b1' : '#ff9f43';
  return (
    <text
      x={x + width / 2}
      y={y - 9}
      fill={color}
      textAnchor="middle"
      fontSize={12}
      fontWeight={700}
      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
    >
      {formatUsd(value)}
    </text>
  );
}

function BalanceTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const color = item?.payload?.textColor || '#54e5b1';
  return (
    <div className="rounded-xl border border-slate-600/50 bg-[#0e172a] px-3 py-2 shadow-xl">
      <p className="text-[11px] font-semibold text-slate-200">{item?.payload?.name}</p>
      <p className="mt-0.5 font-mono text-xs font-bold tabular-nums" style={{ color }}>
        Monto: {formatUsd(item?.value)}
      </p>
    </div>
  );
}

export default function EventsView({
  isSim,
  activeLot,
  semanaActual = 1,
  realLog = [],
  simLog = [],
  onBackToDashboard,
}) {
  const [tab, setTab] = useState('indicadores'); // 'indicadores' | 'rentabilidad' | 'bitacora'
  const [logFilter, setLogFilter] = useState('ALL');
  const [showAddForm, setShowAddForm] = useState(false);

  const lotKey = activeLot?.id || 'default';
  const avesIniciales = Number(activeLot?.cantidadInicial || activeLot?.aves || 1500);
  const lotRaza = activeLot?.raza || 'Ross 308';

  const [dailyMap, setDailyMap] = useState(() => {
    try {
      const saved = localStorage.getItem(DAILY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [finCfg, setFinCfg] = useState(() => {
    try {
      const saved = localStorage.getItem(FINANCE_STORAGE_KEY);
      return saved ? { ...DEFAULT_FINANCE_CFG, ...JSON.parse(saved) } : DEFAULT_FINANCE_CFG;
    } catch {
      return DEFAULT_FINANCE_CFG;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(dailyMap));
    } catch {
      // Sin acceso a localStorage
    }
  }, [dailyMap]);

  useEffect(() => {
    try {
      localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(finCfg));
    } catch {
      // Sin acceso a localStorage
    }
  }, [finCfg]);

  const records = useMemo(() => {
    const list = dailyMap[lotKey] || [];
    return [...list].sort((a, b) => a.dia - b.dia);
  }, [dailyMap, lotKey]);

  const [form, setForm] = useState({
    dia: '',
    bajas: '0',
    pesoG: '',
    alimentoKg: '',
    aguaL: '',
    energiaKwh: '',
    nota: '',
  });

  const handleLoadDemo = () => {
    const demo = buildDemo21Days(avesIniciales);
    setDailyMap((prev) => ({ ...prev, [lotKey]: demo }));
  };

  const handleClearRecords = () => {
    setDailyMap((prev) => ({ ...prev, [lotKey]: [] }));
  };

  const handleAddRecord = (e) => {
    e.preventDefault();
    const nextDia = Number(form.dia) || (records.length > 0 ? records[records.length - 1].dia + 1 : 1);
    const entry = {
      id: `reg-${Date.now()}`,
      dia: nextDia,
      fecha: new Date().toISOString().slice(0, 10),
      bajas: Math.max(0, Number(form.bajas) || 0),
      pesoG: Math.max(42, Number(form.pesoG) || getTargetWeightForDay(nextDia)),
      alimentoKg: Math.max(0, Number(form.alimentoKg) || 0),
      aguaL: Math.max(0, Number(form.aguaL) || 0),
      energiaKwh: Math.max(0, Number(form.energiaKwh) || 0),
      nota: form.nota.trim(),
    };
    setDailyMap((prev) => ({
      ...prev,
      [lotKey]: [...(prev[lotKey] || []).filter((r) => r.dia !== nextDia), entry].sort((a, b) => a.dia - b.dia),
    }));
    setForm({ dia: '', bajas: '0', pesoG: '', alimentoKg: '', aguaL: '', energiaKwh: '', nota: '' });
    setShowAddForm(false);
  };

  // ===== CÁLCULOS ZOOTÉCNICOS =====
  const stats = useMemo(() => {
    const totalBajas = records.reduce((s, r) => s + r.bajas, 0);
    const avesVivas = Math.max(0, avesIniciales - totalBajas);
    const mortalidadPct = avesIniciales > 0 ? (totalBajas / avesIniciales) * 100 : 0;
    const viabilidadPct = Math.max(0, 100 - mortalidadPct);

    const last = records[records.length - 1] || null;
    const diaEdad = last ? last.dia : 0;
    const pesoActualG = last ? last.pesoG : 42;
    const pesoKg = pesoActualG / 1000;
    const gdp = diaEdad > 0 ? (pesoActualG - 42) / diaEdad : 0;

    const alimentoTotalKg = records.reduce((s, r) => s + r.alimentoKg, 0);
    const aguaTotalL = records.reduce((s, r) => s + r.aguaL, 0);
    const energiaTotalKwh = records.reduce((s, r) => s + r.energiaKwh, 0);

    const biomasaVivaKg = avesVivas * pesoKg;
    const ca = biomasaVivaKg > 0 && alimentoTotalKg > 0 ? alimentoTotalKg / biomasaVivaKg : 0;
    const iep = diaEdad > 0 && ca > 0 ? ((viabilidadPct * pesoKg) / (diaEdad * ca)) * 100 : 0;
    const relacionAguaAlim = alimentoTotalKg > 0 ? aguaTotalL / alimentoTotalKg : 0;

    return {
      diaEdad,
      totalBajas,
      avesVivas,
      mortalidadPct,
      viabilidadPct,
      pesoActualG,
      pesoKg,
      gdp,
      alimentoTotalKg,
      aguaTotalL,
      energiaTotalKwh,
      biomasaVivaKg,
      ca,
      iep,
      relacionAguaAlim,
    };
  }, [records, avesIniciales]);

  const weightChartData = useMemo(
    () =>
      records.map((r) => ({
        dia: `d${r.dia}`,
        medido: r.pesoG,
        objetivo: getTargetWeightForDay(r.dia),
      })),
    [records]
  );

  // ===== CÁLCULOS FINANCIEROS (USD) =====
  const finance = useMemo(() => {
    const pPollito = Number(finCfg.precioPollito || 0);
    const pAlimento = Number(finCfg.precioAlimentoKg || 0);
    const pEnergia = Number(finCfg.precioEnergiaKwh || 0);
    const pAgua = Number(finCfg.precioAguaL || 0);
    const pVenta = Number(finCfg.precioVentaKgPie || 0);

    const costoPollito = avesIniciales * pPollito;
    const costoAlimento = stats.alimentoTotalKg * pAlimento;
    const costoEnergia = stats.energiaTotalKwh * pEnergia;
    const costoAgua = stats.aguaTotalL * pAgua;
    const costoSanitario = Number(finCfg.costoSanitario || 0);
    const otrosGastos = Number(finCfg.otrosGastos || 0);

    const totalEgresos = costoPollito + costoAlimento + costoEnergia + costoAgua + costoSanitario + otrosGastos;
    const ingresosProyectados = stats.biomasaVivaKg * pVenta;
    const utilidad = ingresosProyectados - totalEgresos;
    const roi = totalEgresos > 0 ? (utilidad / totalEgresos) * 100 : 0;
    const coberturaPct = totalEgresos > 0 ? (ingresosProyectados / totalEgresos) * 100 : 0;
    const costoPorKg = stats.biomasaVivaKg > 0 ? totalEgresos / stats.biomasaVivaKg : 0;
    const pesoEquilibrioKg = pVenta > 0 ? totalEgresos / pVenta : 0;

    return {
      costoPollito,
      costoAlimento,
      costoEnergia,
      costoAgua,
      costoSanitario,
      otrosGastos,
      totalEgresos,
      ingresosProyectados,
      utilidad,
      roi,
      coberturaPct,
      costoPorKg,
      pesoEquilibrioKg,
      pAlimento,
      pEnergia,
      pAgua,
      pVenta,
    };
  }, [avesIniciales, finCfg, stats]);

  // Desglose unificado para Donut y Barras proporcionales
  const costItems = useMemo(() => {
    const raw = [
      { key: 'sanitario', label: 'Plan sanitario', shortLabel: 'Sanitario', value: finance.costoSanitario, color: '#ff9f43' },
      { key: 'otros', label: 'Otros gastos', shortLabel: 'Otros', value: finance.otrosGastos, color: '#ff5c6c' },
      { key: 'alimento', label: 'Alimento', shortLabel: 'Alimento', value: finance.costoAlimento, color: '#54e5b1' },
      { key: 'pollito', label: 'Pollito BB', shortLabel: 'Pollito', value: finance.costoPollito, color: '#4ed7ff' },
      { key: 'energia', label: 'Energía eléctrica', shortLabel: 'Energía', value: finance.costoEnergia, color: '#ffcf5a' },
      { key: 'agua', label: 'Agua', shortLabel: 'Agua', value: finance.costoAgua, color: '#38bdf8' },
    ];
    return raw.map((item) => ({
      ...item,
      pct: finance.totalEgresos > 0 ? (item.value / finance.totalEgresos) * 100 : 0,
    }));
  }, [finance]);

  const orderedGridCosts = useMemo(() => {
    const order = ['pollito', 'alimento', 'energia', 'agua', 'sanitario', 'otros'];
    return order.map((k) => costItems.find((i) => i.key === k)).filter(Boolean);
  }, [costItems]);

  const donutData = useMemo(() => {
    const nonZero = costItems.filter((c) => c.value > 0);
    return nonZero.length > 0
      ? nonZero
      : [{ key: 'empty', label: 'Sin egresos', value: 1, color: '#1e293b', pct: 0 }];
  }, [costItems]);

  const financeBarData = useMemo(
    () => [
      { name: 'Ingresos est.', monto: Number(finance.ingresosProyectados.toFixed(2)), fill: 'url(#pt-bar-ing)', textColor: '#54e5b1' },
      { name: 'Egresos tot.', monto: Number(finance.totalEgresos.toFixed(2)), fill: 'url(#pt-bar-egr)', textColor: '#ff9f43' },
    ],
    [finance.ingresosProyectados, finance.totalEgresos]
  );

  // ===== PROYECCIÓN D0 -> D42 Y PUNTO DE EQUILIBRIO =====
  const projection = useMemo(() => {
    const byDay = new Map(records.map((r) => [r.dia, r]));
    const fixedCosts = finance.costoPollito + finance.costoSanitario + finance.otrosGastos;
    const baseTargetAtCurrent = stats.diaEdad > 0 ? getTargetWeightForDay(stats.diaEdad) : 42;
    const weightRatio =
      stats.diaEdad > 0 && baseTargetAtCurrent > 0
        ? Math.max(0.8, Math.min(1.2, stats.pesoActualG / baseTargetAtCurrent))
        : 1;
    const caEst = stats.ca > 0 ? Math.max(1.5, Math.min(2.4, stats.ca)) : 1.75;
    const waterRatioEst = stats.relacionAguaAlim > 0 ? Math.max(1.5, Math.min(2.2, stats.relacionAguaAlim)) : 1.7;
    const avgEnergyPerDay =
      stats.diaEdad > 0 ? stats.energiaTotalKwh / stats.diaEdad : Math.max(2, (avesIniciales / 50) * 5);

    let cumBajas = 0;
    let cumFeed = 0;
    let cumWater = 0;
    let cumEnergy = 0;
    let lastPesoG = 42;
    let breakEvenDay = null;
    let breakEvenAmount = 0;

    const series = [];
    for (let d = 0; d <= 42; d += 1) {
      let avesD = avesIniciales;
      let pesoG = lastPesoG;

      if (d === 0) {
        avesD = avesIniciales;
        pesoG = 42;
      } else if (d <= stats.diaEdad) {
        const rec = byDay.get(d);
        if (rec) {
          cumBajas += rec.bajas;
          cumFeed += rec.alimentoKg;
          cumWater += rec.aguaL;
          cumEnergy += rec.energiaKwh;
          pesoG = rec.pesoG;
        } else {
          pesoG = Math.round(getTargetWeightForDay(d) * weightRatio);
        }
        avesD = Math.max(0, avesIniciales - cumBajas);
        lastPesoG = pesoG;
      } else {
        avesD = Math.max(0, Math.round(stats.avesVivas * Math.pow(0.999, d - stats.diaEdad)));
        pesoG = Math.round(getTargetWeightForDay(d) * weightRatio);
        const gainKg = Math.max(0, (pesoG - lastPesoG) / 1000);
        const incFeed = avesD * gainKg * caEst;
        const incWater = incFeed * waterRatioEst;
        cumFeed += incFeed;
        cumWater += incWater;
        cumEnergy += avgEnergyPerDay;
        lastPesoG = pesoG;
      }

      const biomasaKg = avesD * (pesoG / 1000);
      const ingresos = Number((biomasaKg * finance.pVenta).toFixed(2));
      const egresos = Number(
        (fixedCosts + cumFeed * finance.pAlimento + cumWater * finance.pAgua + cumEnergy * finance.pEnergia).toFixed(2)
      );

      if (d >= 1 && breakEvenDay === null && egresos > 0 && ingresos >= egresos) {
        breakEvenDay = d;
        breakEvenAmount = ingresos;
      }

      series.push({
        dia: d,
        label: `D${d}`,
        aves: avesD,
        pesoG,
        pesoKg: pesoG / 1000,
        biomasaKg,
        ingresos,
        egresos,
      });
    }

    const d42 = series[series.length - 1];
    const d42Utilidad = d42.ingresos - d42.egresos;
    const d42Roi = d42.egresos > 0 ? (d42Utilidad / d42.egresos) * 100 : 0;

    const sliceEnd = Math.max(5, stats.diaEdad + 1);
    const sparkIngresos = series.slice(0, sliceEnd).map((p) => p.ingresos);
    const sparkEgresos = series.slice(0, sliceEnd).map((p) => p.egresos);

    return {
      series,
      breakEvenDay,
      breakEvenAmount,
      d42,
      d42Utilidad,
      d42Roi,
      sparkIngresos,
      sparkEgresos,
    };
  }, [records, avesIniciales, finance, stats]);

  // ===== BITÁCORA UNIFICADA =====
  const bitacoraRows = useMemo(() => {
    const merged = [
      ...realLog.map((r) => ({ ...r, tipo: 'REAL' })),
      ...simLog.map((r) => ({ ...r, tipo: 'SIMULADOR' })),
    ].sort((a, b) => (b.ts || 0) - (a.ts || 0));

    return (logFilter === 'ALL' ? merged : merged.filter((r) => r.tipo === logFilter)).slice(0, 80);
  }, [realLog, simLog, logFilter]);

  const cardSurface =
    'rounded-2xl border border-slate-700/40 bg-gradient-to-b from-[#0f1e34]/90 to-[#0b1627]/95 shadow-[0_10px_30px_-12px_rgba(2,6,23,0.65)]';

  return (
    <div className="space-y-5 py-7">
      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className={`mb-2 flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[.18em] ${isSim ? 'text-[#4ed7ff]' : 'text-[#54e5b1]'}`}>
            <ClipboardList size={13} />
            Administración y control · {activeLot?.codigo ?? 'Lote activo'} · Semana {semanaActual}
            {stats.diaEdad > 0 ? ` (Día ${stats.diaEdad})` : ''}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Indicadores, Rentabilidad y Bitácora
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Seguimiento zootécnico del lote ({avesIniciales.toLocaleString()} aves iniciales), balance de ingresos vs. egresos, proyección de punto de equilibrio y registro cronológico.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadDemo}
            className="flex items-center gap-1.5 rounded-xl border border-[#4ed7ff]/45 bg-[#0e2942] px-3.5 py-2 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#133657]"
          >
            <Sparkles size={14} />
            Cargar demo 21 días
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="flex items-center gap-1.5 rounded-xl border border-[#54e5b1]/50 bg-[#0d2e2a] px-3.5 py-2 text-xs font-semibold text-[#54e5b1] transition hover:bg-[#123d37]"
          >
            <Plus size={14} />
            Registro diario
          </button>
          {records.length > 0 && (
            <button
              type="button"
              onClick={handleClearRecords}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0c1829] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-rose-400/40 hover:text-rose-300"
            >
              <Trash2 size={14} />
              Limpiar
            </button>
          )}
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

      {/* PESTAÑAS INTERNAS */}
      <nav aria-label="Vistas del lote" className="flex flex-wrap items-center gap-2">
        {[
          { id: 'indicadores', label: 'Indicadores del lote', icon: Activity, iconClass: 'text-[#4ed7ff]' },
          { id: 'rentabilidad', label: 'Rentabilidad ($)', icon: DollarSign, iconClass: 'text-[#54e5b1]' },
          { id: 'bitacora', label: `Bitácora (${bitacoraRows.length})`, icon: ClipboardList, iconClass: 'text-[#ffcf5a]' },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-[#54e5b1]/50 bg-[#13263e] text-[#54e5b1] shadow'
                  : 'border-slate-800 bg-[#0c1829] text-slate-300 hover:text-white'
              }`}
            >
              <Icon size={15} className={active ? 'text-[#54e5b1]' : t.iconClass} />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* FORMULARIO OPCIONAL: + REGISTRO DIARIO */}
      {showAddForm && (
        <form
          onSubmit={handleAddRecord}
          className="rounded-2xl border border-[#54e5b1]/35 bg-[#0f1e34]/95 p-5 shadow-xl"
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.18em] text-[#54e5b1]">
            Agregar / actualizar registro diario
          </p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <input
              type="number"
              min="1"
              placeholder={`Día (${records.length + 1})`}
              value={form.dia}
              onChange={(e) => setForm((f) => ({ ...f, dia: e.target.value }))}
              className="rounded-xl border border-slate-700/70 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
            />
            <input
              type="number"
              min="0"
              placeholder="Bajas (aves)"
              value={form.bajas}
              onChange={(e) => setForm((f) => ({ ...f, bajas: e.target.value }))}
              className="rounded-xl border border-slate-700/70 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
            />
            <input
              type="number"
              min="42"
              placeholder="Peso prom. (g)"
              value={form.pesoG}
              onChange={(e) => setForm((f) => ({ ...f, pesoG: e.target.value }))}
              className="rounded-xl border border-slate-700/70 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
            />
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Alimento (kg)"
              value={form.alimentoKg}
              onChange={(e) => setForm((f) => ({ ...f, alimentoKg: e.target.value }))}
              className="rounded-xl border border-slate-700/70 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
            />
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Agua (L)"
              value={form.aguaL}
              onChange={(e) => setForm((f) => ({ ...f, aguaL: e.target.value }))}
              className="rounded-xl border border-slate-700/70 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
            />
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Energía (kWh)"
              value={form.energiaKwh}
              onChange={(e) => setForm((f) => ({ ...f, energiaKwh: e.target.value }))}
              className="rounded-xl border border-slate-700/70 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Nota opcional (ej. vacuna, cambio de cama...)"
              value={form.nota}
              onChange={(e) => setForm((f) => ({ ...f, nota: e.target.value }))}
              className="min-w-[240px] flex-1 rounded-xl border border-slate-700/70 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#54e5b1]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#54e5b1] px-4 py-2 text-xs font-bold text-[#042117] transition hover:bg-[#7aefca]"
            >
              Guardar día
            </button>
          </div>
        </form>
      )}

      {/* ==================== PESTAÑA 1: INDICADORES ==================== */}
      {tab === 'indicadores' && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            <KpiBox
              label="Día de edad"
              value={stats.diaEdad}
              sub={`Ingreso: ${activeLot?.fechaIngreso ?? '—'}`}
              icon={CalendarDays}
              color="#4ed7ff"
            />
            <KpiBox
              label="Aves vivas"
              value={stats.avesVivas.toLocaleString()}
              sub={`de ${avesIniciales.toLocaleString()} iniciales`}
              icon={CheckCircle2}
              color="#54e5b1"
            />
            <KpiBox
              label="Mortalidad acum."
              value={`${stats.mortalidadPct.toFixed(2)}%`}
              sub={`${stats.totalBajas} bajas registradas`}
              icon={Skull}
              color={stats.mortalidadPct > 4 ? '#f43f5e' : '#ffcf5a'}
            />
            <KpiBox
              label="Peso promedio"
              value={`${stats.pesoActualG.toLocaleString()} g`}
              sub={`GDP: ${stats.gdp.toFixed(1)} g/día`}
              icon={Scale}
              color="#bd8cff"
            />
            <KpiBox
              label="Conversión (CA)"
              value={stats.ca > 0 ? stats.ca.toFixed(2) : '—'}
              sub="kg alimento / kg peso vivo"
              icon={Wheat}
              color="#f59e0b"
            />
            <KpiBox
              label="IEP"
              value={stats.iep > 0 ? Math.round(stats.iep) : '—'}
              sub="Índice eficiencia productiva"
              icon={Activity}
              color="#54e5b1"
            />
            <KpiBox
              label="Alimento consumido"
              value={`${stats.alimentoTotalKg.toFixed(0)} kg`}
              sub="Acumulado del lote"
              icon={Wheat}
              color="#f59e0b"
            />
            <KpiBox
              label="Agua consumida"
              value={`${stats.aguaTotalL.toFixed(0)} L`}
              sub={`Relación agua:alim ${stats.relacionAguaAlim > 0 ? stats.relacionAguaAlim.toFixed(2) : '—'}`}
              icon={Droplets}
              color="#4ed7ff"
            />
            <KpiBox
              label="Energía consumida"
              value={`${stats.energiaTotalKwh.toFixed(1)} kWh`}
              sub="Foco, ventilación y bomba"
              icon={Zap}
              color="#ffcf5a"
            />
            <KpiBox
              label="Biomasa viva"
              value={`${stats.biomasaVivaKg.toFixed(0)} kg`}
              sub="Peso total en pie estimado"
              icon={Flame}
              color="#fb923c"
            />
          </div>

          {records.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#101b2d]/60 p-8 text-center">
              <p className="text-sm text-slate-300">
                Este lote aún no tiene registros diarios cargados.
              </p>
              <button
                type="button"
                onClick={handleLoadDemo}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#4ed7ff]/40 bg-[#4ed7ff]/15 px-4 py-2 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#4ed7ff]/25"
              >
                <Sparkles size={14} />
                Cargar demo de 21 días ({lotRaza})
              </button>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className={`${cardSurface} p-5`}>
                <h2 className="font-display text-base font-semibold text-white">
                  Peso promedio vs. curva objetivo {lotRaza}
                </h2>
                <div className="mt-4 h-[230px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightChartData} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="rgba(255,255,255,.05)" />
                      <XAxis dataKey="dia" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ background: '#0e172a', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10, fontSize: 11 }}
                        labelStyle={{ color: '#f8fafc', fontWeight: 600 }}
                        itemStyle={{ fontFamily: 'monospace' }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line
                        type="monotone"
                        dataKey="medido"
                        name="Peso medido (g)"
                        stroke="#54e5b1"
                        strokeWidth={2.5}
                        dot={{ r: 2.5 }}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="objetivo"
                        name={`Objetivo ${lotRaza}`}
                        stroke="#94a3b8"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`${cardSurface} p-5`}>
                <h2 className="font-display text-base font-semibold text-white">
                  Mortalidad diaria (aves)
                </h2>
                <div className="mt-4 h-[230px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={records.map((r) => ({ dia: `d${r.dia}`, bajas: r.bajas }))}
                      margin={{ top: 5, right: 10, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid vertical={false} stroke="rgba(255,255,255,.05)" />
                      <XAxis dataKey="dia" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ background: '#0e172a', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10, fontSize: 11 }}
                        labelStyle={{ color: '#f8fafc', fontWeight: 600 }}
                        itemStyle={{ color: '#fda4af', fontFamily: 'monospace' }}
                      />
                      <Bar dataKey="bajas" name="Bajas" fill="#f43f5e" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`${cardSurface} p-5`}>
                <h2 className="font-display text-base font-semibold text-white">
                  Consumo diario de agua (L)
                </h2>
                <div className="mt-4 h-[210px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={records.map((r) => ({ dia: `d${r.dia}`, aguaL: r.aguaL }))}
                      margin={{ top: 5, right: 10, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid vertical={false} stroke="rgba(255,255,255,.05)" />
                      <XAxis dataKey="dia" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ background: '#0e172a', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10, fontSize: 11 }}
                        labelStyle={{ color: '#f8fafc', fontWeight: 600 }}
                        itemStyle={{ color: '#4ed7ff', fontFamily: 'monospace' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="aguaL"
                        name="Agua (L)"
                        stroke="#4ed7ff"
                        fill="rgba(78,215,255,0.18)"
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`${cardSurface} p-5`}>
                <h2 className="font-display text-base font-semibold text-white">
                  Consumo diario de energía (kWh)
                </h2>
                <div className="mt-4 h-[210px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={records.map((r) => ({ dia: `d${r.dia}`, energiaKwh: r.energiaKwh }))}
                      margin={{ top: 5, right: 10, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid vertical={false} stroke="rgba(255,255,255,.05)" />
                      <XAxis dataKey="dia" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ background: '#0e172a', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10, fontSize: 11 }}
                        labelStyle={{ color: '#f8fafc', fontWeight: 600 }}
                        itemStyle={{ color: '#ffcf5a', fontFamily: 'monospace' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="energiaKwh"
                        name="Energía (kWh)"
                        stroke="#ffcf5a"
                        fill="rgba(255,207,90,0.18)"
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== PESTAÑA 2: RENTABILIDAD (DISEÑO STITCH) ==================== */}
      {tab === 'rentabilidad' && (
        <div className="space-y-5">
          {/* 4 KPI CARDS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* 1. Ingresos */}
            <article className={`${cardSurface} flex flex-col justify-between gap-3 border-t-2 border-t-[#54e5b1] p-5`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  Ingresos proyectados
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#54e5b1]/15 text-[#54e5b1]">
                  <TrendingUp size={15} />
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <span className="font-display text-3xl font-bold tracking-tight text-white tabular-nums">
                  {formatUsd(finance.ingresosProyectados)}
                </span>
                <MiniSparkline values={projection.sparkIngresos} color="#54e5b1" />
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {stats.biomasaVivaKg.toFixed(1)} kg × ${finance.pVenta.toFixed(2)}/kg
              </span>
            </article>

            {/* 2. Egresos */}
            <article className={`${cardSurface} flex flex-col justify-between gap-3 border-t-2 border-t-[#ff9f43] p-5`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  Egresos acumulados
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff9f43]/15 text-[#ff9f43]">
                  <TrendingDown size={15} />
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <span className="font-display text-3xl font-bold tracking-tight text-white tabular-nums">
                  {formatUsd(finance.totalEgresos)}
                </span>
                <MiniSparkline values={projection.sparkEgresos} color="#ff9f43" />
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                Costo/kg vivo: {stats.biomasaVivaKg > 0 ? formatUsd(finance.costoPorKg) : '—'}
              </span>
            </article>

            {/* 3. Utilidad */}
            <article
              className={`${cardSurface} flex flex-col justify-between gap-3 border-t-2 p-5 ${
                finance.utilidad >= 0 ? 'border-t-[#54e5b1]' : 'border-t-[#ff5c6c]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  Utilidad estimada
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    finance.utilidad >= 0
                      ? 'bg-[#54e5b1]/15 text-[#54e5b1]'
                      : 'bg-[#ff5c6c]/15 text-[#ff5c6c]'
                  }`}
                >
                  <DollarSign size={15} />
                </span>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <span
                  className={`font-display text-3xl font-bold tracking-tight tabular-nums ${
                    finance.utilidad >= 0 ? 'text-[#54e5b1]' : 'text-[#ff5c6c]'
                  }`}
                >
                  {formatUsd(finance.utilidad, true)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    finance.utilidad >= 0
                      ? 'bg-[#54e5b1]/15 text-[#54e5b1]'
                      : 'bg-[#ff5c6c]/15 text-[#ff8a96]'
                  }`}
                >
                  Día {stats.diaEdad} / 42
                </span>
              </div>
              <span className="text-xs text-slate-400">
                {finance.utilidad >= 0
                  ? 'Por encima de punto de equilibrio'
                  : 'Aún por debajo de punto de equilibrio'}
              </span>
            </article>

            {/* 4. ROI */}
            <article
              className={`${cardSurface} flex flex-col justify-between gap-3 border-t-2 p-5 ${
                finance.roi >= 0 ? 'border-t-[#4ed7ff]' : 'border-t-[#ff5c6c]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  ROI estimado
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    finance.roi >= 0
                      ? 'bg-[#4ed7ff]/15 text-[#4ed7ff]'
                      : 'bg-[#ff5c6c]/15 text-[#ff5c6c]'
                  }`}
                >
                  <Activity size={15} />
                </span>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <span
                  className={`font-display text-3xl font-bold tracking-tight tabular-nums ${
                    finance.roi >= 0 ? 'text-[#4ed7ff]' : 'text-[#ff5c6c]'
                  }`}
                >
                  {finance.roi.toFixed(1)}%
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    projection.d42Roi >= 0
                      ? 'bg-[#54e5b1]/15 text-[#54e5b1]'
                      : 'bg-[#ff9f43]/15 text-[#ffcf5a]'
                  }`}
                >
                  Cosecha est. {projection.d42Roi >= 0 ? '+' : ''}
                  {projection.d42Roi.toFixed(0)}%
                </span>
              </div>
              <span className="text-xs text-slate-400">Retorno sobre inversión actual</span>
            </article>
          </section>

          {/* CONTENIDO PRINCIPAL (12 COLS) */}
          <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
            {/* IZQUIERDA (8 COLS) */}
            <div className="flex flex-col gap-5 xl:col-span-8">
              <article className={`${cardSurface} flex flex-col gap-5 p-6`}>
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      Comparativo Ingresos vs. Egresos (USD)
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Balance financiero al Día {stats.diaEdad} y composición porcentual de costos operativos
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4ed7ff]/30 bg-[#4ed7ff]/10 px-3 py-1 font-mono text-xs font-semibold text-[#4ed7ff] tabular-nums">
                    Cobertura actual: {finance.coberturaPct.toFixed(1)}%
                  </span>
                </header>

                {/* SUB-GRILLA: Barras + Donut */}
                <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-12">
                  {/* Barras comparativas */}
                  <div className="flex flex-col rounded-xl border border-slate-800/80 bg-[#081220]/90 p-4 md:col-span-7">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-300">
                        Balance acumulado (USD)
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        Brecha: <strong className={finance.utilidad >= 0 ? 'text-[#54e5b1]' : 'text-slate-200'}>{formatUsd(finance.utilidad, true)}</strong>
                      </span>
                    </div>
                    <div className="h-[220px] flex-1">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={financeBarData} margin={{ top: 30, right: 12, left: -4, bottom: 4 }} barSize={66}>
                          <defs>
                            <linearGradient id="pt-bar-ing" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#54e5b1" />
                              <stop offset="100%" stopColor="#10b981" stopOpacity="0.65" />
                            </linearGradient>
                            <linearGradient id="pt-bar-egr" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#ff9f43" />
                              <stop offset="100%" stopColor="#ea580c" stopOpacity="0.7" />
                            </linearGradient>
                          </defs>
                          <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.12)" />
                          <XAxis dataKey="name" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis
                            tick={{ fill: '#94a3b8', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v) => `$${v}`}
                          />
                          <Tooltip
                            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                            content={<BalanceTooltip />}
                          />
                          <Bar dataKey="monto" radius={[8, 8, 0, 0]} isAnimationActive={false}>
                            {financeBarData.map((entry) => (
                              <Cell key={entry.name} fill={entry.fill} />
                            ))}
                            <LabelList dataKey="monto" content={renderBarTopLabel} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Donut distribución de egresos */}
                  <div className="flex flex-col rounded-xl border border-slate-800/80 bg-[#081220]/90 p-4 md:col-span-5">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-300">
                        Distribución de egresos
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#ff9f43]">
                        {finance.totalEgresos > 0 ? '100 %' : '0 %'}
                      </span>
                    </div>
                    <div className="relative h-[168px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Tooltip
                            formatter={(v, name) => [formatUsd(v), name]}
                            contentStyle={{ background: '#0e172a', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10, fontSize: 11 }}
                            labelStyle={{ color: '#cbd5e1', fontWeight: 600 }}
                            itemStyle={{ color: '#f1f5f9', fontFamily: 'monospace' }}
                          />
                          <Pie
                            data={donutData}
                            dataKey="value"
                            nameKey="label"
                            innerRadius="62%"
                            outerRadius="86%"
                            paddingAngle={donutData.length > 1 ? 2 : 0}
                            stroke="none"
                            isAnimationActive={false}
                          >
                            {donutData.map((entry) => (
                              <Cell key={entry.key} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-mono text-base font-bold text-white tabular-nums">
                          {formatUsd(finance.totalEgresos)}
                        </span>
                        <span className="text-[10px] text-slate-400">Total egresos</span>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] text-slate-300">
                      {costItems.slice(0, 6).map((item) => (
                        <span key={item.key} className="flex items-center gap-1.5 truncate">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="truncate">{item.shortLabel} {item.pct.toFixed(1)}%</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* GRÁFICO 3: PUNTO DE EQUILIBRIO (D0 -> D42) */}
                <div className="flex flex-col gap-2 rounded-xl border border-slate-800/80 bg-[#081220]/90 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-200">
                      Proyección de punto de equilibrio (Días 0–42)
                    </span>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                      <span className="flex items-center gap-1.5 text-[#54e5b1]">
                        <span className="h-0.5 w-3 bg-[#54e5b1]" />
                        Ingresos proyectados
                      </span>
                      <span className="flex items-center gap-1.5 text-[#ff9f43]">
                        <span className="h-0.5 w-3 border-t-2 border-dashed border-[#ff9f43]" />
                        Egresos acumulados
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-semibold ${
                          projection.breakEvenDay !== null
                            ? 'bg-[#ffcf5a]/15 text-[#ffcf5a]'
                            : 'bg-[#ff5c6c]/15 text-[#ff8a96]'
                        }`}
                      >
                        {projection.breakEvenDay !== null
                          ? `Equilibrio est.: Día ${projection.breakEvenDay}`
                          : 'Equilibrio: > Día 42'}
                      </span>
                    </div>
                  </div>

                  <div className="h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={projection.series} margin={{ top: 14, right: 14, left: -4, bottom: 0 }}>
                        <defs>
                          <linearGradient id="pt-eq-ing" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#54e5b1" stopOpacity={0.22} />
                            <stop offset="100%" stopColor="#54e5b1" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.12)" />
                        <XAxis
                          dataKey="label"
                          ticks={EQ_TICKS}
                          tick={{ fill: '#94a3b8', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: '#94a3b8', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `$${v}`}
                        />
                        <Tooltip
                          formatter={(val, name) => [formatUsd(val), name]}
                          contentStyle={{ background: '#0e172a', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10, fontSize: 11 }}
                          labelStyle={{ color: '#f8fafc', fontWeight: 600 }}
                          itemStyle={{ color: '#e2e8f0', fontFamily: 'monospace' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="ingresos"
                          name="Ingresos proy."
                          stroke="#54e5b1"
                          strokeWidth={2.4}
                          fill="url(#pt-eq-ing)"
                          dot={false}
                          isAnimationActive={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="egresos"
                          name="Egresos acum."
                          stroke="#ff9f43"
                          strokeWidth={2.1}
                          strokeDasharray="5 3"
                          dot={false}
                          isAnimationActive={false}
                        />
                        {stats.diaEdad > 0 && (
                          <ReferenceLine
                            x={`D${stats.diaEdad}`}
                            stroke="#4ed7ff"
                            strokeWidth={1.3}
                            strokeDasharray="3 3"
                            label={{ value: `D${stats.diaEdad} (Hoy)`, position: 'insideTopRight', fill: '#4ed7ff', fontSize: 10 }}
                          />
                        )}
                        {projection.breakEvenDay !== null && (
                          <ReferenceDot
                            x={`D${projection.breakEvenDay}`}
                            y={projection.breakEvenAmount}
                            r={5}
                            fill="#ffcf5a"
                            stroke="#081220"
                            strokeWidth={2}
                          />
                        )}
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Proyección basada en curva objetivo {lotRaza}, relación agua:alimento actual y mortalidad estimada de 0,1 %/día restante.
                  </p>
                </div>

                {/* DESGLOSE DE COSTOS CON BARRAS PROPORCIONALES */}
                <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-4 md:grid-cols-2">
                  {orderedGridCosts.map((item) => (
                    <div
                      key={item.key}
                      className="flex flex-col gap-2 rounded-xl border border-slate-800/80 bg-[#081220]/80 px-4 py-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-200">{item.label}</span>
                        <div className="flex items-center gap-2 font-mono tabular-nums">
                          <span className="text-[10px] text-slate-500">{item.pct.toFixed(1)}%</span>
                          <span className="text-xs font-semibold text-white">{formatUsd(item.value)}</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: item.value > 0 ? `${Math.max(2, Math.min(100, item.pct))}%` : '0%',
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            {/* DERECHA (4 COLS) */}
            <div className="flex flex-col gap-5 xl:col-span-4">
              {/* Tarifas y precios */}
              <article className={`${cardSurface} flex flex-col gap-4 p-6`}>
                <header className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      Tarifas y precios (USD)
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Ajusta estos valores a los costos reales de tu granja.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFinCfg(DEFAULT_FINANCE_CFG)}
                    className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-[#4ed7ff] transition hover:underline"
                  >
                    <RotateCcw size={11} />
                    Restaurar
                  </button>
                </header>

                <div className="flex flex-col gap-3">
                  {[
                    { key: 'precioPollito', label: 'Pollito BB ($/ave)', step: '0.01' },
                    { key: 'precioAlimentoKg', label: 'Alimento ($/kg)', step: '0.01' },
                    { key: 'precioEnergiaKwh', label: 'Energía ($/kWh)', step: '0.01' },
                    { key: 'precioAguaL', label: 'Agua ($/L)', step: '0.001' },
                    { key: 'costoSanitario', label: 'Plan sanitario ($ total)', step: '1' },
                    { key: 'otrosGastos', label: 'Otros gastos ($ total)', step: '1' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center justify-between gap-3 text-xs text-slate-200">
                      <span>{item.label}</span>
                      <input
                        type="number"
                        step={item.step}
                        min="0"
                        value={finCfg[item.key]}
                        onChange={(e) =>
                          setFinCfg((prev) => ({
                            ...prev,
                            [item.key]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-28 rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-1.5 text-right font-mono text-xs text-slate-100 tabular-nums outline-none focus:border-[#4ed7ff]"
                      />
                    </label>
                  ))}

                  <label className="flex items-center justify-between gap-3 border-t border-slate-800/80 pt-3 text-xs font-medium text-[#54e5b1]">
                    <span>Venta carne en pie ($/kg)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={finCfg.precioVentaKgPie}
                      onChange={(e) =>
                        setFinCfg((prev) => ({
                          ...prev,
                          precioVentaKgPie: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-28 rounded-xl border border-[#54e5b1]/45 bg-[#081220] px-3 py-1.5 text-right font-mono text-xs font-semibold text-[#54e5b1] tabular-nums outline-none focus:border-[#54e5b1]"
                    />
                  </label>
                </div>
              </article>

              {/* Proyección a cosecha (Día 42) */}
              <article
                className={`${cardSurface} flex flex-col gap-3 border-l-4 p-6 ${
                  projection.d42Utilidad >= 0 ? 'border-l-[#54e5b1]' : 'border-l-[#ff9f43]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-white">
                    Proyección a cosecha (Día 42)
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[#54e5b1]">{lotRaza}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  Con <strong className="text-white">{projection.d42.aves.toLocaleString()}</strong> aves proyectadas a{' '}
                  <strong className="text-white">{projection.d42.pesoKg.toFixed(2)} kg/ave</strong> (
                  <strong className="text-white">{projection.d42.biomasaKg.toFixed(1)} kg</strong> en pie):
                </p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Ingreso est. D42
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#54e5b1] tabular-nums">
                      {formatUsd(projection.d42.ingresos)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Peso equilibrio
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#ffcf5a] tabular-nums">
                      {finance.pesoEquilibrioKg.toFixed(1)} kg
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Egreso est. D42
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#ff9f43] tabular-nums">
                      {formatUsd(projection.d42.egresos)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#081220] p-3">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Utilidad est. D42
                    </span>
                    <p
                      className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
                        projection.d42Utilidad >= 0 ? 'text-[#54e5b1]' : 'text-[#ff5c6c]'
                      }`}
                    >
                      {formatUsd(projection.d42Utilidad, true)}
                    </p>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </div>
      )}

      {/* ==================== PESTAÑA 3: BITÁCORA ==================== */}
      {tab === 'bitacora' && (
        <div className={`${cardSurface} p-5`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white">
              Registro cronológico local
            </h2>
            <div className="inline-flex rounded-xl border border-white/10 bg-[#0b1526] p-1">
              {['ALL', 'REAL', 'SIMULADOR'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLogFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    logFilter === f ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {f === 'ALL' ? 'Todos' : f}
                </button>
              ))}
            </div>
          </div>

          {bitacoraRows.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Aún no hay eventos registrados en la sesión. Activa el Simulador o recibe datos del ESP32 para verlos aquí.
            </p>
          ) : (
            <div className="max-h-[420px] overflow-auto rounded-2xl border border-white/[.06]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#0b1526] text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Hora</th>
                    <th className="px-3 py-2.5">Origen</th>
                    <th className="px-3 py-2.5">Temp</th>
                    <th className="px-3 py-2.5">NH₃</th>
                    <th className="px-3 py-2.5">Agua</th>
                    <th className="px-3 py-2.5">Actuadores activos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[.05]">
                  {bitacoraRows.map((row) => {
                    const activeActs = [
                      row.calefactor ? 'Foco' : null,
                      row.fan1 && !row.fan1Fault ? 'V1' : null,
                      row.fan2 && !row.fan2Fault ? 'V2' : null,
                      row.bomba ? 'Bomba' : null,
                      row.tolvaAbierta ? 'Tolva' : null,
                    ].filter(Boolean);
                    return (
                      <tr key={row.id} className="hover:bg-white/[.03]">
                        <td className="px-3 py-2 font-mono text-slate-300">
                          {new Date(row.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              row.tipo === 'REAL'
                                ? 'bg-[#54e5b1]/15 text-[#54e5b1]'
                                : 'bg-[#4ed7ff]/15 text-[#4ed7ff]'
                            }`}
                          >
                            {row.tipo}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-white">{Number(row.temperatura).toFixed(1)} °C</td>
                        <td className="px-3 py-2 font-mono text-amber-300">{Number(row.amoniaco).toFixed(1)} ppm</td>
                        <td className="px-3 py-2 font-mono text-sky-300">{row.aguaPct !== null ? `${row.aguaPct}%` : '—'}</td>
                        <td className="px-3 py-2 text-slate-300">
                          {activeActs.length > 0 ? activeActs.join(' · ') : 'En espera'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}