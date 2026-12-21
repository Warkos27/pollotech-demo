import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Bell, Check, CheckCircle2, Clock, Download,
  FlaskConical, History, Info, Play, RotateCcw, Search,
  Sliders, Trash2, Volume2, VolumeX, X,
} from 'lucide-react';
import { SEVERITY_META, STATE_META } from '../data/alarmRules';
import {
  AlarmCardSpotIcon, AllClearHeroSvg, DebounceRing, SirenHeroIllustration,
} from './AlarmIllustrations';

const QUICK_NOTES = [
  'Revisé el galpón',
  'Ajusté relé / cableado',
  'Ventilación manual activada',
  'Recargando agua / tolva',
  'En seguimiento',
];

function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

function csvEscape(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function AlarmCard({ alarm, now, onAcknowledge, onResolve }) {
  const [ackOpen, setAckOpen] = useState(false);
  const [note, setNote] = useState('');

  const sev = SEVERITY_META[alarm.severity] || SEVERITY_META.alerta;
  const isPending = alarm.state === 'pending';
  const isAck = alarm.state === 'acknowledged';

  const elapsedMs = Math.max(0, now - (alarm.activatedAt || alarm.startedAt || now));
  const totalDelayMs = Math.max(1000, (alarm.delaySec || 0) * 1000);
  const pendingElapsed = Math.max(0, now - (alarm.startedAt || now));
  const progress = Math.min(1, pendingElapsed / totalDelayMs);
  const remainSec = Math.max(0, Math.ceil((totalDelayMs - pendingElapsed) / 1000));

  const submitAck = () => {
    const clean = note.trim() || 'Reconocida por el operador desde el panel.';
    onAcknowledge(alarm.id, clean);
    setAckOpen(false);
    setNote('');
  };

  return (
    <article
      className={`pt-card-pop relative flex flex-col justify-between overflow-hidden rounded-3xl border bg-[#0e192b]/95 p-5 pl-6 backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 ${
        isPending
          ? 'border-dashed border-violet-400/45 shadow-[0_10px_26px_-14px_rgba(167,139,250,0.28)]'
          : isAck
            ? 'border-emerald-400/30 shadow-[0_10px_26px_-14px_rgba(52,211,153,0.18)]'
            : sev.cardBorder
      }`}
    >
      {/* Franja izquierda de color (como en tu boceto) */}
      <span
        className={`absolute inset-y-3 left-0 w-1.5 rounded-r-full ${
          isPending ? 'bg-violet-400' : isAck ? 'bg-emerald-400' : sev.leftBar
        }`}
      />
      {/* Halo suave de fondo */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${
          isPending ? 'from-violet-500/10 via-transparent to-transparent' : sev.glow
        }`}
      />

      {/* Cabecera */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/[.08] bg-[#08111f]/90 shadow-inner">
            <AlarmCardSpotIcon iconType={alarm.iconType} severity={alarm.severity} size={46} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">
                {alarm.category}
              </span>
              {alarm.origen === 'SIMULADOR' && (
                <span className="rounded-md border border-[#4ed7ff]/30 bg-[#4ed7ff]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#4ed7ff]">
                  SIM
                </span>
              )}
            </div>
            <h3 className="mt-0.5 text-base font-semibold leading-snug text-white">
              {alarm.title}
            </h3>
          </div>
        </div>

        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
          isPending ? STATE_META.pending.cls : sev.badge
        }`}>
          {isPending ? 'Confirmando' : sev.label}
        </span>
      </div>

      {/* Lectura y umbral */}
      <div className="relative mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-white/[.06] bg-[#08111f]/70 p-3">
        <div>
          <p className="text-[10px] uppercase tracking-[.14em] text-slate-500">Valor actual</p>
          <p className={`mt-0.5 font-display text-lg font-bold tracking-tight ${isPending ? 'text-violet-200' : sev.accentText}`}>
            {alarm.currentValue}
          </p>
        </div>
        <div className="border-l border-white/[.07] pl-3">
          <p className="text-[10px] uppercase tracking-[.14em] text-slate-500">Regla</p>
          <p className="mt-1 text-xs font-medium text-slate-300">{alarm.thresholdText}</p>
        </div>
      </div>

      <p className="relative mt-3 text-xs leading-relaxed text-slate-300/90">
        {alarm.message}
      </p>

      {/* Bloque de cuenta regresiva si está PENDIENTE (anti-falsas alarmas) */}
      {isPending && (
        <div className="relative mt-3.5 flex items-center gap-3 rounded-2xl border border-violet-400/25 bg-violet-500/10 px-3.5 py-2.5">
          <DebounceRing progress={progress} remainSec={remainSec} color="#c4b5fd" />
          <div className="text-xs leading-snug">
            <p className="font-semibold text-violet-200">Retardo anti-falsas alarmas</p>
            <p className="text-[11px] text-violet-200/75">
              Si la lectura vuelve a rango antes de {remainSec}s, se descarta automáticamente.
            </p>
          </div>
        </div>
      )}

      {/* Nota guardada si ya fue reconocida */}
      {isAck && (
        <div className="relative mt-3.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs">
          <div className="flex items-center justify-between gap-2 text-emerald-300">
            <span className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 size={14} />
              Reconocida
            </span>
            <span className="text-[10px] text-emerald-200/70">{formatDateTime(alarm.ackAt)}</span>
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-200">“{alarm.ackNote}”</p>
        </div>
      )}

      {/* Formulario desplegable de nota de reconocimiento */}
      {ackOpen && !isAck && (
        <div className="relative mt-3.5 space-y-2.5 rounded-2xl border border-white/10 bg-[#08111f]/90 p-3.5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_NOTES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setNote(preset)}
                className="rounded-lg border border-white/10 bg-white/[.04] px-2 py-1 text-[10px] text-slate-300 transition hover:border-[#54e5b1]/40 hover:text-[#54e5b1]"
              >
                {preset}
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Escribe qué revisaste o qué acción tomaste..."
            className="w-full resize-none rounded-xl border border-white/10 bg-[#0e192b] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#54e5b1]/55 focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setAckOpen(false)}
              className="rounded-xl border border-white/10 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={submitAck}
              className="flex items-center gap-1 rounded-xl bg-[#54e5b1] px-3 py-1.5 text-[11px] font-bold text-[#052e22] transition hover:bg-[#6ef0c2]"
            >
              <Check size={13} />
              Guardar nota
            </button>
          </div>
        </div>
      )}

      {/* Pie con duración y botones */}
      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.06] pt-3">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <Clock size={12} />
          <span>{isPending ? 'Detectada hace' : 'Activa hace'} <strong className="font-display text-slate-200">{formatDuration(elapsedMs)}</strong></span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-500">{alarm.lote}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isAck && !ackOpen && (
            <button
              type="button"
              onClick={() => setAckOpen(true)}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/[.05] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:border-[#54e5b1]/50 hover:bg-[#54e5b1]/15 hover:text-[#54e5b1]"
            >
              <CheckCircle2 size={13} />
              Reconocer
            </button>
          )}
          {alarm.isManualDemo && (
            <button
              type="button"
              onClick={() => onResolve(alarm.id)}
              title="Cerrar alarma de prueba"
              className="rounded-xl border border-white/10 p-1.5 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function AlarmsView({
  isSim,
  alarms,
  rules,
  preventedCount,
  soundEnabled,
  onToggleSound,
  onAcknowledge,
  onResolveDemo,
  onTriggerDemoPack,
  onClearSimAlarms,
  onUpdateRule,
  onResetRules,
  onSwitchToSim,
  activeLot,
  semanaActual,
}) {
  const [innerTab, setInnerTab] = useState('activas'); // 'activas' | 'reglas' | 'historial'
  const [severityFilter, setSeverityFilter] = useState('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const openAlarms = useMemo(
    () => alarms
      .filter((a) => a.state === 'pending' || a.state === 'active' || a.state === 'acknowledged')
      .sort((a, b) => {
        const orderA = a.state === 'acknowledged' ? 3 : SEVERITY_META[a.severity]?.order ?? 2;
        const orderB = b.state === 'acknowledged' ? 3 : SEVERITY_META[b.severity]?.order ?? 2;
        if (orderA !== orderB) return orderA - orderB;
        return (b.startedAt || 0) - (a.startedAt || 0);
      }),
    [alarms]
  );

  const visibleOpen = useMemo(
    () => (severityFilter === 'todas' ? openAlarms : openAlarms.filter((a) => a.severity === severityFilter)),
    [openAlarms, severityFilter]
  );

  const historyRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...alarms]
      .filter((a) => severityFilter === 'todas' || a.severity === severityFilter)
      .filter((a) => {
        if (!q) return true;
        return (
          a.title.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          (a.ackNote || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
  }, [alarms, severityFilter, searchQuery]);

  const critCount = openAlarms.filter((a) => a.severity === 'critica' && a.state !== 'pending').length;
  const warnCount = openAlarms.filter((a) => a.severity === 'alerta' && a.state !== 'pending').length;
  const infoCount = openAlarms.filter((a) => a.severity === 'informativa' && a.state !== 'pending').length;
  const pendingCount = openAlarms.filter((a) => a.state === 'pending').length;

  const handleExportCsv = () => {
    if (alarms.length === 0) return;
    const headers = ['inicio', 'activada', 'resuelta', 'origen', 'lote', 'severidad', 'estado', 'categoria', 'titulo', 'valor', 'umbral', 'nota'];
    const lines = [headers.join(',')];
    for (const a of alarms) {
      lines.push(
        [
          formatDateTime(a.startedAt),
          formatDateTime(a.activatedAt),
          formatDateTime(a.resolvedAt),
          a.origen,
          a.lote,
          a.severity,
          a.state,
          a.category,
          a.title,
          a.currentValue,
          a.thresholdText,
          a.ackNote || '',
        ].map(csvEscape).join(',')
      );
    }
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pollotech_alarmas_${isSim ? 'simulador' : 'real'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="space-y-5 py-7">
      {/* HERO SUPERIOR con ilustración SVG dinámica */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[.08] bg-[#101b2d]/90 p-6 shadow-2xl">
        <div
          className={`pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl transition-colors duration-700 ${
            critCount > 0 ? 'bg-rose-500/20' : warnCount > 0 ? 'bg-amber-400/15' : 'bg-[#54e5b1]/15'
          }`}
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <SirenHeroIllustration critCount={critCount} warnCount={warnCount} pendingCount={pendingCount} />
            <div>
              <div className={`mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.22em] ${
                critCount > 0 ? 'text-rose-400' : warnCount > 0 ? 'text-amber-300' : 'text-[#54e5b1]'
              }`}>
                <Bell size={13} />
                {critCount > 0
                  ? `${critCount} alerta${critCount > 1 ? 's' : ''} crítica${critCount > 1 ? 's' : ''} activa${critCount > 1 ? 's' : ''}`
                  : warnCount > 0
                    ? 'Atención preventiva recomendada'
                    : 'Galpón protegido · sin incidentes'}
              </div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Alarmas y reglas
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-slate-400">
                Detección con retardo anti-falsas alarmas, histéresis de recuperación y notas de seguimiento para <strong className="text-slate-200">{activeLot?.codigo ?? '—'}</strong> · Semana {semanaActual}.
              </p>
            </div>
          </div>

          {/* Controles rápidos */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Silenciar alertas' : 'Activar sonido de alertas críticas'}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                soundEnabled
                  ? 'border-[#54e5b1]/40 bg-[#54e5b1]/15 text-[#54e5b1]'
                  : 'border-white/10 bg-white/[.04] text-slate-300 hover:text-white'
              }`}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {soundEnabled ? 'Sonido ON' : 'Sonido OFF'}
            </button>

            {isSim ? (
              <button
                type="button"
                onClick={onTriggerDemoPack}
                className="flex items-center gap-1.5 rounded-xl border border-[#4ed7ff]/40 bg-[#4ed7ff]/15 px-3.5 py-2 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#4ed7ff]/25"
              >
                <Play size={13} />
                Simular alertas
              </button>
            ) : (
              <button
                type="button"
                onClick={onSwitchToSim}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-[#4ed7ff]/40 hover:text-[#4ed7ff]"
              >
                <FlaskConical size={13} />
                Probar en simulador
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={alarms.length === 0}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:bg-white/[.08] disabled:opacity-40"
            >
              <Download size={14} />
              CSV
            </button>
          </div>
        </div>
      </div>

      {/* KPIs rápidos */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-rose-500/20 bg-[#101b2d]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[.15em] text-slate-400">Críticas</span>
            <span className={`h-2.5 w-2.5 rounded-full bg-rose-500 ${critCount > 0 ? 'animate-ping' : 'opacity-30'}`} />
          </div>
          <p className={`mt-1.5 font-display text-3xl font-bold ${critCount > 0 ? 'text-rose-400' : 'text-white'}`}>
            {critCount}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-400/20 bg-[#101b2d]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[.15em] text-slate-400">Alertas</span>
            <AlertTriangle size={15} className="text-amber-400" />
          </div>
          <p className={`mt-1.5 font-display text-3xl font-bold ${warnCount > 0 ? 'text-amber-300' : 'text-white'}`}>
            {warnCount}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-400/20 bg-[#101b2d]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[.15em] text-slate-400">Informativas</span>
            <Info size={15} className="text-sky-400" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-bold text-sky-300">{infoCount}</p>
        </div>

        <div className="rounded-2xl border border-[#54e5b1]/20 bg-[#101b2d]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[.15em] text-slate-400">Falsas filtradas</span>
            <CheckCircle2 size={15} className="text-[#54e5b1]" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#54e5b1]">{preventedCount}</p>
        </div>
      </div>

      {/* Pestañas internas y filtro de severidad */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-white/[.08] bg-[#0b1526] p-1">
          {[
            { id: 'activas', label: `Activas (${openAlarms.length})`, icon: Bell },
            { id: 'reglas', label: `Reglas (${rules.filter((r) => r.enabled).length}/${rules.length})`, icon: Sliders },
            { id: 'historial', label: `Historial (${alarms.length})`, icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = innerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInnerTab(tab.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-white/10 text-white shadow-inner'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon size={13} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {innerTab !== 'reglas' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'todas', label: 'Todas' },
              { id: 'critica', label: 'Críticas' },
              { id: 'alerta', label: 'Alertas' },
              { id: 'informativa', label: 'Info' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSeverityFilter(f.id)}
                className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                  severityFilter === f.id
                    ? 'border-[#4ed7ff]/50 bg-[#4ed7ff]/15 text-[#4ed7ff]'
                    : 'border-white/10 bg-[#0b1526] text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}

            {isSim && alarms.length > 0 && (
              <button
                type="button"
                onClick={onClearSimAlarms}
                className="ml-1 flex items-center gap-1 rounded-xl border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
              >
                <Trash2 size={12} />
                Limpiar SIM
              </button>
            )}
          </div>
        )}
      </div>

      {/* TAB 1: ACTIVAS Y PENDIENTES */}
      {innerTab === 'activas' && (
        visibleOpen.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#54e5b1]/25 bg-[#0e192b]/75 px-6 py-12 text-center">
            <AllClearHeroSvg size={136} />
            <h2 className="mt-2 font-display text-2xl font-semibold text-white">
              Todo en orden en el galpón
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              No hay alarmas activas ni pendientes para este filtro. El motor sigue vigilando cada lectura en tiempo real con retardo anti-falsas alarmas.
            </p>
            {isSim && (
              <button
                type="button"
                onClick={onTriggerDemoPack}
                className="mt-5 flex items-center gap-2 rounded-2xl border border-[#4ed7ff]/40 bg-[#4ed7ff]/15 px-4 py-2.5 text-xs font-semibold text-[#4ed7ff] transition hover:bg-[#4ed7ff]/25"
              >
                <Play size={14} />
                Cargar escenario de prueba animado
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {visibleOpen.map((alarm) => (
              <AlarmCard
                key={alarm.id}
                alarm={alarm}
                now={now}
                onAcknowledge={onAcknowledge}
                onResolve={onResolveDemo}
              />
            ))}
          </div>
        )
      )}

      {/* TAB 2: REGLAS Y UMBRALES */}
      {innerTab === 'reglas' && (
        <div className="rounded-3xl border border-white/[.08] bg-[#101b2d]/90 p-5 shadow-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/[.07] pb-3.5">
            <div>
              <h2 className="text-sm font-semibold text-white">Reglas de detección y retardo anti-falsas alarmas</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Los cambios se guardan localmente y se aplican al instante tanto en <strong className="text-[#54e5b1]">REAL</strong> como en <strong className="text-[#4ed7ff]">SIMULADOR</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetRules}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/25 hover:text-white"
            >
              <RotateCcw size={13} />
              Restaurar valores
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {rules.map((rule) => {
              const sev = SEVERITY_META[rule.severity] || SEVERITY_META.alerta;
              return (
                <div
                  key={rule.id}
                  className={`relative overflow-hidden rounded-2xl border p-4 pl-5 transition ${
                    rule.enabled
                      ? 'border-white/[.09] bg-[#0b1526]/90'
                      : 'border-white/[.04] bg-[#080f1c]/60 opacity-60'
                  }`}
                >
                  <span className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${rule.enabled ? sev.leftBar : 'bg-slate-600'}`} />

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <AlarmCardSpotIcon iconType={rule.iconType} severity={rule.severity} size={38} />
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[.14em] text-slate-500">{rule.category}</p>
                        <h3 className="text-sm font-semibold text-white">{rule.name}</h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={rule.enabled}
                      onClick={() => onUpdateRule(rule.id, { enabled: !rule.enabled })}
                      className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
                        rule.enabled ? 'border-[#54e5b1]/50 bg-[#54e5b1]/25' : 'border-white/10 bg-slate-800'
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full transition-transform ${
                          rule.enabled ? 'translate-x-5 bg-[#54e5b1]' : 'translate-x-1 bg-slate-500'
                        }`}
                      />
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">{rule.description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[11px]">
                    <label className="text-slate-400">
                      Severidad
                      <select
                        value={rule.severity}
                        onChange={(e) => onUpdateRule(rule.id, { severity: e.target.value })}
                        className="ml-1.5 rounded-lg border border-white/10 bg-[#080f1c] px-2 py-1 text-xs text-white focus:border-[#4ed7ff]/50 focus:outline-none"
                      >
                        <option value="critica">Crítica</option>
                        <option value="alerta">Alerta</option>
                        <option value="informativa">Informativa</option>
                      </select>
                    </label>

                    <label className="text-slate-400">
                      Retardo (s)
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={rule.delaySec}
                        onChange={(e) => onUpdateRule(rule.id, { delaySec: Math.max(0, Math.min(300, Number(e.target.value) || 0)) })}
                        className="ml-1.5 w-16 rounded-lg border border-white/10 bg-[#080f1c] px-2 py-1 font-display text-xs text-white focus:border-[#4ed7ff]/50 focus:outline-none"
                      />
                    </label>

                    {rule.offsetLabel && (
                      <label className="text-slate-400">
                        {rule.offsetLabel}
                        <input
                          type="number"
                          min={0}
                          max={500}
                          step={rule.id.startsWith('temp') ? 0.5 : 1}
                          value={rule.offset}
                          onChange={(e) => onUpdateRule(rule.id, { offset: Math.max(0, Number(e.target.value) || 0) })}
                          className="ml-1.5 w-16 rounded-lg border border-white/10 bg-[#080f1c] px-2 py-1 font-display text-xs text-white focus:border-[#4ed7ff]/50 focus:outline-none"
                        />
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: HISTORIAL Y AUDITORÍA */}
      {innerTab === 'historial' && (
        <div className="overflow-hidden rounded-3xl border border-white/[.08] bg-[#101b2d]/90 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-5 py-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-[.16em] text-slate-200">
              Registro de alarmas ({historyRows.length})
            </h2>
            <label className="relative">
              <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar alarma o nota..."
                className="rounded-xl border border-white/10 bg-[#080f1c] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#4ed7ff]/50 focus:outline-none"
              />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/[.06] bg-black/20 text-[10px] uppercase tracking-[.14em] text-slate-500">
                  <th className="px-4 py-3 font-semibold">Inicio</th>
                  <th className="px-4 py-3 font-semibold">Severidad</th>
                  <th className="px-4 py-3 font-semibold">Alarma</th>
                  <th className="px-4 py-3 font-semibold">Valor</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold">Nota de reconocimiento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[.04]">
                {historyRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      Sin eventos registrados todavía con este filtro.
                    </td>
                  </tr>
                ) : (
                  historyRows.map((a) => {
                    const sev = SEVERITY_META[a.severity] || SEVERITY_META.alerta;
                    const st = STATE_META[a.state] || STATE_META.active;
                    return (
                      <tr key={a.id} className="hover:bg-white/[.02]">
                        <td className="whitespace-nowrap px-4 py-2.5 font-display text-slate-300">
                          {formatDateTime(a.startedAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${sev.badge}`}>
                            {sev.label}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium text-white">
                          {a.title}
                          {a.origen === 'SIMULADOR' && (
                            <span className="ml-2 rounded bg-[#4ed7ff]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#4ed7ff]">SIM</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 font-display text-slate-300">{a.currentValue}</td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="max-w-[260px] px-4 py-2.5 text-slate-400">
                          {a.ackNote ? `“${a.ackNote}”` : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}