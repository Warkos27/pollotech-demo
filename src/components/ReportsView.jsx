import { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckSquare,
  Download,
  FileDown,
  FileSpreadsheet,
  Info,
  Printer,
  RotateCcw,
  Square,
  User,
  Wallet,
} from 'lucide-react';

const DAILY_STORAGE_KEY = 'pollotech_registros_diarios_v1';
const REPORT_META_KEY = 'pollotech_reportes_meta_v1';

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #pt-report-paper, #pt-report-paper * { visibility: visible !important; }
  #pt-report-paper {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 18px !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
`;

function todayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function parseNonNegNumber(val) {
  const cleaned = String(val ?? '').trim().replace(',', '.');
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function parseOptionalNumber(val) {
  const cleaned = String(val ?? '').trim().replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function formatMoney(v) {
  const n = Number(v);
  const safe = Number.isFinite(n) ? n : 0;
  return `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (!Number.isFinite(d.getTime())) return '—';
  return d.toLocaleString('es-EC', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function pdfSafe(value) {
  return String(value ?? '-')
    .replaceAll('₂', '2')
    .replaceAll('₃', '3')
    .replaceAll('—', '-')
    .replaceAll('–', '-')
    .replaceAll('•', '|')
    .replaceAll('≤', '<=')
    .replaceAll('≥', '>=')
    .replaceAll('·', '|');
}

function csvEscape(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function buildFolio(lotCode) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const cleanCode = String(lotCode || 'LOTE').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10);
  return `PT-${y}${m}${d}-${cleanCode}`;
}

function calcDaysBetween(startISO, endISO) {
  if (!startISO || !endISO) return 0;
  const s = new Date(`${startISO}T12:00:00`).getTime();
  const e = new Date(`${endISO}T12:00:00`).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e)) return 0;
  return Math.max(0, Math.round((e - s) / 86400000));
}

function computeStats(rows, getter) {
  const nums = rows.map(getter).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (nums.length === 0) return null;
  const sum = nums.reduce((a, b) => a + b, 0);
  return {
    avg: sum / nums.length,
    min: Math.min(...nums),
    max: Math.max(...nums),
    last: nums[nums.length - 1],
    count: nums.length,
  };
}

function defaultMetaForLot() {
  return {
    clienteNombre: '',
    clienteDocumento: '',
    responsable: '',
    pesoInicialG: '',
    pesoFinalG: '',
    bajasManual: '',
    gastoAgua: '',
    gastoLuz: '',
    gastoComida: '',
    gastoOtros: '',
    notasReporte: '',
  };
}

function getSeverityLabel(sev) {
  if (sev === 'critica') return 'Crítica';
  if (sev === 'alerta') return 'Alerta';
  return 'Informativa';
}

function getAlarmStateLabel(st) {
  if (st === 'active') return 'Activa';
  if (st === 'acknowledged') return 'Reconocida';
  if (st === 'resolved') return 'Resuelta';
  return st || '—';
}

export default function ReportsView({
  lotes = [],
  activeLotId,
  isSim = false,
  realLog = [],
  simLog = [],
  realAlarms = [],
  simAlarms = [],
  rangosSemanales = {},
  calcularDiasEdad,
  semanaDesdeDias,
  foodUnit = 'g',
  foodUnits = {},
  waterMaxCm = 10,
  onSelectLot,
  onBackToDashboard,
}) {
  const [selectedLotId, setSelectedLotId] = useState(activeLotId || lotes[0]?.id || '');
  const selectedLot = useMemo(
    () => lotes.find((l) => l.id === selectedLotId) || lotes[0] || null,
    [lotes, selectedLotId]
  );

  const [sourceMode, setSourceMode] = useState(isSim ? 'sim' : 'real'); // 'real' | 'sim' | 'all'
  const [matchLotOnly, setMatchLotOnly] = useState(true);
  const [fechaDesde, setFechaDesde] = useState(selectedLot?.fechaIngreso || todayISO());
  const [fechaHasta, setFechaHasta] = useState(todayISO());
  const [sensorDetailLimit, setSensorDetailLimit] = useState('30'); // '20' | '30' | '60' | 'all'

  const [sections, setSections] = useState({
    gastos: true,
    diarios: true,
    alarmas: true,
    sensores: true,
    sensoresDetalle: true,
  });

  const [metaMap, setMetaMap] = useState(() => readJson(REPORT_META_KEY, {}));
  const [dailyMap, setDailyMap] = useState(() => readJson(DAILY_STORAGE_KEY, {}));
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (activeLotId && !selectedLotId) setSelectedLotId(activeLotId);
  }, [activeLotId, selectedLotId]);

  useEffect(() => {
    setSourceMode(isSim ? 'sim' : 'real');
  }, [isSim]);

  useEffect(() => {
    if (selectedLot) {
      const today = todayISO();
      setFechaDesde(selectedLot.fechaIngreso || today);
      setFechaHasta(selectedLot.fechaIngreso && selectedLot.fechaIngreso > today ? selectedLot.fechaIngreso : today);
    }
    setDailyMap(readJson(DAILY_STORAGE_KEY, {}));
  }, [selectedLot?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(REPORT_META_KEY, JSON.stringify(metaMap));
    } catch {
      // Sin acceso a localStorage
    }
  }, [metaMap]);

  const lotMeta = useMemo(() => {
    if (!selectedLot) return defaultMetaForLot();
    return { ...defaultMetaForLot(), ...(metaMap[selectedLot.id] || {}) };
  }, [metaMap, selectedLot]);

  const updateMeta = (field, value) => {
    if (!selectedLot) return;
    setMetaMap((prev) => ({
      ...prev,
      [selectedLot.id]: {
        ...defaultMetaForLot(),
        ...(prev[selectedLot.id] || {}),
        [field]: value,
      },
    }));
  };

  const resetCurrentMeta = () => {
    if (!selectedLot) return;
    setMetaMap((prev) => ({
      ...prev,
      [selectedLot.id]: defaultMetaForLot(),
    }));
    setStatusMsg('Datos manuales de este lote restablecidos.');
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const foodUnitCfg = foodUnits[foodUnit] || { label: 'g', factor: 1000, format: (v) => Math.round(v).toString() };

  // Rango en timestamps
  const rangeBounds = useMemo(() => {
    const startTs = fechaDesde ? new Date(`${fechaDesde}T00:00:00`).getTime() : 0;
    const endTs = fechaHasta ? new Date(`${fechaHasta}T23:59:59.999`).getTime() : Number.MAX_SAFE_INTEGER;
    return {
      startTs: Number.isFinite(startTs) ? startTs : 0,
      endTs: Number.isFinite(endTs) ? endTs : Number.MAX_SAFE_INTEGER,
    };
  }, [fechaDesde, fechaHasta]);

  // 1. Registros diarios del lote
  const dailyRecords = useMemo(() => {
    if (!selectedLot) return [];
    const raw = Array.isArray(dailyMap[selectedLot.id]) ? dailyMap[selectedLot.id] : [];
    return [...raw]
      .sort((a, b) => Number(a.dia || 0) - Number(b.dia || 0))
      .filter((r) => {
        if (!r.fecha) return true;
        return (!fechaDesde || r.fecha >= fechaDesde) && (!fechaHasta || r.fecha <= fechaHasta);
      });
  }, [dailyMap, selectedLot, fechaDesde, fechaHasta]);

  // 2. Lecturas de sensores
  const allCandidateLogs = useMemo(() => {
    if (sourceMode === 'real') return realLog;
    if (sourceMode === 'sim') return simLog;
    return [...realLog, ...simLog].sort((a, b) => (a.ts || 0) - (b.ts || 0));
  }, [sourceMode, realLog, simLog]);

  const filteredSensorLogs = useMemo(() => {
    if (!selectedLot) return [];
    return allCandidateLogs.filter((row) => {
      const tsOk = (row.ts || 0) >= rangeBounds.startTs && (row.ts || 0) <= rangeBounds.endTs;
      const lotOk = !matchLotOnly || row.lote === selectedLot.codigo;
      return tsOk && lotOk;
    });
  }, [allCandidateLogs, selectedLot, rangeBounds, matchLotOnly]);

  const sensorRowsForDetail = useMemo(() => {
    if (sensorDetailLimit === 'all') return filteredSensorLogs;
    const cap = Number(sensorDetailLimit) || 30;
    return filteredSensorLogs.slice(-cap);
  }, [filteredSensorLogs, sensorDetailLimit]);

  const sensorStats = useMemo(() => ({
    temperatura: computeStats(filteredSensorLogs, (r) => r.temperatura),
    humedad: computeStats(filteredSensorLogs, (r) => r.humedad),
    calidad_aire: computeStats(filteredSensorLogs, (r) => r.calidad_aire),
    amoniaco: computeStats(filteredSensorLogs, (r) => r.amoniaco),
    luminosidad: computeStats(filteredSensorLogs, (r) => r.luminosidad),
    alimento: computeStats(filteredSensorLogs, (r) => (Number.isFinite(r.alimento) ? r.alimento * foodUnitCfg.factor : null)),
    aguaPct: computeStats(filteredSensorLogs, (r) => r.aguaPct),
  }), [filteredSensorLogs, foodUnitCfg.factor]);

  // 3. Alarmas
  const allCandidateAlarms = useMemo(() => {
    if (sourceMode === 'real') return realAlarms;
    if (sourceMode === 'sim') return simAlarms;
    return [...realAlarms, ...simAlarms].sort(
      (a, b) => (b.activatedAt || b.startedAt || 0) - (a.activatedAt || a.startedAt || 0)
    );
  }, [sourceMode, realAlarms, simAlarms]);

  const filteredAlarms = useMemo(() => {
    if (!selectedLot) return [];
    return allCandidateAlarms.filter((a) => {
      const ts = a.activatedAt || a.startedAt || 0;
      const tsOk = ts === 0 || (ts >= rangeBounds.startTs && ts <= rangeBounds.endTs);
      const lotOk = !matchLotOnly || !a.lote || a.lote === selectedLot.codigo;
      return tsOk && lotOk;
    });
  }, [allCandidateAlarms, selectedLot, rangeBounds, matchLotOnly]);

  // 4. Población, mortalidad, días y pesos
  const lotMetrics = useMemo(() => {
    if (!selectedLot) {
      return {
        avesIniciales: 0,
        bajasTotales: 0,
        bajasOrigen: 'registros',
        avesVivas: 0,
        mortalidadPct: 0,
        dias: 0,
        semana: 1,
        pesoInicialG: null,
        pesoInicialOrigen: '—',
        pesoFinalG: null,
        pesoFinalOrigen: '—',
        gananciaG: null,
        biomasaKg: null,
      };
    }

    const avesIniciales = Number(selectedLot.cantidadInicial ?? selectedLot.aves ?? selectedLot.cantidad ?? 0);
    const bajasFromDaily = dailyRecords.reduce((s, r) => s + Number(r.bajas ?? r.mortalidad ?? 0), 0);
    const manualBajas = parseOptionalNumber(lotMeta.bajasManual);
    const hasDaily = dailyRecords.length > 0;
    const bajasTotales = hasDaily ? bajasFromDaily : manualBajas ?? 0;
    const bajasOrigen = hasDaily ? 'Registros diarios' : manualBajas !== null ? 'Manual' : 'Sin registros';

    const avesVivas = Math.max(0, avesIniciales - bajasTotales);
    const mortalidadPct = avesIniciales > 0 ? (bajasTotales / avesIniciales) * 100 : 0;

    const lastDaily = dailyRecords[dailyRecords.length - 1] || null;
    const firstDaily = dailyRecords[0] || null;

    const diasByDates = calcDaysBetween(selectedLot.fechaIngreso, fechaHasta || todayISO());
    const diasByFn = typeof calcularDiasEdad === 'function' ? calcularDiasEdad(selectedLot.fechaIngreso) : diasByDates;
    const dias = lastDaily?.dia ? Number(lastDaily.dia) : Math.max(0, Math.min(diasByDates, diasByFn >= 0 ? diasByDates : diasByFn));
    const semana = typeof semanaDesdeDias === 'function' ? semanaDesdeDias(dias) : Math.max(1, Math.min(4, Math.ceil((dias || 1) / 7)));

    const autoPesoIni = firstDaily?.pesoG ?? firstDaily?.peso ?? null;
    const autoPesoFin = lastDaily?.pesoG ?? lastDaily?.peso ?? null;

    const manualPesoIni = parseOptionalNumber(lotMeta.pesoInicialG);
    const manualPesoFin = parseOptionalNumber(lotMeta.pesoFinalG);

    const pesoInicialG = manualPesoIni !== null ? manualPesoIni : autoPesoIni !== null ? Number(autoPesoIni) : null;
    const pesoInicialOrigen = manualPesoIni !== null ? 'Manual' : autoPesoIni !== null ? 'Auto (D' + (firstDaily?.dia ?? 1) + ')' : '—';

    const pesoFinalG = manualPesoFin !== null ? manualPesoFin : autoPesoFin !== null ? Number(autoPesoFin) : null;
    const pesoFinalOrigen = manualPesoFin !== null ? 'Manual' : autoPesoFin !== null ? 'Auto (D' + (lastDaily?.dia ?? dias) + ')' : '—';

    const gananciaG = pesoInicialG !== null && pesoFinalG !== null ? pesoFinalG - pesoInicialG : null;
    const biomasaKg = pesoFinalG !== null && avesVivas > 0 ? (pesoFinalG * avesVivas) / 1000 : null;

    return {
      avesIniciales,
      bajasTotales,
      bajasOrigen,
      avesVivas,
      mortalidadPct,
      dias,
      semana,
      pesoInicialG,
      pesoInicialOrigen,
      pesoFinalG,
      pesoFinalOrigen,
      gananciaG,
      biomasaKg,
    };
  }, [selectedLot, dailyRecords, lotMeta, fechaHasta, calcularDiasEdad, semanaDesdeDias]);

  // 5. Gastos totales por rubro
  const expenses = useMemo(() => {
    const agua = parseNonNegNumber(lotMeta.gastoAgua);
    const luz = parseNonNegNumber(lotMeta.gastoLuz);
    const comida = parseNonNegNumber(lotMeta.gastoComida);
    const otros = parseNonNegNumber(lotMeta.gastoOtros);
    const total = agua + luz + comida + otros;
    const costPerAlive = lotMetrics.avesVivas > 0 ? total / lotMetrics.avesVivas : 0;
    const costPerKg = lotMetrics.biomasaKg && lotMetrics.biomasaKg > 0 ? total / lotMetrics.biomasaKg : null;

    const rows = [
      { key: 'agua', label: 'Agua', detail: 'Consumo hídrico y bombeo', amount: agua },
      { key: 'luz', label: 'Luz / Energía eléctrica', detail: 'Calefacción, ventilación e iluminación', amount: luz },
      { key: 'comida', label: 'Comida / Alimento', detail: 'Balanceado y suplementos', amount: comida },
      { key: 'otros', label: 'Otros / Sanidad', detail: 'Vacunas, cama y mantenimiento', amount: otros },
    ].map((item) => ({
      ...item,
      pct: total > 0 ? (item.amount / total) * 100 : 0,
    }));

    return { rows, agua, luz, comida, otros, total, costPerAlive, costPerKg };
  }, [lotMeta, lotMetrics.avesVivas, lotMetrics.biomasaKg]);

  const folio = useMemo(() => buildFolio(selectedLot?.codigo), [selectedLot?.codigo]);
  const emissionDate = useMemo(() => new Date().toLocaleString('es-EC'), []);
  const targetRanges = rangosSemanales[lotMetrics.semana] || null;

  const sourceLabel =
    sourceMode === 'real' ? 'REAL (ESP32 / MQTT)' : sourceMode === 'sim' ? 'SIMULADOR (pruebas)' : 'REAL + SIMULADOR';

  const handleToggleSection = (key) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Exportar CSV completo
  const handleDownloadCsv = () => {
    if (!selectedLot) return;
    const lines = [
      ['REPORTE DE LOTE POLLOTECH'],
      ['Folio', folio],
      ['Emitido', emissionDate],
      ['Fuente', sourceLabel],
      ['Lote', selectedLot.codigo],
      ['Raza', selectedLot.raza || '—'],
      ['Galpon', selectedLot.galpon || 'Galpon 1'],
      ['Cliente', lotMeta.clienteNombre || 'No especificado'],
      ['Documento Cliente', lotMeta.clienteDocumento || '—'],
      ['Responsable', lotMeta.responsable || '—'],
      ['Periodo', `${fechaDesde} a ${fechaHasta}`],
      [],
      ['RESUMEN DE POBLACION Y PESOS'],
      ['Aves iniciales', lotMetrics.avesIniciales],
      ['Bajas / Mortalidad', `${lotMetrics.bajasTotales} (${lotMetrics.mortalidadPct.toFixed(2)}%)`],
      ['Aves vivas', lotMetrics.avesVivas],
      ['Dias', lotMetrics.dias],
      ['Peso inicial (g)', lotMetrics.pesoInicialG ?? 'Sin dato'],
      ['Peso final (g)', lotMetrics.pesoFinalG ?? 'Sin dato'],
      ['Ganancia peso (g)', lotMetrics.gananciaG ?? 'Sin dato'],
      ['Biomasa est. (kg)', lotMetrics.biomasaKg !== null ? lotMetrics.biomasaKg.toFixed(2) : 'Sin dato'],
      [],
      ['GASTOS TOTALES POR RUBRO (USD)'],
      ['Rubro', 'Detalle', 'Monto (USD)', 'Participacion (%)'],
      ...expenses.rows.map((r) => [r.label, r.detail, r.amount.toFixed(2), r.pct.toFixed(1)]),
      ['TOTAL GASTOS', '', expenses.total.toFixed(2), '100.0'],
      ['Costo por ave viva', '', expenses.costPerAlive.toFixed(2), ''],
      [],
    ];

    if (sections.diarios) {
      lines.push(['REGISTROS DIARIOS DEL LOTE']);
      lines.push(['Dia', 'Fecha', 'Bajas', 'Peso (g)', 'Consumo alimento', 'Notas']);
      if (dailyRecords.length === 0) lines.push(['Sin registros diarios en el periodo']);
      else {
        dailyRecords.forEach((r) => {
          lines.push([
            r.dia ?? '',
            r.fecha ?? '',
            r.bajas ?? r.mortalidad ?? 0,
            r.pesoG ?? r.peso ?? '',
            r.consumoKg ?? r.alimentoKg ?? '',
            r.notas ?? r.observaciones ?? '',
          ]);
        });
      }
      lines.push([]);
    }

    if (sections.alarmas) {
      lines.push(['ALARMAS DEL LOTE']);
      lines.push(['Fecha/Hora', 'Severidad', 'Estado', 'Origen', 'Titulo', 'Valor']);
      if (filteredAlarms.length === 0) lines.push(['Sin alarmas en el periodo']);
      else {
        filteredAlarms.forEach((a) => {
          lines.push([
            formatDateTime(a.activatedAt || a.startedAt),
            getSeverityLabel(a.severity),
            getAlarmStateLabel(a.state),
            a.origen || '—',
            a.title || '',
            a.currentValue || '',
          ]);
        });
      }
      lines.push([]);
    }

    if (sections.sensores) {
      lines.push(['LECTURAS DE SENSORES']);
      lines.push(['Fecha/Hora', 'Origen', 'Temp (°C)', 'Humedad (%)', 'CO2 (ppm)', 'NH3 (ppm)', 'Lux', `Alimento (${foodUnitCfg.label})`, 'Agua (%)']);
      if (filteredSensorLogs.length === 0) lines.push(['Sin lecturas de sensores en el periodo']);
      else {
        filteredSensorLogs.forEach((r) => {
          lines.push([
            formatDateTime(r.ts),
            r.origen || '—',
            Number.isFinite(r.temperatura) ? r.temperatura.toFixed(1) : '',
            Number.isFinite(r.humedad) ? r.humedad.toFixed(1) : '',
            Number.isFinite(r.calidad_aire) ? Math.round(r.calidad_aire) : '',
            Number.isFinite(r.amoniaco) ? r.amoniaco.toFixed(1) : '',
            Number.isFinite(r.luminosidad) ? Math.round(r.luminosidad) : '',
            Number.isFinite(r.alimento) ? foodUnitCfg.format(r.alimento * foodUnitCfg.factor) : '',
            Number.isFinite(r.aguaPct) ? r.aguaPct : '',
          ]);
        });
      }
    }

    const csv = '\uFEFF' + lines.map((row) => row.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Reporte_${selectedLot.codigo}_${fechaHasta}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Archivo CSV descargado.');
    setTimeout(() => setStatusMsg(''), 2500);
  };

  // Exportar PDF profesional estilo estado de cuenta bancario
  const handleDownloadPdf = () => {
    if (!selectedLot) return;
    setErrorMsg('');

    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 14;
      const contentW = pageW - margin * 2;

      const navy = [11, 22, 39];
      const slate = [51, 65, 85];
      const muted = [100, 116, 139];
      const amber = [245, 158, 11];
      const border = [226, 232, 240];
      const softBg = [248, 250, 252];

      const ensureSpace = (currY, needed) => {
        if (currY + needed > pageH - 22) {
          doc.addPage();
          return 18;
        }
        return currY;
      };

      const drawSectionTitle = (currY, num, title) => {
        const y = ensureSpace(currY, 16);
        doc.setFillColor(...amber);
        doc.rect(margin, y, 2.2, 5.2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...navy);
        doc.text(pdfSafe(`${num}. ${title.toUpperCase()}`), margin + 4.5, y + 4);
        doc.setDrawColor(...border);
        doc.setLineWidth(0.3);
        doc.line(margin, y + 6.5, pageW - margin, y + 6.5);
        return y + 9.5;
      };

      // Encabezado estilo estado de cuenta bancario
      doc.setFillColor(...navy);
      doc.rect(0, 0, pageW, 29, 'F');
      doc.setFillColor(...amber);
      doc.rect(0, 29, pageW, 1.4, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(19);
      doc.setTextColor(255, 255, 255);
      doc.text('POLLO', margin, 13.5);
      const polloW = doc.getTextWidth('POLLO');
      doc.setTextColor(255, 210, 63);
      doc.text('TECH', margin + polloW + 0.5, 13.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(203, 213, 225);
      doc.text('Sistema IoT Avicola | Estado de Cuenta y Reporte Oficial de Lote', margin, 19.5);
      doc.text(pdfSafe(`Fuente de datos: ${sourceLabel}`), margin, 24);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(255, 255, 255);
      doc.text('REPORTE DE LOTE', pageW - margin, 12.5, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(203, 213, 225);
      doc.text(pdfSafe(`Folio: ${folio}`), pageW - margin, 18.2, { align: 'right' });
      doc.text(pdfSafe(`Emision: ${emissionDate}`), pageW - margin, 23, { align: 'right' });

      // Bloque de datos del Lote y Cliente (2 columnas)
      let y = 35;
      const boxH = 31;
      const colW = (contentW - 4) / 2;

      doc.setFillColor(...softBg);
      doc.setDrawColor(...border);
      doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, colW, boxH, 2, 2, 'FD');
      doc.roundedRect(margin + colW + 4, y, colW, boxH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...muted);
      doc.text('DATOS DEL LOTE', margin + 4, y + 5.5);
      doc.text('DATOS DEL CLIENTE Y EMISION', margin + colW + 8, y + 5.5);

      doc.setFontSize(8.5);
      const leftMeta = [
        ['Lote:', selectedLot.codigo],
        ['Raza / Linea:', selectedLot.raza || '-'],
        ['Galpon:', selectedLot.galpon || 'Galpon 1'],
        ['Ingreso:', selectedLot.fechaIngreso || '-'],
        ['Periodo:', `${fechaDesde} al ${fechaHasta}`],
      ];
      leftMeta.forEach(([k, v], i) => {
        const ly = y + 11 + i * 4.2;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...muted);
        doc.text(pdfSafe(k), margin + 4, ly);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...navy);
        doc.text(pdfSafe(v), margin + 28, ly);
      });

      const rightMeta = [
        ['Cliente:', lotMeta.clienteNombre || 'No especificado'],
        ['RUC / CI:', lotMeta.clienteDocumento || '-'],
        ['Responsable:', lotMeta.responsable || '-'],
        ['Edad / Semana:', `Dia ${lotMetrics.dias} (Semana ${lotMetrics.semana})`],
        ['Estado lote:', (selectedLot.estado || 'activo').toUpperCase()],
      ];
      rightMeta.forEach(([k, v], i) => {
        const ry = y + 11 + i * 4.2;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...muted);
        doc.text(pdfSafe(k), margin + colW + 8, ry);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...navy);
        doc.text(pdfSafe(String(v).slice(0, 32)), margin + colW + 33, ry);
      });

      // Tira de 4 KPIs ejecutivos
      y += boxH + 5;
      const kpiGap = 3;
      const kpiW = (contentW - kpiGap * 3) / 4;
      const kpis = [
        { label: 'AVES VIVAS', value: `${lotMetrics.avesVivas}`, sub: `de ${lotMetrics.avesIniciales} iniciales`, accent: [16, 185, 129] },
        { label: 'MORTALIDAD', value: `${lotMetrics.mortalidadPct.toFixed(1)}%`, sub: `${lotMetrics.bajasTotales} bajas (${lotMetrics.bajasOrigen})`, accent: [239, 68, 68] },
        { label: 'EDAD / PESO FIN.', value: `D${lotMetrics.dias}`, sub: lotMetrics.pesoFinalG !== null ? `${lotMetrics.pesoFinalG} g final` : 'Peso fin. s/dato', accent: [14, 165, 233] },
        { label: 'GASTO TOTAL', value: formatMoney(expenses.total), sub: `${formatMoney(expenses.costPerAlive)} / ave viva`, accent: [245, 158, 11] },
      ];

      kpis.forEach((k, idx) => {
        const kx = margin + idx * (kpiW + kpiGap);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...border);
        doc.roundedRect(kx, y, kpiW, 18, 1.8, 1.8, 'FD');
        doc.setFillColor(...k.accent);
        doc.rect(kx, y, kpiW, 1.2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(...muted);
        doc.text(pdfSafe(k.label), kx + 3.5, y + 5.5);
        doc.setFontSize(12);
        doc.setTextColor(...navy);
        doc.text(pdfSafe(k.value), kx + 3.5, y + 11.8);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(...muted);
        doc.text(pdfSafe(k.sub), kx + 3.5, y + 15.8);
      });

      y += 24;

      // SECCION 1: Población, mortalidad y pesos
      y = drawSectionTitle(y, '1', 'Resumen de Poblacion, Mortalidad y Pesos');
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.3, textColor: slate, lineColor: border, lineWidth: 0.2 },
        headStyles: { fillColor: navy, textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
        head: [['Indicador', 'Valor', 'Referencia / Origen', 'Indicador', 'Valor']],
        body: [
          ['Aves iniciales', String(lotMetrics.avesIniciales), 'Ficha del lote', 'Peso inicial', lotMetrics.pesoInicialG !== null ? `${lotMetrics.pesoInicialG} g (${lotMetrics.pesoInicialOrigen})` : 'Sin dato'],
          ['Bajas / mortalidad', `${lotMetrics.bajasTotales} aves (${lotMetrics.mortalidadPct.toFixed(2)}%)`, lotMetrics.bajasOrigen, 'Peso final', lotMetrics.pesoFinalG !== null ? `${lotMetrics.pesoFinalG} g (${lotMetrics.pesoFinalOrigen})` : 'Sin dato'],
          ['Aves vivas', String(lotMetrics.avesVivas), 'Iniciales - bajas', 'Ganancia de peso', lotMetrics.gananciaG !== null ? `${lotMetrics.gananciaG >= 0 ? '+' : ''}${lotMetrics.gananciaG} g` : 'Sin dato'],
          ['Edad del lote', `${lotMetrics.dias} dias`, `Semana ${lotMetrics.semana}`, 'Biomasa viva est.', lotMetrics.biomasaKg !== null ? `${lotMetrics.biomasaKg.toFixed(2)} kg` : 'Sin dato'],
        ],
      });
      y = doc.lastAutoTable.finalY + 7;

      // SECCION 2: Gastos totales por rubro
      if (sections.gastos) {
        y = drawSectionTitle(y, '2', 'Estado de Gastos Totales por Rubro (USD)');
        autoTable(doc, {
          startY: y,
          margin: { left: margin, right: margin },
          theme: 'striped',
          styles: { fontSize: 8.2, cellPadding: 2.5, textColor: slate, lineColor: border, lineWidth: 0.2 },
          headStyles: { fillColor: navy, textColor: 255, fontStyle: 'bold', fontSize: 7.6 },
          columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 48 },
            2: { halign: 'right', cellWidth: 26 },
            3: { halign: 'right', cellWidth: 32, fontStyle: 'bold' },
          },
          head: [['Rubro', 'Descripcion', 'Participacion', 'Monto (USD)']],
          body: expenses.rows.map((r) => [
            pdfSafe(r.label),
            pdfSafe(r.detail),
            `${r.pct.toFixed(1)}%`,
            formatMoney(r.amount),
          ]),
          foot: [[
            'TOTAL DE GASTOS',
            pdfSafe(`Costo/ave viva: ${formatMoney(expenses.costPerAlive)}${expenses.costPerKg !== null ? ` | Costo/kg: ${formatMoney(expenses.costPerKg)}` : ''}`),
            '100.0%',
            formatMoney(expenses.total),
          ]],
          footStyles: { fillColor: [241, 245, 249], textColor: navy, fontStyle: 'bold', fontSize: 8.5, lineColor: navy, lineWidth: 0.25 },
        });
        y = doc.lastAutoTable.finalY + 7;
      }

      // SECCION 3: Registros diarios
      if (sections.diarios) {
        y = drawSectionTitle(y, '3', 'Registros Diarios del Lote');
        autoTable(doc, {
          startY: y,
          margin: { left: margin, right: margin },
          theme: 'grid',
          styles: { fontSize: 7.6, cellPadding: 2, textColor: slate, lineColor: border, lineWidth: 0.2 },
          headStyles: { fillColor: navy, textColor: 255, fontStyle: 'bold', fontSize: 7.3 },
          head: [['Dia', 'Fecha', 'Bajas', 'Peso (g)', 'Consumo / Notas']],
          body:
            dailyRecords.length > 0
              ? dailyRecords.map((r) => [
                  `D${r.dia ?? '-'}`,
                  pdfSafe(r.fecha || '-'),
                  String(r.bajas ?? r.mortalidad ?? 0),
                  r.pesoG ?? r.peso ? String(r.pesoG ?? r.peso) : '-',
                  pdfSafe(
                    [
                      r.consumoKg ?? r.alimentoKg ? `Consumo: ${r.consumoKg ?? r.alimentoKg} kg` : '',
                      r.notas || r.observaciones || '',
                    ]
                      .filter(Boolean)
                      .join(' | ') || '-'
                  ),
                ])
              : [['-', '-', '-', '-', 'Sin registros diarios guardados para este lote en el periodo seleccionado.']],
        });
        y = doc.lastAutoTable.finalY + 7;
      }

      // SECCION 4: Alarmas
      if (sections.alarmas) {
        y = drawSectionTitle(y, '4', 'Historial de Alarmas del Lote');
        autoTable(doc, {
          startY: y,
          margin: { left: margin, right: margin },
          theme: 'grid',
          styles: { fontSize: 7.3, cellPadding: 2, textColor: slate, lineColor: border, lineWidth: 0.2 },
          headStyles: { fillColor: navy, textColor: 255, fontStyle: 'bold', fontSize: 7.2 },
          head: [['Fecha / Hora', 'Severidad', 'Estado', 'Origen', 'Descripcion / Valor']],
          body:
            filteredAlarms.length > 0
              ? filteredAlarms.slice(0, 60).map((a) => [
                  pdfSafe(formatDateTime(a.activatedAt || a.startedAt)),
                  pdfSafe(getSeverityLabel(a.severity)),
                  pdfSafe(getAlarmStateLabel(a.state)),
                  pdfSafe(a.origen || '-'),
                  pdfSafe(`${a.title || '-'}${a.currentValue ? ` (${a.currentValue})` : ''}`),
                ])
              : [['-', '-', '-', '-', 'Sin alarmas registradas para este lote en el periodo seleccionado.']],
        });
        y = doc.lastAutoTable.finalY + 7;
      }

      // SECCION 5: Sensores (Resumen estadístico + detalle)
      if (sections.sensores) {
        y = drawSectionTitle(y, '5', 'Resumen Estadistico de Lecturas de Sensores');
        const summaryDefs = [
          ['Temperatura', '°C', sensorStats.temperatura, 1, targetRanges?.temperatura],
          ['Humedad relativa', '%', sensorStats.humedad, 1, targetRanges?.humedad],
          ['Calidad de aire CO2', 'ppm', sensorStats.calidad_aire, 0, targetRanges?.calidad_aire],
          ['Amoniaco NH3', 'ppm', sensorStats.amoniaco, 1, targetRanges?.amoniaco],
          ['Luminosidad', 'lux', sensorStats.luminosidad, 0, targetRanges?.luminosidad],
          [`Alimento`, foodUnitCfg.label, sensorStats.alimento, foodUnit === 'kg' ? 3 : foodUnit === 'lb' ? 2 : 0, null],
          ['Nivel de agua', '%', sensorStats.aguaPct, 0, null],
        ];
        autoTable(doc, {
          startY: y,
          margin: { left: margin, right: margin },
          theme: 'striped',
          styles: { fontSize: 7.6, cellPadding: 2, textColor: slate, lineColor: border, lineWidth: 0.2 },
          headStyles: { fillColor: navy, textColor: 255, fontStyle: 'bold', fontSize: 7.3 },
          head: [['Variable', 'Unidad', 'Promedio', 'Minimo', 'Maximo', 'Ultima', 'Rango meta']],
          body: summaryDefs.map(([label, unit, st, dec, range]) => [
            pdfSafe(label),
            pdfSafe(unit),
            st ? st.avg.toFixed(dec) : '-',
            st ? st.min.toFixed(dec) : '-',
            st ? st.max.toFixed(dec) : '-',
            st ? st.last.toFixed(dec) : '-',
            range ? `${range[0]} - ${range[1]}` : '-',
          ]),
        });
        y = doc.lastAutoTable.finalY + 6;

        if (sections.sensoresDetalle) {
          y = ensureSpace(y, 18);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(...muted);
          doc.text(
            pdfSafe(`DETALLE DE LECTURAS DE SENSORES (${sensorRowsForDetail.length} de ${filteredSensorLogs.length} registros)`),
            margin,
            y + 3
          );
          autoTable(doc, {
            startY: y + 5,
            margin: { left: margin, right: margin },
            theme: 'grid',
            styles: { fontSize: 6.7, cellPadding: 1.6, textColor: slate, lineColor: border, lineWidth: 0.15 },
            headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold', fontSize: 6.7 },
            head: [['Fecha / Hora', 'Temp (°C)', 'Hum (%)', 'CO2', 'NH3', 'Lux', `Alim (${foodUnitCfg.label})`, 'Agua %']],
            body:
              sensorRowsForDetail.length > 0
                ? sensorRowsForDetail.map((r) => [
                    pdfSafe(formatDateTime(r.ts)),
                    Number.isFinite(r.temperatura) ? r.temperatura.toFixed(1) : '-',
                    Number.isFinite(r.humedad) ? r.humedad.toFixed(1) : '-',
                    Number.isFinite(r.calidad_aire) ? String(Math.round(r.calidad_aire)) : '-',
                    Number.isFinite(r.amoniaco) ? r.amoniaco.toFixed(1) : '-',
                    Number.isFinite(r.luminosidad) ? String(Math.round(r.luminosidad)) : '-',
                    Number.isFinite(r.alimento) ? foodUnitCfg.format(r.alimento * foodUnitCfg.factor) : '-',
                    Number.isFinite(r.aguaPct) ? `${r.aguaPct}%` : '-',
                  ])
                : [['Sin lecturas de sensores en el periodo', '-', '-', '-', '-', '-', '-', '-']],
          });
          y = doc.lastAutoTable.finalY + 7;
        }
      }

      // Observaciones y bloque de firmas
      if (lotMeta.notasReporte.trim()) {
        y = ensureSpace(y, 18);
        doc.setFillColor(...softBg);
        doc.setDrawColor(...border);
        doc.roundedRect(margin, y, contentW, 14, 1.5, 1.5, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(...muted);
        doc.text('OBSERVACIONES FINALES', margin + 3.5, y + 4.8);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(...slate);
        const noteLines = doc.splitTextToSize(pdfSafe(lotMeta.notasReporte.trim()), contentW - 7).slice(0, 2);
        doc.text(noteLines, margin + 3.5, y + 9.2);
        y += 18;
      }

      y = ensureSpace(y, 24);
      const sigY = y + 12;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.3);
      doc.line(margin + 6, sigY, margin + 74, sigY);
      doc.line(pageW - margin - 74, sigY, pageW - margin - 6, sigY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.3);
      doc.setTextColor(...muted);
      doc.text(pdfSafe(lotMeta.responsable || 'Responsable / Emitido por'), margin + 40, sigY + 4, { align: 'center' });
      doc.text(pdfSafe(lotMeta.clienteNombre || 'Firma del Cliente'), pageW - margin - 40, sigY + 4, { align: 'center' });

      // Pie de página con numeración en todas las hojas
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i += 1) {
        doc.setPage(i);
        doc.setDrawColor(...border);
        doc.setLineWidth(0.25);
        doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(...muted);
        doc.text(pdfSafe(`PolloTech IoT | Estado de cuenta del lote ${selectedLot.codigo} | Folio ${folio}`), margin, pageH - 7.5);
        doc.text(`Pagina ${i} de ${totalPages}`, pageW - margin, pageH - 7.5, { align: 'right' });
      }

      doc.save(`Reporte_${selectedLot.codigo}_${fechaHasta}.pdf`);
      setStatusMsg('PDF generado y descargado.');
      setTimeout(() => setStatusMsg(''), 3000);
    } catch (err) {
      console.error('Error al generar PDF:', err);
      setErrorMsg('No se pudo generar el PDF. Verifica que jspdf y jspdf-autotable estén instalados.');
    }
  };

  const cardSurface =
    'rounded-3xl border border-slate-700/45 bg-gradient-to-b from-[#0f1e34]/95 to-[#0a1526]/95 shadow-[0_12px_34px_-14px_rgba(2,6,23,0.7)]';

  if (!selectedLot) {
    return (
      <div className="py-10">
        <div className={`${cardSurface} p-8 text-center`}>
          <FileDown size={28} className="mx-auto text-[#4ed7ff]" />
          <h1 className="mt-3 font-display text-2xl font-bold text-white">No hay lotes para reportar</h1>
          <p className="mt-2 text-sm text-slate-400">Registra al menos un lote en Gestión de lotes para emitir reportes PDF.</p>
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="mt-5 rounded-xl border border-slate-700 bg-[#0c1829] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              Volver al Tablero
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 py-7">
      <style>{PRINT_CSS}</style>

      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[.18em] text-[#ffcf5a]">
            <FileDown size={13} />
            Reportes y exportación · {selectedLot.codigo}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Reportes y Exportación
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Genera un estado de cuenta PDF del lote con población, mortalidad, pesos, gastos separados (agua, luz, comida), registros diarios, alarmas y lecturas de sensores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {statusMsg && (
            <span className="rounded-xl border border-[#54e5b1]/35 bg-[#54e5b1]/10 px-3 py-2 text-xs font-semibold text-[#54e5b1]">
              {statusMsg}
            </span>
          )}
          {errorMsg && (
            <span className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300">
              {errorMsg}
            </span>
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

      {/* BARRA SUPERIOR DE FILTROS (según maqueta) */}
      <section className={`${cardSurface} p-5`}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="space-y-1 text-xs text-slate-400">
            <span className="font-mono text-[10px] uppercase tracking-wider">Lote a exportar</span>
            <select
              value={selectedLot.id}
              onChange={(e) => {
                setSelectedLotId(e.target.value);
                onSelectLot?.(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff]"
            >
              {lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.codigo} · {l.raza}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs text-slate-400">
            <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider">
              <Calendar size={11} />
              Desde
            </span>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff]"
            />
          </label>

          <label className="space-y-1 text-xs text-slate-400">
            <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider">
              <Calendar size={11} />
              Hasta
            </span>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff]"
            />
          </label>

          <label className="space-y-1 text-xs text-slate-400">
            <span className="font-mono text-[10px] uppercase tracking-wider">Fuente de sensores / alarmas</span>
            <select
              value={sourceMode}
              onChange={(e) => setSourceMode(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
            >
              <option value="real">Solo REAL (ESP32 · {realLog.length} lect.)</option>
              <option value="sim">Solo SIMULADOR ({simLog.length} lect.)</option>
              <option value="all">Combinado REAL + SIM</option>
            </select>
          </label>

          <label className="space-y-1 text-xs text-slate-400">
            <span className="font-mono text-[10px] uppercase tracking-wider">Filas de sensores en PDF</span>
            <select
              value={sensorDetailLimit}
              onChange={(e) => setSensorDetailLimit(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
            >
              <option value="20">Últimas 20 lecturas</option>
              <option value="30">Últimas 30 lecturas</option>
              <option value="60">Últimas 60 lecturas</option>
              <option value="all">Todas ({filteredSensorLogs.length})</option>
            </select>
          </label>
        </div>

        {/* Toggles de secciones y alcance */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'gastos', label: 'Gastos' },
              { id: 'diarios', label: 'Registros diarios' },
              { id: 'alarmas', label: 'Alarmas' },
              { id: 'sensores', label: 'Resumen sensores' },
              { id: 'sensoresDetalle', label: 'Tabla sensores' },
            ].map((s) => {
              const active = sections[s.id];
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleToggleSection(s.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[#54e5b1]/45 bg-[#54e5b1]/10 text-[#54e5b1]'
                      : 'border-slate-800 bg-[#081220] text-slate-400 hover:text-white'
                  }`}
                >
                  {active ? <CheckSquare size={12} /> : <Square size={12} />}
                  {s.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMatchLotOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
              matchLotOnly
                ? 'border-[#4ed7ff]/40 bg-[#4ed7ff]/10 text-[#4ed7ff]'
                : 'border-[#ffcf5a]/40 bg-[#ffcf5a]/10 text-[#ffcf5a]'
            }`}
          >
            {matchLotOnly ? `Filtrando solo ${selectedLot.codigo}` : 'Incluyendo lecturas de toda la sesión'}
          </button>
        </div>
      </section>

      {/* LAYOUT PRINCIPAL: Datos del Cliente/Gastos (izq) + Vista previa hoja bancaria (der) */}
      <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)] xl:items-start">
        {/* Panel lateral editable: cliente, pesos y gastos separados */}
        <aside className={`${cardSurface} space-y-5 p-5`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User size={16} className="text-[#4ed7ff]" />
              <h2 className="font-display text-base font-bold text-white">Datos del reporte</h2>
            </div>
            <button
              type="button"
              onClick={resetCurrentMeta}
              title="Limpiar campos manuales de este lote"
              className="flex items-center gap-1 rounded-lg border border-slate-700/80 px-2 py-1 text-[10px] text-slate-400 transition hover:text-white"
            >
              <RotateCcw size={11} />
              Limpiar
            </button>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1 text-xs text-slate-300">
              <span>Nombre del cliente</span>
              <input
                type="text"
                value={lotMeta.clienteNombre}
                onChange={(e) => updateMeta('clienteNombre', e.target.value)}
                placeholder="Ej. Avícola Santa Clara / Juan Pérez"
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs text-slate-300">
                <span>RUC / Cédula</span>
                <input
                  type="text"
                  value={lotMeta.clienteDocumento}
                  onChange={(e) => updateMeta('clienteDocumento', e.target.value)}
                  placeholder="Opcional"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff]"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-300">
                <span>Responsable</span>
                <input
                  type="text"
                  value={lotMeta.responsable}
                  onChange={(e) => updateMeta('responsable', e.target.value)}
                  placeholder="Ej. Marko Rojas"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#54e5b1]">
                Pesos y mortalidad
              </p>
              <span className="text-[10px] text-slate-500">Opcional (sobrescribe auto)</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs text-slate-300">
                <span>Peso inicial (g)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={lotMeta.pesoInicialG}
                  onChange={(e) => updateMeta('pesoInicialG', e.target.value)}
                  placeholder={lotMetrics.pesoInicialG !== null ? String(lotMetrics.pesoInicialG) : 'Ej. 42'}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-300">
                <span>Peso final (g)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={lotMeta.pesoFinalG}
                  onChange={(e) => updateMeta('pesoFinalG', e.target.value)}
                  placeholder={lotMetrics.pesoFinalG !== null ? String(lotMetrics.pesoFinalG) : 'Ej. 2450'}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>
            </div>
            {dailyRecords.length === 0 && (
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Bajas manuales (sin registros diarios)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={lotMeta.bajasManual}
                  onChange={(e) => updateMeta('bajasManual', e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#54e5b1]"
                />
              </label>
            )}
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Wallet size={14} className="text-[#ffcf5a]" />
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ffcf5a]">
                  Gastos por rubro (USD)
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-white">{formatMoney(expenses.total)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs text-slate-300">
                <span>Agua ($)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={lotMeta.gastoAgua}
                  onChange={(e) => updateMeta('gastoAgua', e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#ffcf5a]"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-300">
                <span>Luz ($)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={lotMeta.gastoLuz}
                  onChange={(e) => updateMeta('gastoLuz', e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#ffcf5a]"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-300">
                <span>Comida ($)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={lotMeta.gastoComida}
                  onChange={(e) => updateMeta('gastoComida', e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#ffcf5a]"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-300">
                <span>Otros / Sanidad ($)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={lotMeta.gastoOtros}
                  onChange={(e) => updateMeta('gastoOtros', e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#ffcf5a]"
                />
              </label>
            </div>
          </div>

          <label className="block space-y-1 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
            <span>Observaciones finales del PDF</span>
            <textarea
              rows={2}
              value={lotMeta.notasReporte}
              onChange={(e) => updateMeta('notasReporte', e.target.value)}
              placeholder="Condiciones de entrega, observaciones veterinarias o acuerdos con el cliente..."
              className="w-full resize-none rounded-xl border border-slate-700/80 bg-[#081220] p-2.5 text-xs text-white outline-none focus:border-[#4ed7ff]"
            />
          </label>

          <p className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#081220]/70 p-2.5 text-[10px] leading-relaxed text-slate-400">
            <Info size={12} className="mt-0.5 shrink-0 text-[#4ed7ff]" />
            <span>
              Los datos se guardan localmente por lote en este navegador. Si ves 0 lecturas en sensores, cambia a <strong>SIMULADOR</strong> o conecta el ESP32.
            </span>
          </p>
        </aside>

        {/* Contenedor de vista previa tipo maqueta */}
        <section className={`${cardSurface} overflow-hidden p-4 sm:p-6`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Vista previa del documento</h2>
              <p className="text-[11px] text-slate-400">
                Formato estado de cuenta A4 · {filteredSensorLogs.length} lecturas · {filteredAlarms.length} alarmas · {dailyRecords.length} diarios
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-[#081220] px-3 py-1 font-mono text-[10px] text-slate-300">
              <span className={`h-1.5 w-1.5 rounded-full ${sourceMode === 'sim' ? 'bg-[#4ed7ff]' : 'bg-[#54e5b1]'}`} />
              {sourceLabel}
            </span>
          </div>

          {/* HOJA BLANCA ESTILO ESTADO DE CUENTA BANCARIO */}
          <div className="overflow-x-auto rounded-2xl bg-slate-900/60 p-3 sm:p-6">
            <div
              id="pt-report-paper"
              className="mx-auto w-full max-w-[820px] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-800 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]"
            >
              {/* Banda superior bancaria */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-4 border-amber-500 bg-[#0b1627] px-6 py-5 text-white">
                <div>
                  <p className="font-display text-2xl font-extrabold tracking-wider leading-none">
                    POLLO<span className="text-amber-400">TECH</span>
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-300">
                    Sistema IoT Avícola · Estado de Cuenta y Reporte de Lote
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-bold uppercase tracking-[.16em] text-amber-400">
                    Reporte Oficial de Lote
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-200">Folio: {folio}</p>
                  <p className="font-mono text-[10px] text-slate-400">Emisión: {emissionDate}</p>
                </div>
              </div>

              <div className="space-y-6 p-6">
                {/* Bloque de metadata: Lote y Cliente */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Datos del Lote
                    </p>
                    <div className="space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Nombre / código:</span>
                        <span className="font-bold text-slate-900">{selectedLot.codigo}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Raza / línea:</span>
                        <span className="font-semibold text-slate-900">{selectedLot.raza || '—'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Galpón:</span>
                        <span className="font-semibold text-slate-900">{selectedLot.galpon || 'Galpón 1'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Período:</span>
                        <span className="font-mono text-[11px] font-semibold text-slate-800">{fechaDesde} → {fechaHasta}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Cliente y Responsable
                    </p>
                    <div className="space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Cliente:</span>
                        <span className="font-bold text-slate-900">{lotMeta.clienteNombre || 'No especificado'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">RUC / Cédula:</span>
                        <span className="font-mono text-slate-800">{lotMeta.clienteDocumento || '—'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Responsable:</span>
                        <span className="font-semibold text-slate-900">{lotMeta.responsable || '—'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Edad / semana:</span>
                        <span className="font-semibold text-slate-900">Día {lotMetrics.dias} (Sem. {lotMetrics.semana})</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* KPIs resumidos */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-200 border-t-2 border-t-emerald-500 bg-white p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Aves vivas</p>
                    <p className="mt-1 font-display text-2xl font-bold text-slate-900">{lotMetrics.avesVivas}</p>
                    <p className="text-[10px] text-slate-500">de {lotMetrics.avesIniciales} iniciales</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 border-t-2 border-t-rose-500 bg-white p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mortalidad</p>
                    <p className="mt-1 font-display text-2xl font-bold text-rose-600">{lotMetrics.mortalidadPct.toFixed(1)}%</p>
                    <p className="text-[10px] text-slate-500">{lotMetrics.bajasTotales} bajas ({lotMetrics.bajasOrigen})</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 border-t-2 border-t-sky-500 bg-white p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Peso ini / fin</p>
                    <p className="mt-1 font-display text-lg font-bold leading-8 text-slate-900">
                      {lotMetrics.pesoInicialG ?? '—'} / {lotMetrics.pesoFinalG ?? '—'} g
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {lotMetrics.gananciaG !== null ? `+${lotMetrics.gananciaG} g ganancia` : 'Sin datos de peso'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 border-t-2 border-t-amber-500 bg-white p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Gasto total</p>
                    <p className="mt-1 font-display text-xl font-bold leading-8 text-slate-900">{formatMoney(expenses.total)}</p>
                    <p className="text-[10px] text-slate-500">{formatMoney(expenses.costPerAlive)} / ave viva</p>
                  </div>
                </div>

                {/* Tabla de gastos por rubro */}
                {sections.gastos && (
                  <div>
                    <h3 className="mb-2 border-l-4 border-amber-500 pl-2.5 text-xs font-bold uppercase tracking-wider text-[#0b1627]">
                      Estado de Gastos Totales por Rubro (USD)
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#0b1627] text-[10px] uppercase tracking-wider text-white">
                          <tr>
                            <th className="px-3 py-2">Rubro</th>
                            <th className="px-3 py-2">Descripción</th>
                            <th className="px-3 py-2 text-right">% del total</th>
                            <th className="px-3 py-2 text-right">Monto (USD)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {expenses.rows.map((r) => (
                            <tr key={r.key} className="even:bg-slate-50/70">
                              <td className="px-3 py-2 font-semibold text-slate-900">{r.label}</td>
                              <td className="px-3 py-2 text-slate-500">{r.detail}</td>
                              <td className="px-3 py-2 text-right font-mono text-slate-600">{r.pct.toFixed(1)}%</td>
                              <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900">{formatMoney(r.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t-2 border-[#0b1627] bg-slate-100 font-bold text-[#0b1627]">
                          <tr>
                            <td className="px-3 py-2.5">TOTAL GASTOS</td>
                            <td className="px-3 py-2.5 text-[11px] font-normal text-slate-600">
                              Costo/ave: {formatMoney(expenses.costPerAlive)}
                              {expenses.costPerKg !== null && ` · Costo/kg est.: ${formatMoney(expenses.costPerKg)}`}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono">100.0%</td>
                            <td className="px-3 py-2.5 text-right font-mono text-sm">{formatMoney(expenses.total)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {/* Tabla registros diarios */}
                {sections.diarios && (
                  <div>
                    <h3 className="mb-2 border-l-4 border-emerald-500 pl-2.5 text-xs font-bold uppercase tracking-wider text-[#0b1627]">
                      Registros Diarios del Lote ({dailyRecords.length})
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-800 text-[10px] uppercase tracking-wider text-white">
                          <tr>
                            <th className="px-3 py-2">Día</th>
                            <th className="px-3 py-2">Fecha</th>
                            <th className="px-3 py-2 text-right">Bajas</th>
                            <th className="px-3 py-2 text-right">Peso (g)</th>
                            <th className="px-3 py-2">Notas</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {dailyRecords.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-3 py-3 text-center text-slate-400">
                                Sin registros diarios guardados en este período.
                              </td>
                            </tr>
                          ) : (
                            dailyRecords.slice(0, 8).map((r, idx) => (
                              <tr key={`${r.dia}-${idx}`} className="even:bg-slate-50">
                                <td className="px-3 py-1.5 font-mono font-semibold">D{r.dia ?? '—'}</td>
                                <td className="px-3 py-1.5 font-mono text-slate-600">{r.fecha || '—'}</td>
                                <td className="px-3 py-1.5 text-right font-mono">{r.bajas ?? r.mortalidad ?? 0}</td>
                                <td className="px-3 py-1.5 text-right font-mono">{r.pesoG ?? r.peso ?? '—'}</td>
                                <td className="max-w-[220px] truncate px-3 py-1.5 text-slate-600">
                                  {r.notas || r.observaciones || '—'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                      {dailyRecords.length > 8 && (
                        <p className="border-t border-slate-200 bg-slate-50 px-3 py-1 text-center text-[10px] text-slate-500">
                          Mostrando 8 de {dailyRecords.length} registros diarios en vista previa (el PDF y CSV incluyen todos).
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Tabla alarmas */}
                {sections.alarmas && (
                  <div>
                    <h3 className="mb-2 border-l-4 border-rose-500 pl-2.5 text-xs font-bold uppercase tracking-wider text-[#0b1627]">
                      Alarmas Registradas ({filteredAlarms.length})
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-800 text-[10px] uppercase tracking-wider text-white">
                          <tr>
                            <th className="px-3 py-2">Fecha / Hora</th>
                            <th className="px-3 py-2">Severidad</th>
                            <th className="px-3 py-2">Estado</th>
                            <th className="px-3 py-2">Detalle</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredAlarms.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-3 py-3 text-center text-slate-400">
                                Sin alarmas registradas para este lote en el período.
                              </td>
                            </tr>
                          ) : (
                            filteredAlarms.slice(0, 6).map((a) => (
                              <tr key={a.id} className="even:bg-slate-50">
                                <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px] text-slate-600">
                                  {formatDateTime(a.activatedAt || a.startedAt)}
                                </td>
                                <td className="px-3 py-1.5">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                      a.severity === 'critica'
                                        ? 'bg-rose-100 text-rose-700'
                                        : a.severity === 'alerta'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-sky-100 text-sky-700'
                                    }`}
                                  >
                                    {a.severity === 'critica' && <AlertTriangle size={10} />}
                                    {getSeverityLabel(a.severity)}
                                  </span>
                                </td>
                                <td className="px-3 py-1.5 text-slate-700">{getAlarmStateLabel(a.state)}</td>
                                <td className="px-3 py-1.5 text-slate-800">
                                  {a.title} {a.currentValue && <span className="font-mono text-[11px] text-slate-500">({a.currentValue})</span>}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                      {filteredAlarms.length > 6 && (
                        <p className="border-t border-slate-200 bg-slate-50 px-3 py-1 text-center text-[10px] text-slate-500">
                          Mostrando 6 de {filteredAlarms.length} alarmas en vista previa (el PDF incluye hasta 60).
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Resumen de sensores */}
                {sections.sensores && (
                  <div>
                    <h3 className="mb-2 border-l-4 border-sky-500 pl-2.5 text-xs font-bold uppercase tracking-wider text-[#0b1627]">
                      Lecturas de Sensores · Resumen ({filteredSensorLogs.length} muestras)
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-800 text-[10px] uppercase tracking-wider text-white">
                          <tr>
                            <th className="px-3 py-2">Variable</th>
                            <th className="px-3 py-2 text-right">Prom.</th>
                            <th className="px-3 py-2 text-right">Mín.</th>
                            <th className="px-3 py-2 text-right">Máx.</th>
                            <th className="px-3 py-2 text-right">Última</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {[
                            ['Temperatura (°C)', sensorStats.temperatura, 1],
                            ['Humedad (%)', sensorStats.humedad, 1],
                            ['Calidad aire CO₂ (ppm)', sensorStats.calidad_aire, 0],
                            ['Amoníaco NH₃ (ppm)', sensorStats.amoniaco, 1],
                            ['Luminosidad (lux)', sensorStats.luminosidad, 0],
                            [`Alimento (${foodUnitCfg.label})`, sensorStats.alimento, foodUnit === 'kg' ? 3 : foodUnit === 'lb' ? 2 : 0],
                            [`Nivel de agua (% de ${waterMaxCm} cm)`, sensorStats.aguaPct, 0],
                          ].map(([label, st, dec]) => (
                            <tr key={label} className="even:bg-slate-50">
                              <td className="px-3 py-1.5 font-medium text-slate-900">{label}</td>
                              <td className="px-3 py-1.5 text-right font-mono">{st ? st.avg.toFixed(dec) : '—'}</td>
                              <td className="px-3 py-1.5 text-right font-mono text-slate-600">{st ? st.min.toFixed(dec) : '—'}</td>
                              <td className="px-3 py-1.5 text-right font-mono text-slate-600">{st ? st.max.toFixed(dec) : '—'}</td>
                              <td className="px-3 py-1.5 text-right font-mono font-semibold text-slate-900">{st ? st.last.toFixed(dec) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {lotMeta.notasReporte.trim() && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Observaciones finales</p>
                    <p>{lotMeta.notasReporte}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-[10px] text-slate-500">
                  <span>PolloTech IoT · Documento generado localmente</span>
                  <span className="font-mono">Folio {folio} · Total {formatMoney(expenses.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* BARRA INFERIOR DE EXPORTACIÓN (según maqueta) */}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#081220] px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
            >
              <Printer size={14} />
              Imprimir
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-[#0c1829] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <FileSpreadsheet size={15} className="text-[#54e5b1]" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4ed7ff] px-5 py-2.5 text-xs font-bold text-[#05202d] shadow-[0_0_24px_rgba(78,215,255,0.28)] transition hover:bg-[#82e4ff]"
            >
              <Download size={15} />
              Descargar PDF
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}