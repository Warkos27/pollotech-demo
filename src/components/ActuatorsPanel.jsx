import {
  AlertTriangle, CheckCircle2, Droplets, Fan, Flame,
  ShieldAlert, Thermometer, Wheat, Wrench, Zap
} from 'lucide-react';

function MiniStatusChip({ icon: Icon, label, sublabel, active, fault, tone }) {
  const styles = fault
    ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
    : active
      ? tone === 'orange'
        ? 'border-orange-500/40 bg-orange-500/15 text-orange-300'
        : tone === 'amber'
          ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
          : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
      : 'border-white/[.08] bg-[#0b1526] text-slate-400';

  return (
    <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${styles}`}>
      <Icon size={15} className={`shrink-0 ${active && !fault && label === 'Ventiladores' ? 'animate-spin-slow' : ''}`} />
      <span className="truncate font-semibold">{label}</span>
      {sublabel && (
        <span className="ml-auto text-[10px] font-bold uppercase tracking-wider opacity-80">
          {sublabel}
        </span>
      )}
    </div>
  );
}

function ModePill({ mode, onToggle, disabled }) {
  const isAuto = mode === 'auto';
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      title={isAuto ? 'Control automático activo (clic para pasar a manual)' : 'Modo manual (clic para volver a automático)'}
      className={`rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${
        isAuto
          ? 'border-[#54e5b1]/35 bg-[#54e5b1]/15 text-[#54e5b1] hover:bg-[#54e5b1]/25'
          : 'border-amber-400/35 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25'
      }`}
    >
      {isAuto ? 'AUTO' : 'MAN'}
    </button>
  );
}

function ToggleSwitch({ checked, onClick, activeClass, disabled = false, label }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={checked}
      disabled={disabled}
      onClick={onClick}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        checked ? activeClass : 'bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function ActuatorsPanel({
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
}) {
  const activeFanCount =
    (actuators.fan1 && !actuators.fan1Fault ? 1 : 0) +
    (actuators.fan2 && !actuators.fan2Fault ? 1 : 0);
  const anyFanFault = actuators.fan1Fault || actuators.fan2Fault;

  const waterPct =
    hasWater && Number.isFinite(waterCm)
      ? Math.round((Math.max(0, Math.min(waterMaxCm, waterCm)) / waterMaxCm) * 100)
      : null;
  const waterFull = waterPct !== null && waterPct >= 95;

  const unitCfg = foodUnits[foodUnit] || foodUnits.g;
  const foodDisplay = hasData
    ? `${unitCfg.format(telemetry.alimento * unitCfg.factor)} ${unitCfg.label}`
    : '—';
  const foodMinDisplay = `${unitCfg.format(foodConfig.minKg * unitCfg.factor)} ${unitCfg.label}`;
  const foodTargetDisplay = `${unitCfg.format(foodConfig.refillHighKg * unitCfg.factor)} ${unitCfg.label}`;
  const foodFull = hasData && telemetry.alimento >= foodConfig.refillHighKg + 0.005;

  const heaterTargetOff = rangos.temperatura[0] + 1;

  return (
    <section className="mt-5 rounded-2xl border border-white/[.08] bg-[#101b2d]/65 p-5 shadow-xl">
      {/* Encabezado */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[.18em] text-slate-400">
            Panel de Acción · Actuadores
          </p>
          <h2 className="mt-0.5 text-base font-medium text-white">Control de Lote</h2>
        </div>

        <span
          className={`inline-flex w-fit items-center rounded-lg border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.14em] ${
            isSim
              ? 'border-[#4ed7ff]/30 bg-[#4ed7ff]/10 text-[#4ed7ff]'
              : 'border-[#54e5b1]/30 bg-[#54e5b1]/10 text-[#54e5b1]'
          }`}
        >
          {isSim ? 'Órdenes solo simuladas' : 'Órdenes enviadas al ESP32'}
        </span>
      </div>

      {/* Resumen compacto de los 4 actuadores */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <MiniStatusChip
          icon={Fan}
          label="Ventiladores"
          sublabel={anyFanFault ? 'FALLA' : `${activeFanCount}/2`}
          active={activeFanCount > 0}
          fault={anyFanFault}
          tone="cyan"
        />
        <MiniStatusChip
          icon={Flame}
          label="Calefacción"
          sublabel={actuators.calefactor ? 'ON' : 'OFF'}
          active={actuators.calefactor}
          fault={false}
          tone="orange"
        />
        <MiniStatusChip
          icon={Droplets}
          label="Agua"
          sublabel={actuators.bomba ? 'ON' : 'OFF'}
          active={actuators.bomba}
          fault={false}
          tone="cyan"
        />
        <MiniStatusChip
          icon={Wheat}
          label="Tolva"
          sublabel={actuators.tolvaAbierta ? '90°' : '0°'}
          active={actuators.tolvaAbierta}
          fault={false}
          tone="amber"
        />
      </div>

      {/* Alertas dinámicas de redundancia, calor excesivo, NH3 o CO2 */}
      {fanEval.alerts.length > 0 && (
        <div className="mt-4 space-y-2">
          {fanEval.alerts.map((al) => {
            const isCrit = al.level === 'critical';
            const isWarn = al.level === 'warn';
            return (
              <div
                key={al.id}
                role="alert"
                className={`flex flex-wrap items-start gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                  isCrit
                    ? 'border-rose-500/45 bg-rose-500/15 text-rose-100'
                    : isWarn
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
                      : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-100'
                }`}
              >
                {isCrit ? (
                  <ShieldAlert size={16} className="mt-0.5 shrink-0 text-rose-400 animate-pulse" />
                ) : (
                  <AlertTriangle size={16} className={`mt-0.5 shrink-0 ${isWarn ? 'text-amber-400' : 'text-cyan-400'}`} />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{al.title}</p>
                  {al.detail && <p className="mt-0.5 text-[11px] opacity-85">{al.detail}</p>}
                </div>
                {actuators.fanMode === 'manual' && (isCrit || isWarn) && (
                  <button
                    type="button"
                    onClick={onToggleFanMode}
                    className="shrink-0 rounded-lg border border-white/20 bg-black/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
                  >
                    Pasar a AUTO
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tarjeta principal: Doble ventilación redundante (V1 + V2) */}
      <div className="mt-4 rounded-xl border border-white/[.07] bg-black/20 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                anyFanFault
                  ? 'bg-rose-500/20 text-rose-400'
                  : activeFanCount > 0
                    ? 'bg-cyan-500/20 text-cyan-400'
                    : 'bg-slate-800 text-slate-500'
              }`}
            >
              <Fan size={20} className={activeFanCount > 0 ? 'animate-spin-slow' : ''} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold tracking-wide text-white">
                  VENTILADORES (REDUNDANCIA V1 + V2)
                </h3>
                <ModePill mode={actuators.fanMode} onToggle={onToggleFanMode} />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {fanEval.summary}
              </p>
            </div>
          </div>

          <div className="text-right text-[10px] uppercase tracking-[.12em] text-slate-500">
            <p>
              Etapa 1: &gt;{rangos.temperatura[1]}°C · &gt;{rangos.amoniaco[1]} ppm NH₃
            </p>
            <p className="mt-0.5 text-slate-400">
              Etapa 2 (2 oblig.): ≥{rangos.temperatura[1] + 2}°C · ≥{rangos.amoniaco[1] + 5} ppm · ≥{rangos.calidad_aire[1] + 150} CO₂
            </p>
          </div>
        </div>

        {/* Sub-tarjetas V1 y V2 */}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[1, 2].map((num) => {
            const isOn = num === 1 ? actuators.fan1 : actuators.fan2;
            const isFault = num === 1 ? actuators.fan1Fault : actuators.fan2Fault;
            const running = isOn && !isFault;
            const otherFault = num === 1 ? actuators.fan2Fault : actuators.fan1Fault;
            const roleLabel =
              isFault
                ? 'Dañado / sin respuesta'
                : running && otherFault
                  ? 'Respaldo obligatorio activo'
                  : running && activeFanCount === 2
                    ? 'Etapa 2 · máxima extracción'
                    : running
                      ? num === 1
                        ? 'Etapa 1 · principal activo'
                        : 'Etapa 1 · apoyo activo'
                      : num === 1
                        ? 'Principal en espera'
                        : 'Respaldo en espera';

            return (
              <div
                key={num}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                  isFault
                    ? 'border-rose-500/45 bg-rose-500/10'
                    : running
                      ? 'border-cyan-500/35 bg-cyan-500/10'
                      : 'border-white/[.06] bg-[#0b1526]/70'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      isFault
                        ? 'bg-rose-500/20 text-rose-400'
                        : running
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isFault ? (
                      <AlertTriangle size={17} className="animate-pulse" />
                    ) : (
                      <Fan size={17} className={running ? 'animate-spin-slow' : ''} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold tracking-wide text-white">
                        VENTILADOR {num}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          isFault
                            ? 'border border-rose-500/40 bg-rose-500/20 text-rose-300'
                            : running
                              ? 'border border-cyan-400/35 bg-cyan-400/15 text-cyan-300'
                              : 'border border-slate-600/40 bg-slate-700/30 text-slate-400'
                        }`}
                      >
                        {isFault ? 'FALLA' : running ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className={`mt-0.5 truncate text-[11px] ${isFault ? 'text-rose-200/90' : 'text-slate-400'}`}>
                      {roleLabel}
                    </p>
                  </div>
                </div>

                <ToggleSwitch
                  checked={running}
                  disabled={isFault}
                  onClick={() => onToggleFan(num)}
                  activeClass="bg-cyan-500"
                  label={`Alternar ventilador ${num}`}
                />
              </div>
            );
          })}
        </div>

        {/* Banco rápido de pruebas de fallas y pico térmico (solo en SIMULADOR) */}
        {isSim && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[.06] pt-3">
            <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[.14em] text-[#4ed7ff]">
              <Wrench size={12} />
              Probar lógica:
            </span>
            <button
              type="button"
              onClick={() => onToggleFanFault(1)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                actuators.fan1Fault
                  ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                  : 'border-white/10 bg-white/[.04] text-slate-300 hover:border-rose-400/40 hover:text-rose-200'
              }`}
            >
              {actuators.fan1Fault ? 'Reparar V1' : 'Simular falla V1'}
            </button>
            <button
              type="button"
              onClick={() => onToggleFanFault(2)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                actuators.fan2Fault
                  ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                  : 'border-white/10 bg-white/[.04] text-slate-300 hover:border-rose-400/40 hover:text-rose-200'
              }`}
            >
              {actuators.fan2Fault ? 'Reparar V2' : 'Simular falla V2'}
            </button>
            <button
              type="button"
              onClick={onTriggerHeatSpike}
              className="flex items-center gap-1 rounded-lg border border-orange-500/35 bg-orange-500/15 px-2.5 py-1 text-[11px] font-semibold text-orange-200 transition hover:bg-orange-500/25"
            >
              <Zap size={12} />
              Pico calor / NH₃
            </button>
            {(actuators.fan1Fault || actuators.fan2Fault || actuators.fanMode === 'manual') && (
              <button
                type="button"
                onClick={onResetFanTest}
                className="ml-auto flex items-center gap-1 rounded-lg border border-[#54e5b1]/35 bg-[#54e5b1]/10 px-2.5 py-1 text-[11px] font-semibold text-[#54e5b1] transition hover:bg-[#54e5b1]/20"
              >
                <CheckCircle2 size={12} />
                Normalizar
              </button>
            )}
          </div>
        )}
      </div>

      {/* Segunda fila: Calefacción, Agua (Minibomba) y Tolva (Servo MG996R) */}
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {/* CALEFACCIÓN */}
        <div
          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
            actuators.calefactor
              ? 'border-orange-500/35 bg-orange-500/10'
              : 'border-white/[.06] bg-black/20'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  actuators.calefactor
                    ? 'bg-orange-500/20 text-orange-400'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                <Thermometer size={20} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold tracking-wide text-white">CALEFACCIÓN</h3>
                  <ModePill mode={actuators.heatMode} onToggle={onToggleHeatMode} />
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">Foco térmico 12V · campana</p>
              </div>
            </div>
            <ToggleSwitch
              checked={actuators.calefactor}
              onClick={onToggleCalefactor}
              activeClass="bg-orange-500"
              label="Alternar calefacción"
            />
          </div>
          <div className="flex items-center justify-between border-t border-white/[.06] pt-2.5 text-[11px]">
            <span className="text-slate-500">
              ON &lt;{rangos.temperatura[0]}°C · OFF ≥{heaterTargetOff}°C
            </span>
            <span className={`font-semibold ${actuators.calefactor ? 'text-orange-300' : 'text-slate-400'}`}>
              {actuators.calefactor ? 'Calentando' : 'En espera'}
            </span>
          </div>
        </div>

        {/* AGUA (MINIBOMBA + HC-SR04) */}
        <div
          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
            actuators.bomba
              ? 'border-sky-500/35 bg-sky-500/10'
              : 'border-white/[.06] bg-black/20'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  actuators.bomba
                    ? 'bg-sky-500/20 text-sky-400'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                <Droplets size={20} className={actuators.bomba ? 'animate-pulse' : ''} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold tracking-wide text-white">AGUA</h3>
                  <ModePill mode={actuators.bombaMode} onToggle={onToggleBombaMode} />
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">Minibomba · sensor HC-SR04</p>
              </div>
            </div>
            <ToggleSwitch
              checked={actuators.bomba}
              disabled={!actuators.bomba && waterFull}
              onClick={onToggleBomba}
              activeClass="bg-sky-500"
              label="Alternar bomba de agua"
            />
          </div>
          <div className="flex items-center justify-between border-t border-white/[.06] pt-2.5 text-[11px]">
            <span className="text-slate-500">
              ON &lt;{waterMinAlertPct}% · OFF ≥{waterStopPct}%
            </span>
            <span className={`font-semibold ${actuators.bomba ? 'text-sky-300' : waterFull ? 'text-emerald-300' : 'text-slate-400'}`}>
              {actuators.bomba
                ? `Llenando (${waterPct ?? '—'}%)`
                : waterPct === null
                  ? 'Sin lectura'
                  : waterFull
                    ? `Lleno (${waterPct}%)`
                    : `Nivel ${waterPct}%`}
            </span>
          </div>
        </div>

        {/* TOLVA / COMIDA (SERVOMOTOR MG996R + HX711) */}
        <div
          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
            actuators.tolvaAbierta
              ? 'border-amber-500/35 bg-amber-500/10'
              : 'border-white/[.06] bg-black/20'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  actuators.tolvaAbierta
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                <Wheat size={20} className={actuators.tolvaAbierta ? 'animate-pulse' : ''} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold tracking-wide text-white">TOLVA</h3>
                  <ModePill mode={actuators.tolvaMode} onToggle={onToggleTolvaMode} />
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">Servo MG996R · celda HX711</p>
              </div>
            </div>
            <ToggleSwitch
              checked={actuators.tolvaAbierta}
              disabled={!actuators.tolvaAbierta && foodFull}
              onClick={onToggleTolva}
              activeClass="bg-amber-500"
              label="Abrir o cerrar tolva de alimento"
            />
          </div>
          <div className="flex items-center justify-between border-t border-white/[.06] pt-2.5 text-[11px]">
            <span className="text-slate-500">
              ON ≤{foodMinDisplay} · OFF {foodTargetDisplay}
            </span>
            <span className={`font-semibold ${actuators.tolvaAbierta ? 'text-amber-300' : 'text-slate-400'}`}>
              {actuators.tolvaAbierta ? `Abierta 90° · ${foodDisplay}` : `Cerrada 0° · ${foodDisplay}`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}