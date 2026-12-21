import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Info,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Syringe,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';

const SANITARY_STORAGE_KEY = 'pollotech_plan_sanitario_v1';

const TIPO_META = {
  vacuna: {
    label: 'Vacuna',
    plural: 'Vacunas',
    icon: Syringe,
    pill: 'border-[#54e5b1]/35 bg-[#54e5b1]/12 text-[#54e5b1]',
    badge: 'bg-[#54e5b1]/15 text-[#54e5b1] border-[#54e5b1]/35',
    dot: 'bg-[#54e5b1]',
  },
  medicacion: {
    label: 'Medicación',
    plural: 'Medicación',
    icon: Pill,
    pill: 'border-[#4ed7ff]/35 bg-[#4ed7ff]/12 text-[#4ed7ff]',
    badge: 'bg-[#4ed7ff]/15 text-[#4ed7ff] border-[#4ed7ff]/35',
    dot: 'bg-[#4ed7ff]',
  },
  observacion: {
    label: 'Observación',
    plural: 'Observaciones',
    icon: FileText,
    pill: 'border-[#ffcf5a]/35 bg-[#ffcf5a]/12 text-[#ffcf5a]',
    badge: 'bg-[#ffcf5a]/15 text-[#ffcf5a] border-[#ffcf5a]/35',
    dot: 'bg-[#ffcf5a]',
  },
};

const VIA_OPTIONS = [
  'Agua de bebida',
  'Ocular / nasal',
  'Subcutánea',
  'Aspersión',
  'Intramuscular',
  'Oral',
  'Alimento',
  'N/A',
];

const PRODUCT_SUGGESTIONS = {
  vacuna: ['Marek', 'Newcastle + Bronquitis', 'Gumboro (IBD)', 'Newcastle (refuerzo)'],
  medicacion: ['Electrolitos + vitaminas', 'Probiótico intestinal', 'Complejo vitamínico', 'Hepatoprotector'],
  observacion: ['Revisión de plumaje y vigor', 'Control de humedad de cama', 'Chequeo de consumo hídrico'],
};

const DAY_COLUMNS = [
  { id: 'd1', label: 'Día 1', rangeLabel: 'D0–D3', targetDay: 1, min: 0, max: 3 },
  { id: 'd7', label: 'Día 7', rangeLabel: 'D4–D8', targetDay: 7, min: 4, max: 8 },
  { id: 'd10', label: 'Día 10', rangeLabel: 'D9–D11', targetDay: 10, min: 9, max: 11 },
  { id: 'd14', label: 'Día 14', rangeLabel: 'D12–D15', targetDay: 14, min: 12, max: 15 },
  { id: 'd18', label: 'Día 18', rangeLabel: 'D16–D19', targetDay: 18, min: 16, max: 19 },
  { id: 'd21', label: 'Día 21', rangeLabel: 'D20–D24', targetDay: 21, min: 20, max: 24 },
  { id: 'd42', label: 'Día 28–42', rangeLabel: 'D25+', targetDay: 28, min: 25, max: 9999 },
];

const BIOSECURITY_CHECKS = [
  {
    id: 'desinfeccion',
    title: 'Desinfección de galpón',
    subtitle: 'Lavado, vacío y cama seca',
  },
  {
    id: 'bioseguridad',
    title: 'Control de ingreso',
    subtitle: 'Pediluvio y ropa exclusiva',
  },
  {
    id: 'agua_cama',
    title: 'Agua y comederos',
    subtitle: 'Limpieza de líneas y tolvas',
  },
];

// Plantilla opcional solo de referencia (no proviene de filas en pollotech.sql)
const REFERENCE_TEMPLATE = [
  {
    offsetDays: 1,
    tipo: 'vacuna',
    producto: 'Marek (ref. incubadora)',
    dosis: '1 dosis / ave',
    via: 'Subcutánea',
    observaciones: 'Verificar certificado de planta incubadora.',
    estadoVisual: 'aplicada',
  },
  {
    offsetDays: 1,
    tipo: 'medicacion',
    producto: 'Electrolitos + vitaminas',
    dosis: 'Según etiqueta MVZ',
    via: 'Agua de bebida',
    observaciones: 'Apoyo hídrico de recepción.',
    estadoVisual: 'aplicada',
  },
  {
    offsetDays: 7,
    tipo: 'vacuna',
    producto: 'Newcastle + Bronquitis',
    dosis: '1 dosis / ave',
    via: 'Ocular / nasal',
    observaciones: 'Confirmar cepa y fecha con veterinario.',
    estadoVisual: 'programada',
  },
  {
    offsetDays: 14,
    tipo: 'vacuna',
    producto: 'Gumboro (IBD)',
    dosis: '1 dosis / ave',
    via: 'Agua de bebida',
    observaciones: 'Retirar cloro del agua antes de aplicar.',
    estadoVisual: 'programada',
  },
  {
    offsetDays: 14,
    tipo: 'medicacion',
    producto: 'Probiótico intestinal',
    dosis: 'Según etiqueta MVZ',
    via: 'Agua de bebida',
    observaciones: 'Soporte digestivo post-manejo.',
    estadoVisual: 'programada',
  },
  {
    offsetDays: 21,
    tipo: 'vacuna',
    producto: 'Newcastle (refuerzo)',
    dosis: '1 dosis / ave',
    via: 'Agua de bebida',
    observaciones: 'Refuerzo referencial; ajustar a plan local.',
    estadoVisual: 'programada',
  },
];

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysISO(baseISO, offsetDays) {
  if (!baseISO) return todayISO();
  const dt = new Date(`${baseISO}T12:00:00`);
  if (!Number.isFinite(dt.getTime())) return todayISO();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const parts = String(iso).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

function calcEdadDia(fechaIngreso, fechaActividad) {
  if (!fechaIngreso || !fechaActividad) return null;
  const a = new Date(`${fechaIngreso}T12:00:00`).getTime();
  const b = new Date(`${fechaActividad}T12:00:00`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.round((b - a) / 86400000));
}

function getColumnForDay(day) {
  const safeDay = Number.isFinite(day) ? Math.max(0, day) : 0;
  return DAY_COLUMNS.find((c) => safeDay >= c.min && safeDay <= c.max) || DAY_COLUMNS[DAY_COLUMNS.length - 1];
}

function loadSanitaryStore() {
  try {
    const raw = localStorage.getItem(SANITARY_STORAGE_KEY);
    if (!raw) {
      return { recordsByLot: {}, checksByLot: {}, notesByLot: {}, audit: [], lastUser: 'Operador local' };
    }
    const parsed = JSON.parse(raw);
    return {
      recordsByLot: parsed.recordsByLot && typeof parsed.recordsByLot === 'object' ? parsed.recordsByLot : {},
      checksByLot: parsed.checksByLot && typeof parsed.checksByLot === 'object' ? parsed.checksByLot : {},
      notesByLot: parsed.notesByLot && typeof parsed.notesByLot === 'object' ? parsed.notesByLot : {},
      audit: Array.isArray(parsed.audit) ? parsed.audit : [],
      lastUser: typeof parsed.lastUser === 'string' && parsed.lastUser.trim() ? parsed.lastUser : 'Operador local',
    };
  } catch {
    return { recordsByLot: {}, checksByLot: {}, notesByLot: {}, audit: [], lastUser: 'Operador local' };
  }
}

function saveSanitaryStore(store) {
  try {
    localStorage.setItem(SANITARY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Sin acceso a localStorage
  }
}

function csvEscape(value) {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function sqlEscape(value) {
  return String(value ?? '').replace(/'/g, "''");
}

function buildSqlInsert(records, lotCode) {
  const header = `-- Exportación compatible con pollotech.sql (tabla plan_sanitario)\n-- Lote: ${lotCode || '—'} · Reemplaza lote_id y usuario_id por tus IDs enteros en MySQL\n`;
  if (records.length === 0) return `${header}-- Sin registros para exportar.`;
  const lines = records.map(
    (r) =>
      `INSERT INTO plan_sanitario (lote_id, fecha, tipo, producto, dosis, via, observaciones, usuario_id) VALUES (1, '${sqlEscape(r.fecha)}', '${sqlEscape(r.tipo)}', '${sqlEscape(r.producto)}', '${sqlEscape(r.dosis)}', '${sqlEscape(r.via)}', '${sqlEscape(r.observaciones)}', 1);`
  );
  return `${header}${lines.join('\n')}`;
}

function SanitaryFormModal({ mode, activeLot, initialData, defaultUser, onClose, onSave, onDelete }) {
  const isEdit = mode === 'edit' && Boolean(initialData?.id);
  const [form, setForm] = useState(() => ({
    fecha: initialData?.fecha || todayISO(),
    tipo: initialData?.tipo || 'vacuna',
    producto: initialData?.producto || '',
    dosis: initialData?.dosis || '',
    via: initialData?.via || (initialData?.tipo === 'observacion' ? 'N/A' : 'Agua de bebida'),
    observaciones: initialData?.observaciones || '',
    usuario: initialData?.usuario || defaultUser || 'Operador local',
    estadoVisual: initialData?.estadoVisual || 'programada',
  }));
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const previewAge = useMemo(
    () => calcEdadDia(activeLot?.fechaIngreso, form.fecha),
    [activeLot?.fechaIngreso, form.fecha]
  );

  const handleSelectTipo = (nextTipo) => {
    setForm((prev) => ({
      ...prev,
      tipo: nextTipo,
      via: nextTipo === 'observacion' ? 'N/A' : prev.via === 'N/A' ? 'Agua de bebida' : prev.via,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const producto = form.producto.trim();
    if (!form.fecha) {
      setError('Selecciona una fecha para la actividad.');
      return;
    }
    if (!producto) {
      setError('Ingresa el producto o título de la actividad.');
      return;
    }

    onSave({
      id: isEdit ? initialData.id : `san-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lote_id: activeLot.id,
      fecha: form.fecha,
      tipo: form.tipo,
      producto: producto.slice(0, 100),
      dosis: form.dosis.trim().slice(0, 60) || (form.tipo === 'observacion' ? 'N/A' : ''),
      via: form.via.trim().slice(0, 40) || 'N/A',
      observaciones: form.observaciones.trim().slice(0, 255),
      usuario: form.usuario.trim() || 'Operador local',
      estadoVisual: form.estadoVisual,
      createdAt: isEdit ? initialData.createdAt || Date.now() : Date.now(),
    });
  };

  const suggestions = PRODUCT_SUGGESTIONS[form.tipo] || [];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-700/60 bg-[#0b1627] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/80 bg-[#0b1627]/95 px-6 py-4 backdrop-blur-md">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-[#4ed7ff]">
              plan_sanitario · {activeLot?.codigo}
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              {isEdit ? 'Editar registro sanitario' : 'Añadir actividad sanitaria'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-[#081220] text-slate-300 transition hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Selector ENUM tipo */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tipo de actividad (`ENUM`) *
            </p>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(TIPO_META).map(([key, meta]) => {
                const Icon = meta.icon;
                const active = form.tipo === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectTipo(key)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? `${meta.badge}`
                        : 'border-slate-800 bg-[#081220] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <Icon size={15} />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-300">
              <span className="flex items-center justify-between">
                <span>Fecha *</span>
                {previewAge !== null && (
                  <span className="font-mono text-[10px] text-[#54e5b1]">Edad calc.: Día {previewAge}</span>
                )}
              </span>
              <input
                type="date"
                value={form.fecha}
                onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))}
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff]"
              />
            </label>

            <label className="space-y-1 text-xs text-slate-300">
              <span>Usuario responsable (`usuario_id`)</span>
              <input
                type="text"
                value={form.usuario}
                onChange={(e) => setForm((f) => ({ ...f, usuario: e.target.value }))}
                placeholder="Ej. Marko Rojas"
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <label className="block space-y-1 text-xs text-slate-300">
              <span className="flex items-center justify-between">
                <span>Producto / actividad *</span>
                <span className="font-mono text-[10px] text-slate-500">{form.producto.length}/100</span>
              </span>
              <input
                type="text"
                maxLength={100}
                value={form.producto}
                onChange={(e) => setForm((f) => ({ ...f, producto: e.target.value }))}
                placeholder={
                  form.tipo === 'vacuna'
                    ? 'Ej. Newcastle + Bronquitis'
                    : form.tipo === 'medicacion'
                      ? 'Ej. Electrolitos + vitaminas'
                      : 'Ej. Revisión de vigor y cama'
                }
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, producto: item }))}
                  className="rounded-lg border border-slate-800 bg-[#081220] px-2.5 py-1 text-[10px] text-slate-400 transition hover:border-slate-600 hover:text-white"
                >
                  + {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-300">
              <span className="flex items-center justify-between">
                <span>Dosis</span>
                <span className="font-mono text-[10px] text-slate-500">{form.dosis.length}/60</span>
              </span>
              <input
                type="text"
                maxLength={60}
                value={form.dosis}
                onChange={(e) => setForm((f) => ({ ...f, dosis: e.target.value }))}
                placeholder="Ej. 1 dosis / ave o 1 g / L"
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
              />
            </label>

            <label className="space-y-1 text-xs text-slate-300">
              <span className="flex items-center justify-between">
                <span>Vía de administración</span>
                <span className="font-mono text-[10px] text-slate-500">{form.via.length}/40</span>
              </span>
              <select
                value={VIA_OPTIONS.includes(form.via) ? form.via : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setForm((f) => ({ ...f, via: e.target.value }));
                  }
                }}
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
              >
                {VIA_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
                {!VIA_OPTIONS.includes(form.via) && <option value="__custom__">{form.via}</option>}
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs text-slate-300">
            <span className="flex items-center justify-between">
              <span>Observaciones</span>
              <span className="font-mono text-[10px] text-slate-500">{form.observaciones.length}/255</span>
            </span>
            <textarea
              rows={2}
              maxLength={255}
              value={form.observaciones}
              onChange={(e) => setForm((f) => ({ ...f, observaciones: e.target.value }))}
              placeholder="Reacción del lote, temperatura del agua, retiro previo de cloro, notas de control..."
              className="w-full resize-none rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
            />
          </label>

          {/* Estado visual (solo frontend) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-[#081220]/70 px-3.5 py-2.5">
            <div>
              <p className="text-[11px] font-semibold text-slate-300">Estado en el calendario</p>
              <p className="text-[10px] text-slate-500">
                Extra visual en React (la tabla original `plan_sanitario` no incluye estado).
              </p>
            </div>
            <div className="flex rounded-lg border border-slate-700/80 bg-[#0b1627] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, estadoVisual: 'programada' }))}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  form.estadoVisual === 'programada' ? 'bg-[#4ed7ff]/20 text-[#4ed7ff]' : 'text-slate-400 hover:text-white'
                }`}
              >
                Programada
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, estadoVisual: 'aplicada' }))}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  form.estadoVisual === 'aplicada' ? 'bg-[#54e5b1]/20 text-[#54e5b1]' : 'text-slate-400 hover:text-white'
                }`}
              >
                Aplicada
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-[#ff5c6c]/40 bg-[#ff5c6c]/10 px-3 py-2 text-xs text-[#ff8a96]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div>
              {isEdit &&
                (confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDelete(initialData.id)}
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
                ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 bg-[#0c1829] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#4ed7ff] px-5 py-2 text-xs font-bold text-[#05202d] transition hover:bg-[#82e4ff]"
              >
                {isEdit ? 'Guardar cambios' : 'Registrar actividad'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SanitaryView({
  activeLot,
  lotes = [],
  calcularDiasEdad,
  onSelectLot,
  onBackToDashboard,
}) {
  const [store, setStore] = useState(loadSanitaryStore);
  const [modalState, setModalState] = useState(null); // { mode: 'create' | 'edit', data?: obj }
  const [showTable, setShowTable] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [copyToast, setCopyToast] = useState('');
  const [noteStatus, setNoteStatus] = useState('');

  useEffect(() => {
    saveSanitaryStore(store);
  }, [store]);

  const lotId = activeLot?.id;
  const currentAgeDay = useMemo(() => {
    if (!activeLot?.fechaIngreso) return 0;
    return typeof calcularDiasEdad === 'function'
      ? calcularDiasEdad(activeLot.fechaIngreso)
      : calcEdadDia(activeLot.fechaIngreso, todayISO()) ?? 0;
  }, [activeLot?.fechaIngreso, calcularDiasEdad]);

  const lotRecords = useMemo(() => {
    if (!lotId) return [];
    return (store.recordsByLot[lotId] || [])
      .map((r) => {
        const edadDia = calcEdadDia(activeLot?.fechaIngreso, r.fecha) ?? 0;
        const col = getColumnForDay(edadDia);
        return { ...r, edadDia, columnId: col.id };
      })
      .sort((a, b) => (a.fecha === b.fecha ? a.createdAt - b.createdAt : a.fecha.localeCompare(b.fecha)));
  }, [store.recordsByLot, lotId, activeLot?.fechaIngreso]);

  const lotChecks = store.checksByLot[lotId] || {};
  const lotNote = store.notesByLot[lotId] || '';
  const lotAudit = useMemo(
    () => store.audit.filter((entry) => entry.lotId === lotId).slice(0, 12),
    [store.audit, lotId]
  );

  const summary = useMemo(() => {
    const vacunas = lotRecords.filter((r) => r.tipo === 'vacuna');
    const medicaciones = lotRecords.filter((r) => r.tipo === 'medicacion');
    const observaciones = lotRecords.filter((r) => r.tipo === 'observacion');
    const aplicadas = lotRecords.filter((r) => r.estadoVisual === 'aplicada').length;
    const programadas = lotRecords.length - aplicadas;
    const lastVac = [...vacunas].reverse().find((r) => r.estadoVisual === 'aplicada') || vacunas[vacunas.length - 1] || null;
    const lastMed = medicaciones[medicaciones.length - 1] || null;
    const nextPending = lotRecords.find((r) => r.estadoVisual === 'programada') || null;
    const checksDone = BIOSECURITY_CHECKS.filter((c) => lotChecks[c.id]).length;

    return {
      vacunasCount: vacunas.length,
      medicacionesCount: medicaciones.length,
      observacionesCount: observaciones.length,
      aplicadas,
      programadas,
      lastVac,
      lastMed,
      nextPending,
      checksDone,
    };
  }, [lotRecords, lotChecks]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lotRecords.filter((r) => {
      if (typeFilter !== 'ALL' && r.tipo !== typeFilter) return false;
      if (!q) return true;
      return (
        r.producto.toLowerCase().includes(q) ||
        r.dosis.toLowerCase().includes(q) ||
        r.via.toLowerCase().includes(q) ||
        r.observaciones.toLowerCase().includes(q) ||
        (r.usuario || '').toLowerCase().includes(q)
      );
    });
  }, [lotRecords, typeFilter, search]);

  const pushAudit = (prevAudit, action, detail, usuario) => {
    const entry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      ts: Date.now(),
      lotId,
      lotCode: activeLot?.codigo || '—',
      action,
      detail,
      usuario: usuario || prevAudit?.[0]?.usuario || 'Operador local',
    };
    return [entry, ...prevAudit].slice(0, 60);
  };

  const handleSaveRecord = (record) => {
    if (!lotId) return;
    setStore((prev) => {
      const current = prev.recordsByLot[lotId] || [];
      const exists = current.some((r) => r.id === record.id);
      const nextList = exists
        ? current.map((r) => (r.id === record.id ? record : r))
        : [...current, record];
      return {
        ...prev,
        lastUser: record.usuario || prev.lastUser,
        recordsByLot: { ...prev.recordsByLot, [lotId]: nextList },
        audit: pushAudit(
          prev.audit,
          exists ? 'EDITAR' : 'CREAR',
          `${TIPO_META[record.tipo].label}: ${record.producto} (${record.fecha})`,
          record.usuario
        ),
      };
    });
    setModalState(null);
  };

  const handleDeleteRecord = (id) => {
    if (!lotId) return;
    setStore((prev) => {
      const current = prev.recordsByLot[lotId] || [];
      const target = current.find((r) => r.id === id);
      return {
        ...prev,
        recordsByLot: { ...prev.recordsByLot, [lotId]: current.filter((r) => r.id !== id) },
        audit: pushAudit(
          prev.audit,
          'ELIMINAR',
          target ? `${TIPO_META[target.tipo].label}: ${target.producto} (${target.fecha})` : `Registro ${id}`,
          prev.lastUser
        ),
      };
    });
    setModalState(null);
  };

  const handleToggleEstado = (recordId) => {
    if (!lotId) return;
    setStore((prev) => {
      const current = prev.recordsByLot[lotId] || [];
      const nextList = current.map((r) =>
        r.id === recordId
          ? { ...r, estadoVisual: r.estadoVisual === 'aplicada' ? 'programada' : 'aplicada' }
          : r
      );
      const updated = nextList.find((r) => r.id === recordId);
      return {
        ...prev,
        recordsByLot: { ...prev.recordsByLot, [lotId]: nextList },
        audit: updated
          ? pushAudit(
              prev.audit,
              'ESTADO',
              `${updated.producto} → ${updated.estadoVisual === 'aplicada' ? 'Aplicada' : 'Programada'}`,
              prev.lastUser
            )
          : prev.audit,
      };
    });
  };

  const handleToggleCheck = (checkId) => {
    if (!lotId) return;
    setStore((prev) => {
      const current = prev.checksByLot[lotId] || {};
      const nextVal = !current[checkId];
      const meta = BIOSECURITY_CHECKS.find((c) => c.id === checkId);
      return {
        ...prev,
        checksByLot: {
          ...prev.checksByLot,
          [lotId]: { ...current, [checkId]: nextVal },
        },
        audit: pushAudit(
          prev.audit,
          'BIOSEGURIDAD',
          `${meta?.title || checkId}: ${nextVal ? 'Verificado' : 'Pendiente'}`,
          prev.lastUser
        ),
      };
    });
  };

  const handleNoteChange = (text) => {
    if (!lotId) return;
    setStore((prev) => ({
      ...prev,
      notesByLot: { ...prev.notesByLot, [lotId]: text },
    }));
    setNoteStatus('Guardado local');
  };

  const handleConvertNoteToObs = () => {
    const clean = lotNote.trim();
    if (!clean || !lotId) return;
    handleSaveRecord({
      id: `san-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lote_id: lotId,
      fecha: todayISO(),
      tipo: 'observacion',
      producto: clean.slice(0, 60),
      dosis: 'N/A',
      via: 'N/A',
      observaciones: clean.slice(0, 255),
      usuario: store.lastUser || 'Operador local',
      estadoVisual: 'aplicada',
      createdAt: Date.now(),
    });
    setNoteStatus('Añadida a plan_sanitario');
    setTimeout(() => setNoteStatus('Guardado local'), 2200);
  };

  const handleLoadReferenceTemplate = () => {
    if (!lotId || !activeLot?.fechaIngreso) return;
    setStore((prev) => {
      const current = prev.recordsByLot[lotId] || [];
      const existingKeys = new Set(current.map((r) => `${r.tipo}|${r.producto}|${r.fecha}`));
      const toAdd = REFERENCE_TEMPLATE.map((tpl, idx) => {
        const fecha = addDaysISO(activeLot.fechaIngreso, tpl.offsetDays);
        return {
          id: `san-ref-${Date.now()}-${idx}`,
          lote_id: lotId,
          fecha,
          tipo: tpl.tipo,
          producto: tpl.producto,
          dosis: tpl.dosis,
          via: tpl.via,
          observaciones: tpl.observaciones,
          usuario: prev.lastUser || 'Operador local',
          estadoVisual: tpl.estadoVisual,
          createdAt: Date.now() + idx,
        };
      }).filter((r) => !existingKeys.has(`${r.tipo}|${r.producto}|${r.fecha}`));

      if (toAdd.length === 0) return prev;
      return {
        ...prev,
        recordsByLot: { ...prev.recordsByLot, [lotId]: [...current, ...toAdd] },
        audit: pushAudit(
          prev.audit,
          'PLANTILLA',
          `Cargadas ${toAdd.length} actividades referenciales broiler`,
          prev.lastUser
        ),
      };
    });
  };

  const handleExportCsv = () => {
    const header = ['fecha', 'edad_dias', 'tipo', 'producto', 'dosis', 'via', 'observaciones', 'usuario', 'estado_visual'];
    const rows = lotRecords.map((r) =>
      [r.fecha, r.edadDia, r.tipo, r.producto, r.dosis, r.via, r.observaciones, r.usuario, r.estadoVisual]
        .map(csvEscape)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plan_sanitario_${activeLot?.codigo || 'lote'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySql = async () => {
    const sql = buildSqlInsert(lotRecords, activeLot?.codigo);
    try {
      await navigator.clipboard.writeText(sql);
      setCopyToast('SQL copiado al portapapeles');
    } catch {
      setCopyToast('No se pudo copiar automáticamente');
    }
    setTimeout(() => setCopyToast(''), 2400);
  };

  const cardSurface =
    'rounded-3xl border border-slate-700/45 bg-gradient-to-b from-[#0f1e34]/95 to-[#0a1526]/95 shadow-[0_12px_34px_-14px_rgba(2,6,23,0.7)]';

  if (!activeLot) {
    return (
      <div className="py-10">
        <div className={`${cardSurface} p-8 text-center`}>
          <Syringe size={28} className="mx-auto text-[#4ed7ff]" />
          <h1 className="mt-3 font-display text-2xl font-bold text-white">No hay lote activo</h1>
          <p className="mt-2 text-sm text-slate-400">
            Igual que en <code>sanitario.php</code>, selecciona o crea un lote antes de gestionar el plan sanitario.
          </p>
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

  const currentColId = getColumnForDay(currentAgeDay).id;

  return (
    <div className="space-y-5 py-7">
      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-xs font-medium uppercase tracking-[.18em] text-[#4ed7ff]">
            <Syringe size={13} />
            Plan sanitario · {activeLot.codigo} · Día {currentAgeDay}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Plan sanitario
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Calendario de vacunación, medicación y observaciones basado en la tabla <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[11px] text-[#54e5b1]">plan_sanitario</code> de <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[11px] text-slate-200">sanitario.php</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lotes.length > 1 && onSelectLot && (
            <select
              value={activeLot.id}
              onChange={(e) => onSelectLot(e.target.value)}
              aria-label="Seleccionar lote activo"
              className="rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-[#4ed7ff]"
            >
              {lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.codigo} · {l.raza}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setModalState({ mode: 'create', data: { fecha: todayISO(), tipo: 'vacuna' } })}
            className="flex items-center gap-1.5 rounded-xl bg-[#4ed7ff] px-4 py-2 text-xs font-bold text-[#05202d] transition hover:bg-[#82e4ff]"
          >
            <Plus size={15} />
            Añadir actividad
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

      {/* 1. CALENDARIO DE VACUNACIÓN Y EVENTOS */}
      <section className={`${cardSurface} overflow-hidden p-5 sm:p-6`}>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4ed7ff]/12 text-[#4ed7ff]">
              <CalendarDays size={18} />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Calendario de vacunación</h2>
              <p className="text-[11px] text-slate-400">
                Haz clic en una casilla vacía para agregar o en una pastilla para editar y marcar estado.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-[#54e5b1]" />
              Aplicada ({summary.aplicadas})
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4ed7ff]" />
              Programada ({summary.programadas})
            </span>
            <button
              type="button"
              onClick={handleLoadReferenceTemplate}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#ffcf5a]/35 bg-[#ffcf5a]/10 px-3 py-1.5 font-semibold text-[#ffcf5a] transition hover:bg-[#ffcf5a]/20"
              title="Carga actividades referenciales broiler (Marek, Newcastle, Gumboro) basadas en la fecha de ingreso del lote"
            >
              <Sparkles size={12} />
              Cargar plantilla ref.
            </button>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="min-w-[820px] overflow-hidden rounded-2xl border border-slate-800/90 bg-[#081220]/70">
            {/* Cabecera de días */}
            <div className="grid grid-cols-7 border-b border-slate-800/90 bg-[#0d1a2e]/90">
              {DAY_COLUMNS.map((col) => {
                const isCurrent = col.id === currentColId;
                const refDate = formatShortDate(addDaysISO(activeLot.fechaIngreso, col.targetDay));
                return (
                  <div
                    key={col.id}
                    className={`border-r border-slate-800/80 px-2.5 py-2.5 text-center last:border-r-0 ${
                      isCurrent ? 'bg-[#54e5b1]/10' : ''
                    }`}
                  >
                    <p className={`font-display text-xs font-bold ${isCurrent ? 'text-[#54e5b1]' : 'text-white'}`}>
                      {col.label}
                      {isCurrent && <span className="ml-1.5 rounded bg-[#54e5b1]/20 px-1 py-0.5 font-mono text-[9px]">HOY</span>}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                      {col.rangeLabel} · {refDate}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Filas por ENUM: vacuna / medicacion / observacion */}
            {(['vacuna', 'medicacion', 'observacion']).map((tipoKey) => {
              const meta = TIPO_META[tipoKey];
              const RowIcon = meta.icon;
              return (
                <div
                  key={tipoKey}
                  className="grid grid-cols-7 border-b border-slate-800/75 last:border-b-0"
                >
                  {DAY_COLUMNS.map((col) => {
                    const cellItems = lotRecords.filter((r) => r.tipo === tipoKey && r.columnId === col.id);
                    const isCurrent = col.id === currentColId;
                    return (
                      <div
                        key={col.id}
                        className={`group relative flex min-h-[78px] flex-col gap-1.5 border-r border-slate-800/70 p-2 last:border-r-0 ${
                          isCurrent ? 'bg-[#54e5b1]/[0.04]' : ''
                        }`}
                      >
                        {cellItems.length > 0 ? (
                          cellItems.map((item) => {
                            const done = item.estadoVisual === 'aplicada';
                            return (
                              <div
                                key={item.id}
                                className={`rounded-xl border p-1.5 text-left transition ${
                                  done
                                    ? 'border-[#54e5b1]/35 bg-[#54e5b1]/10'
                                    : tipoKey === 'observacion'
                                      ? 'border-[#ffcf5a]/35 bg-[#ffcf5a]/10'
                                      : 'border-[#4ed7ff]/35 bg-[#4ed7ff]/10'
                                }`}
                              >
                                <div className="flex items-start gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleEstado(item.id)}
                                    title={done ? 'Marcar como programada' : 'Marcar como aplicada'}
                                    className={`mt-0.5 shrink-0 transition hover:scale-110 ${
                                      done ? 'text-[#54e5b1]' : tipoKey === 'observacion' ? 'text-[#ffcf5a]' : 'text-[#4ed7ff]'
                                    }`}
                                  >
                                    {done ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setModalState({ mode: 'edit', data: item })}
                                    className="min-w-0 flex-1 text-left focus:outline-none"
                                  >
                                    <p className="truncate text-[11px] font-semibold text-white">
                                      {item.producto}
                                    </p>
                                    <p className="mt-0.5 truncate font-mono text-[9px] text-slate-400">
                                      D{item.edadDia} · {item.via}
                                    </p>
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                mode: 'create',
                                data: {
                                  fecha: addDaysISO(activeLot.fechaIngreso, col.targetDay),
                                  tipo: tipoKey,
                                },
                              })
                            }
                            title={`Añadir ${meta.label.toLowerCase()} en ${col.label}`}
                            className="flex h-full min-h-[60px] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-transparent text-[10px] text-slate-600 opacity-50 transition hover:border-slate-700 hover:bg-white/[0.02] hover:text-slate-300 hover:opacity-100"
                          >
                            <RowIcon size={12} />
                            <span className="hidden group-hover:inline">+ {meta.label}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-3 flex items-start gap-2 text-[11px] text-slate-500">
          <Info size={13} className="mt-0.5 shrink-0 text-slate-400" />
          <span>
            Filas organizadas por los 3 valores <code className="font-mono">ENUM</code> del profesor (Vacuna, Medicación, Observación). La plantilla referencial es orientativa: valida esquema, cepas y dosis con un médico veterinario.
          </span>
        </p>
      </section>

      {/* 2. BIOSEGURIDAD Y PROTOCOLO (3 tarjetas horizontales) */}
      <section className={`${cardSurface} p-5 sm:p-6`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#54e5b1]/12 text-[#54e5b1]">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Bioseguridad y control</h2>
              <p className="text-[11px] text-slate-400">
                Verificación operativa del lote ({summary.checksDone}/3 completados) · control visual complementario
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 font-mono text-[10px]">
            <span className={`rounded-full border px-2.5 py-1 font-semibold ${TIPO_META.vacuna.badge}`}>
              {summary.vacunasCount} vacunas
            </span>
            <span className={`rounded-full border px-2.5 py-1 font-semibold ${TIPO_META.medicacion.badge}`}>
              {summary.medicacionesCount} medicación
            </span>
            <span className={`rounded-full border px-2.5 py-1 font-semibold ${TIPO_META.observacion.badge}`}>
              {summary.observacionesCount} obs.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {BIOSECURITY_CHECKS.map((chk) => {
            const done = Boolean(lotChecks[chk.id]);
            return (
              <button
                key={chk.id}
                type="button"
                onClick={() => handleToggleCheck(chk.id)}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  done
                    ? 'border-[#54e5b1]/45 bg-[#54e5b1]/10 hover:bg-[#54e5b1]/15'
                    : 'border-slate-800 bg-[#081220]/90 hover:border-slate-600'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                    done
                      ? 'border-[#54e5b1]/50 bg-[#54e5b1]/20 text-[#54e5b1]'
                      : 'border-slate-700 bg-[#0d1a2e] text-slate-500'
                  }`}
                >
                  <CheckCircle2 size={18} />
                </span>
                <div className="min-w-0">
                  <p className={`text-sm font-bold ${done ? 'text-[#c9ffea]' : 'text-white'}`}>
                    {chk.title}
                  </p>
                  <p className="mt-0.5 text-xs italic text-slate-400">{chk.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. BLOQUE INFERIOR: RESUMEN (izq) + NOTAS (der) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
        {/* Resumen sanitario */}
        <article className={`${cardSurface} flex flex-col justify-between p-5 sm:p-6`}>
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardList size={17} className="text-[#4ed7ff]" />
                <h2 className="font-display text-lg font-bold text-white">Resumen sanitario</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTable((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-1.5 text-xs font-semibold text-[#4ed7ff] transition hover:border-[#4ed7ff]/50"
              >
                {showTable ? 'Ocultar tabla' : `Ver tabla (${lotRecords.length})`}
                <ExternalLink size={12} />
              </button>
            </div>

            <div className="divide-y divide-slate-800/80">
              <div className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Última vacuna</p>
                  <p className="truncate font-semibold text-white">
                    {summary.lastVac ? `${summary.lastVac.producto} · ${summary.lastVac.via}` : 'Sin vacunas registradas'}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-[#54e5b1]">
                  {summary.lastVac ? `${summary.lastVac.fecha} (D${summary.lastVac.edadDia})` : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Última medicación</p>
                  <p className="truncate font-semibold text-white">
                    {summary.lastMed ? `${summary.lastMed.producto} · ${summary.lastMed.dosis || '—'}` : 'Sin medicaciones registradas'}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-[#4ed7ff]">
                  {summary.lastMed ? `${summary.lastMed.fecha} (D${summary.lastMed.edadDia})` : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Próxima programada</p>
                  <p className="truncate font-semibold text-white">
                    {summary.nextPending ? summary.nextPending.producto : 'Todo al día / sin pendientes'}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-[#ffcf5a]">
                  {summary.nextPending ? `${summary.nextPending.fecha} (D${summary.nextPending.edadDia})` : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
              <UserCheck size={12} className="text-[#54e5b1]" />
              Último operador: {store.lastUser}
            </span>
            <div className="flex items-center gap-2">
              {copyToast && <span className="font-mono text-[10px] text-[#54e5b1]">{copyToast}</span>}
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#081220] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-slate-500"
              >
                <Copy size={12} />
                Copiar SQL
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={lotRecords.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#081220] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-slate-500 disabled:opacity-40"
              >
                <Download size={12} />
                CSV
              </button>
            </div>
          </div>
        </article>

        {/* Notas sanitarias */}
        <article className={`${cardSurface} flex flex-col justify-between p-5 sm:p-6`}>
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white">Notas sanitarias</h2>
              {noteStatus && <span className="font-mono text-[10px] text-[#54e5b1]">{noteStatus}</span>}
            </div>
            <textarea
              rows={5}
              value={lotNote}
              onChange={(e) => handleNoteChange(e.target.value)}
              placeholder="Anota síntomas observados, reacción post-vacuna, cambios de agua o indicaciones del veterinario..."
              className="w-full resize-none rounded-2xl border border-slate-800 bg-[#081220]/90 p-3.5 text-xs leading-relaxed text-slate-200 outline-none focus:border-[#4ed7ff]"
            />
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={handleConvertNoteToObs}
              disabled={!lotNote.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#ffcf5a]/40 bg-[#ffcf5a]/10 px-3.5 py-2 text-xs font-semibold text-[#ffcf5a] transition hover:bg-[#ffcf5a]/20 disabled:opacity-40"
            >
              <Plus size={13} />
              Registrar como observación
            </button>
          </div>
        </article>
      </section>

      {/* 4. TABLA COMPLETA (equivalente directo a sanitario.php) + BITÁCORA */}
      {showTable && (
        <section className={`${cardSurface} p-5 sm:p-6`}>
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Registros de `plan_sanitario` ({filteredRecords.length})
              </h2>
              <p className="text-[11px] text-slate-400">
                Vista tabular completa con las columnas exactas del proyecto del profesor y acciones de edición/borrado.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'vacuna', 'medicacion', 'observacion']).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTypeFilter(f)}
                  className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    typeFilter === f
                      ? 'border-[#4ed7ff]/50 bg-[#13263e] text-[#4ed7ff]'
                      : 'border-slate-800 bg-[#081220] text-slate-400 hover:text-white'
                  }`}
                >
                  {f === 'ALL' ? 'Todos' : TIPO_META[f].label}
                </button>
              ))}
              <label className="relative">
                <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar producto o vía..."
                  className="w-44 rounded-xl border border-slate-700/80 bg-[#081220] py-1.5 pl-8 pr-2.5 text-xs text-white outline-none focus:border-[#4ed7ff]"
                />
              </label>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#081220]/70">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#0d1a2e] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3.5 py-3">Fecha</th>
                  <th className="px-3 py-3">Edad</th>
                  <th className="px-3 py-3">Tipo</th>
                  <th className="px-3 py-3">Producto</th>
                  <th className="px-3 py-3">Dosis</th>
                  <th className="px-3 py-3">Vía</th>
                  <th className="px-3 py-3">Observaciones</th>
                  <th className="px-3 py-3">Usuario</th>
                  <th className="px-3 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      No hay registros sanitarios con el filtro actual. Usa <strong>Añadir actividad</strong> o <strong>Cargar plantilla ref.</strong>
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((r) => {
                    const meta = TIPO_META[r.tipo] || TIPO_META.observacion;
                    const done = r.estadoVisual === 'aplicada';
                    return (
                      <tr key={r.id} className="transition hover:bg-white/[0.02]">
                        <td className="whitespace-nowrap px-3.5 py-3 font-mono text-slate-200">{r.fecha}</td>
                        <td className="whitespace-nowrap px-3 py-3 font-mono text-[#54e5b1]">D{r.edadDia}</td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.pill}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-semibold text-white">{r.producto}</td>
                        <td className="px-3 py-3 text-slate-300">{r.dosis || '—'}</td>
                        <td className="px-3 py-3 text-slate-300">{r.via || '—'}</td>
                        <td className="max-w-[200px] truncate px-3 py-3 text-slate-400" title={r.observaciones}>
                          {r.observaciones || '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-400">{r.usuario || '—'}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleEstado(r.id)}
                              title={done ? 'Marcar programada' : 'Marcar aplicada'}
                              className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                                done
                                  ? 'border-[#54e5b1]/40 bg-[#54e5b1]/10 text-[#54e5b1]'
                                  : 'border-[#4ed7ff]/40 bg-[#4ed7ff]/10 text-[#4ed7ff]'
                              }`}
                            >
                              {done ? 'Aplicada' : 'Prog.'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalState({ mode: 'edit', data: r })}
                              aria-label={`Editar ${r.producto}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition hover:border-[#ffcf5a]/50 hover:text-[#ffcf5a]"
                            >
                              <Edit3 size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(r.id)}
                              aria-label={`Eliminar ${r.producto}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 text-slate-400 transition hover:border-[#ff5c6c]/50 hover:text-[#ff8a96]"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {lotAudit.length > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-800/80 bg-[#081220]/60 p-4">
              <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Bitácora de trazabilidad local (últimos movimientos)
              </p>
              <div className="space-y-1.5 text-[11px]">
                {lotAudit.map((entry) => (
                  <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
                    <span>
                      <strong className="font-mono text-[#4ed7ff]">[{entry.action}]</strong> {entry.detail}{' '}
                      <span className="text-slate-500">· {entry.usuario}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {new Date(entry.ts).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* MODAL CREAR / EDITAR */}
      {modalState && (
        <SanitaryFormModal
          mode={modalState.mode}
          activeLot={activeLot}
          initialData={modalState.data}
          defaultUser={store.lastUser}
          onClose={() => setModalState(null)}
          onSave={handleSaveRecord}
          onDelete={handleDeleteRecord}
        />
      )}
    </div>
  );
}