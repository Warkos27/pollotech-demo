import { useState } from 'react';
import {
  Bird, Calendar, Check, Layers, Pencil, Plus, Scale, Trash2, X
} from 'lucide-react';
import {
  LINEAS_GENETICAS,
  calcularDiasEdad,
  fechaHaceDiasISO,
  formatearPeso,
  normalizarCodigoLote,
  pesoObjetivoPorDia,
  semanaDesdeDias,
  validarCodigoLote,
} from '../data/lotes';

// Si solo usarás 3 semanas, deja [1, 2, 3].
const SEMANAS = [1, 2, 3, 4];
const AVES_VIEW_KEY = 'pollotech_vista_aves_v1';

// Semáforo orientativo para % de mortalidad acumulada
function getEstiloMortalidad(pct) {
  if (pct === null) return { text: 'text-slate-400', bar: 'bg-slate-600' };
  if (pct <= 3) return { text: 'text-[#54e5b1]', bar: 'bg-[#54e5b1]' };
  if (pct <= 5) return { text: 'text-[#ffcf5a]', bar: 'bg-[#ffcf5a]' };
  return { text: 'text-rose-400', bar: 'bg-rose-500' };
}

/** Selector superior de lote por código único */
export function LotSelector({ lotes, activeLot, onSelectLot, onCreateClick, onEditClick }) {
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-[#ffe600]/25 bg-[#ffe600]/[0.07] px-3 py-1.5">
      <Layers size={15} className="shrink-0 text-[#ffe600]" />
      <div className="min-w-0">
        <p className="text-[9px] uppercase tracking-[.16em] text-[#ffe600]/70 leading-none">
          Lote activo
        </p>
        <select
          aria-label="Seleccionar lote por código único"
          value={activeLot?.id ?? ''}
          onChange={(e) => onSelectLot(e.target.value)}
          className="cursor-pointer bg-transparent pr-1 font-display text-xs font-semibold text-white focus:outline-none"
        >
          {lotes.map((l) => (
            <option key={l.id} value={l.id} className="bg-[#080f1c] text-white">
              {l.codigo} · {l.linea}
            </option>
          ))}
        </select>
      </div>

      <div className="ml-1 flex items-center gap-1 border-l border-white/10 pl-2">
        <button
          type="button"
          onClick={onEditClick}
          title="Editar lote activo"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <Pencil size={13} />
        </button>
        <button
          type="button"
          onClick={onCreateClick}
          title="Crear nuevo lote único"
          className="flex h-7 items-center gap-1 rounded-lg border border-[#ffe600]/35 bg-[#ffe600]/15 px-2 text-[11px] font-semibold text-[#ffe600] transition hover:bg-[#ffe600]/25"
        >
          <Plus size={13} />
          <span className="hidden sm:inline">Nuevo</span>
        </button>
      </div>
    </div>
  );
}

/** Franja horizontal de resumen del lote + Aves (# vivas / % mortalidad) + Semana */
export function LotSummaryBar({
  lot,
  semanaActual,
  onChangeSemana,
  rangos,
  onEditClick,
}) {
  const [vistaAves, setVistaAves] = useState(() => {
    try {
      return localStorage.getItem(AVES_VIEW_KEY) === 'porcentaje' ? 'porcentaje' : 'cantidad';
    } catch {
      return 'cantidad';
    }
  });

  const cambiarVistaAves = (modo) => {
    setVistaAves(modo);
    try {
      localStorage.setItem(AVES_VIEW_KEY, modo);
    } catch {
      // Sin acceso a localStorage
    }
  };

  const dias = calcularDiasEdad(lot.fechaIngreso);
  const peso = pesoObjetivoPorDia(lot.linea, dias);
  const semanaAuto = semanaDesdeDias(dias);
  const esSemanaManual = semanaActual !== semanaAuto;

  // Compatibilidad con lotes ya guardados en localStorage que no tengan "bajas"
  const avesIniciales = Number.isFinite(lot.aves) && lot.aves >= 0 ? lot.aves : null;
  const bajas =
    Number.isFinite(lot.bajas) && lot.bajas >= 0
      ? Math.min(lot.bajas, avesIniciales ?? lot.bajas)
      : 0;
  const avesVivas = avesIniciales !== null ? Math.max(0, avesIniciales - bajas) : null;

  const pctMortalidad =
    avesIniciales !== null && avesIniciales > 0 ? (bajas / avesIniciales) * 100 : null;
  const pctSupervivencia = pctMortalidad !== null ? 100 - pctMortalidad : null;

  const estiloMort = getEstiloMortalidad(pctMortalidad);
  const mostrarPct = vistaAves === 'porcentaje';

  return (
    <section
      aria-label="Resumen del lote activo"
      className="relative overflow-hidden rounded-2xl border border-white/[.09] bg-[#101b2d]/85 px-5 py-4 shadow-xl backdrop-blur-sm"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#ffe600]/70 via-[#4ed7ff]/40 to-[#54e5b1]/60" />

      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        {/* Bloque de datos del lote (5 columnas en escritorio) */}
        <div className="grid flex-1 grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3 xl:grid-cols-5 xl:gap-x-0 xl:divide-x xl:divide-white/[.08]">
          {/* Lote */}
          <div className="min-w-0 xl:pr-4">
            <p className="text-[11px] font-medium uppercase tracking-[.12em] text-slate-400">
              Lote
            </p>
            <button
              type="button"
              onClick={onEditClick}
              title="Editar código, aves o bajas"
              className="group mt-1 flex items-center gap-1.5 text-left"
            >
              <span className="font-display text-lg font-bold tracking-tight text-white transition group-hover:text-[#ffe600]">
                {lot.codigo}
              </span>
              <Pencil size={12} className="text-slate-600 opacity-0 transition group-hover:opacity-100 group-hover:text-[#ffe600]" />
            </button>
            <p className="mt-0.5 text-[11px] text-slate-500">{lot.linea}</p>
          </div>

          {/* Días de edad */}
          <div className="min-w-0 xl:px-4">
            <p className="text-[11px] font-medium uppercase tracking-[.12em] text-slate-400">
              Días de edad
            </p>
            <p className="mt-1 flex items-baseline gap-1.5 font-display text-lg font-bold text-white">
              {dias}
              <span className="text-xs font-normal text-slate-400">
                {dias === 1 ? 'día' : 'días'}
              </span>
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
              <Calendar size={11} />
              Ingreso {lot.fechaIngreso}
            </p>
          </div>

          {/* Peso objetivo */}
          <div className="min-w-0 xl:px-4">
            <p className="text-[11px] font-medium uppercase tracking-[.12em] text-slate-400">
              Peso objetivo
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-bold text-[#54e5b1]">
              <Scale size={15} className="shrink-0 opacity-80" />
              {formatearPeso(peso)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Ref. {lot.linea} (día {Math.min(dias, 56)})
            </p>
          </div>

          {/* Consigna según la semana activa */}
          <div className="min-w-0 xl:px-4">
            <p className="text-[11px] font-medium uppercase tracking-[.12em] text-slate-400">
              Consigna activa
            </p>
            <p className="mt-1 font-display text-lg font-bold text-[#4ed7ff]">
              {rangos.temperatura[0]}–{rangos.temperatura[1]} °C
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              HR ideal {rangos.humedad[0]}–{rangos.humedad[1]} %
            </p>
          </div>

          {/* Aves vivas (#) o Mortalidad (%) */}
          <div className="min-w-0 xl:px-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-[.12em] text-slate-400">
                Aves
              </p>
              <div
                role="group"
                aria-label="Cambiar entre cantidad de aves y porcentaje de mortalidad"
                className="inline-flex shrink-0 items-center rounded-md border border-white/10 bg-[#0b1526] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => cambiarVistaAves('cantidad')}
                  aria-pressed={!mostrarPct}
                  title="Mostrar aves vivas"
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold leading-none transition ${
                    !mostrarPct
                      ? 'bg-[#ffe600]/20 text-[#ffe600]'
                      : 'text-slate-500 hover:text-slate-200'
                  }`}
                >
                  #
                </button>
                <button
                  type="button"
                  onClick={() => cambiarVistaAves('porcentaje')}
                  aria-pressed={mostrarPct}
                  title="Mostrar porcentaje de mortalidad"
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold leading-none transition ${
                    mostrarPct
                      ? 'bg-[#ffe600]/20 text-[#ffe600]'
                      : 'text-slate-500 hover:text-slate-200'
                  }`}
                >
                  %
                </button>
              </div>
            </div>

            {avesIniciales === null ? (
              <>
                <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-bold text-slate-500">
                  <Bird size={15} className="shrink-0 opacity-70" />
                  <span>—</span>
                </p>
                <button
                  type="button"
                  onClick={onEditClick}
                  className="mt-0.5 text-[11px] text-[#ffe600]/80 underline decoration-dotted transition hover:text-[#ffe600]"
                >
                  Anotar aves iniciales
                </button>
              </>
            ) : mostrarPct ? (
              <>
                <p className={`mt-1 flex items-baseline gap-1 font-display text-lg font-bold ${estiloMort.text}`}>
                  <Bird size={15} className="shrink-0 self-center opacity-80" />
                  {pctMortalidad !== null ? (
                    <>
                      <span>{pctMortalidad.toFixed(1)}%</span>
                      <span className="text-[11px] font-normal text-slate-400">mort.</span>
                    </>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {pctSupervivencia !== null
                    ? `${bajas} de ${avesIniciales.toLocaleString('es-ES')} · ${pctSupervivencia.toFixed(1)}% vivas`
                    : 'Sin aves iniciales'}
                </p>
                {pctMortalidad !== null && (
                  <div className="mt-1.5 h-1 w-full max-w-[130px] overflow-hidden rounded-full bg-white/[.08]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${estiloMort.bar}`}
                      style={{
                        width: `${Math.min(100, pctMortalidad)}%`,
                        minWidth: pctMortalidad > 0 ? '4px' : '0px',
                      }}
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="mt-1 flex items-baseline gap-1.5 font-display text-lg font-bold text-[#ffe600]">
                  <Bird size={15} className="shrink-0 self-center opacity-80" />
                  <span>{avesVivas.toLocaleString('es-ES')}</span>
                  <span className="text-xs font-normal text-slate-400">
                    {avesVivas === 1 ? 'ave' : 'aves'}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {bajas > 0
                    ? `de ${avesIniciales.toLocaleString('es-ES')} inic. · ${bajas} ${bajas === 1 ? 'baja' : 'bajas'}`
                    : `de ${avesIniciales.toLocaleString('es-ES')} inic. · sin bajas`}
                </p>
                {pctSupervivencia !== null && (
                  <div className="mt-1.5 h-1 w-full max-w-[130px] overflow-hidden rounded-full bg-white/[.08]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${estiloMort.bar}`}
                      style={{ width: `${Math.max(0, Math.min(100, pctSupervivencia))}%` }}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Bloque final: Semana 1, Semana 2, Semana 3 (+ Sem. 4) */}
        <div className="flex shrink-0 flex-col gap-1.5 border-t border-white/[.07] pt-4 xl:items-end xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.16em] text-slate-400">
            <span>Etapa semanal</span>
            {esSemanaManual ? (
              <button
                type="button"
                onClick={() => onChangeSemana(semanaAuto)}
                className="rounded border border-amber-400/35 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300 transition hover:bg-amber-400/20"
                title="Volver a la semana sugerida según los días de edad"
              >
                Manual · ir a S{semanaAuto}
              </button>
            ) : (
              <span className="rounded border border-[#54e5b1]/30 bg-[#54e5b1]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#54e5b1]">
                Auto (S{semanaAuto})
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Selector de semana de crianza"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[.08] bg-[#0b1526] p-1"
          >
            {SEMANAS.map((sem) => {
              const active = semanaActual === sem;
              const esSugerida = semanaAuto === sem;
              return (
                <button
                  key={sem}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeSemana(sem)}
                  className={[
                    'relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap',
                    active
                      ? 'border border-[#ffe600]/45 bg-[#ffe600]/15 text-[#ffe600] shadow-[0_0_16px_rgba(255,230,0,0.14)]'
                      : 'border border-transparent text-slate-400 hover:bg-white/[.05] hover:text-white',
                  ].join(' ')}
                >
                  <span>{sem <= 3 ? `Semana ${sem}` : `Sem. ${sem}`}</span>
                  {esSugerida && !active && (
                    <span
                      title="Semana correspondiente a la edad actual del lote"
                      className="h-1.5 w-1.5 rounded-full bg-[#54e5b1]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Modal para crear o editar un lote con código único, aves iniciales y bajas */
export function LotModal({
  mode, // 'create' | 'edit'
  lotes,
  initialLot,
  onClose,
  onSave,
  onDelete,
}) {
  const isEdit = mode === 'edit' && Boolean(initialLot);
  const [codigo, setCodigo] = useState(
    isEdit ? initialLot.codigo : `L-2026-${String(lotes.length + 1).padStart(2, '0')}`
  );
  const [linea, setLinea] = useState(isEdit ? initialLot.linea : LINEAS_GENETICAS[0]);
  const [fechaIngreso, setFechaIngreso] = useState(
    isEdit ? initialLot.fechaIngreso : fechaHaceDiasISO(0)
  );
  const [aves, setAves] = useState(
    isEdit && Number.isFinite(initialLot.aves) ? String(initialLot.aves) : '500'
  );
  const [bajas, setBajas] = useState(
    isEdit && Number.isFinite(initialLot.bajas) ? String(initialLot.bajas) : '0'
  );
  const [error, setError] = useState('');
  const [bajasError, setBajasError] = useState('');

  const diasPreview = calcularDiasEdad(fechaIngreso);
  const pesoPreview = pesoObjetivoPorDia(linea, diasPreview);
  const semPreview = semanaDesdeDias(diasPreview);

  const avesPreview = aves.trim() === '' ? null : Math.max(0, parseInt(aves, 10) || 0);
  const bajasPreview = bajas.trim() === '' ? 0 : Math.max(0, parseInt(bajas, 10) || 0);
  const vivasPreview = avesPreview !== null ? Math.max(0, avesPreview - bajasPreview) : null;
  const mortPreview =
    avesPreview !== null && avesPreview > 0 && bajasPreview <= avesPreview
      ? (bajasPreview / avesPreview) * 100
      : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const errCodigo = validarCodigoLote(codigo, lotes, isEdit ? initialLot.id : null);
    if (errCodigo) {
      setError(errCodigo);
      return;
    }
    if (avesPreview !== null && bajasPreview > avesPreview) {
      setBajasError('Las bajas no pueden ser mayores que las aves iniciales.');
      return;
    }
    onSave({
      id: isEdit ? initialLot.id : `lote-${Date.now()}`,
      codigo: normalizarCodigoLote(codigo),
      linea,
      fechaIngreso,
      aves: avesPreview,
      bajas: avesPreview === null ? 0 : bajasPreview,
    });
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/[.12] bg-[#0c1628] p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#ffe600]">
              Gestión de lotes
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              {isEdit ? `Editar ${initialLot.codigo}` : 'Nuevo lote personalizado'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Código único del lote
            </label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => {
                setCodigo(e.target.value.toUpperCase());
                if (error) setError('');
              }}
              placeholder="Ej. PT-2026-03"
              className={`w-full rounded-xl border bg-[#080f1c] px-3.5 py-2.5 font-display text-sm font-semibold tracking-wide text-white focus:outline-none ${
                error
                  ? 'border-rose-500/60 focus:border-rose-400'
                  : 'border-white/10 focus:border-[#ffe600]/60'
              }`}
              autoFocus
            />
            {error ? (
              <p className="mt-1.5 text-xs text-rose-400">{error}</p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-500">
                Letras, números, «-» o «_». No puede repetirse.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Línea genética
              </label>
              <select
                value={linea}
                onChange={(e) => setLinea(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080f1c] px-3 py-2.5 text-sm text-white focus:border-[#ffe600]/60 focus:outline-none"
              >
                {LINEAS_GENETICAS.map((lg) => (
                  <option key={lg} value={lg} className="bg-[#080f1c]">
                    {lg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Fecha de ingreso
              </label>
              <input
                type="date"
                value={fechaIngreso}
                max={fechaHaceDiasISO(0)}
                onChange={(e) => setFechaIngreso(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080f1c] px-3 py-2.5 text-sm text-white focus:border-[#ffe600]/60 focus:outline-none [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Aves iniciales
              </label>
              <input
                type="number"
                min="0"
                value={aves}
                onChange={(e) => {
                  setAves(e.target.value);
                  if (bajasError) setBajasError('');
                }}
                placeholder="Ej. 500"
                className="w-full rounded-xl border border-white/10 bg-[#080f1c] px-3 py-2.5 text-sm text-white focus:border-[#ffe600]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Bajas (mortalidad)
              </label>
              <input
                type="number"
                min="0"
                max={avesPreview ?? undefined}
                value={bajas}
                onChange={(e) => {
                  setBajas(e.target.value);
                  if (bajasError) setBajasError('');
                }}
                placeholder="0"
                className={`w-full rounded-xl border bg-[#080f1c] px-3 py-2.5 text-sm text-white focus:outline-none ${
                  bajasError
                    ? 'border-rose-500/60 focus:border-rose-400'
                    : 'border-white/10 focus:border-[#ffe600]/60'
                }`}
              />
            </div>
          </div>
          {bajasError && <p className="-mt-2 text-xs text-rose-400">{bajasError}</p>}

          {/* Vista previa calculada */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[.07] bg-black/25 p-3 text-center sm:grid-cols-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Edad</p>
              <p className="font-display text-sm font-bold text-white">{diasPreview} d</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Peso obj.</p>
              <p className="font-display text-sm font-bold text-[#54e5b1]">{formatearPeso(pesoPreview)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Vivas / Mort.</p>
              <p className={`font-display text-sm font-bold ${getEstiloMortalidad(mortPreview).text}`}>
                {vivasPreview === null
                  ? '—'
                  : mortPreview !== null
                    ? `${vivasPreview} (${mortPreview.toFixed(1)}%)`
                    : `${vivasPreview}`}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Etapa</p>
              <p className="font-display text-sm font-bold text-[#4ed7ff]">S{semPreview}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            {isEdit && lotes.length > 1 ? (
              <button
                type="button"
                onClick={() => onDelete(initialLot.id)}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20"
              >
                <Trash2 size={14} />
                Eliminar
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-[#ffe600] px-4 py-2.5 text-xs font-bold text-[#080f1c] transition hover:bg-[#fff066]"
              >
                <Check size={14} />
                {isEdit ? 'Guardar cambios' : 'Crear lote'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}