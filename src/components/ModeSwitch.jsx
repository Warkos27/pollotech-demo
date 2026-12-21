import { Cpu, FlaskConical } from 'lucide-react';

export default function ModeSwitch({ mode, onChange, connection, hasRealData }) {
  const isSim = mode === 'simulador';

  const dotColor =
    connection === 'connected' && hasRealData
      ? 'bg-[#54e5b1] shadow-[0_0_8px_#54e5b1]'
      : connection === 'connected'
        ? 'bg-[#ffcf5a]'
        : connection === 'connecting'
          ? 'animate-pulse bg-[#ffcf5a]'
          : 'bg-rose-400';

  return (
    <div
      role="group"
      aria-label="Selector de fuente de datos"
      className="inline-flex items-center rounded-xl border border-white/[.10] bg-[#0b1526] p-1 shadow-inner"
    >
      <button
        type="button"
        onClick={() => onChange('real')}
        aria-pressed={!isSim}
        className={[
          'flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200',
          !isSim
            ? 'border border-[#54e5b1]/40 bg-[#54e5b1]/15 text-[#54e5b1] shadow-[0_0_18px_rgba(84,229,177,0.16)]'
            : 'border border-transparent text-slate-400 hover:text-slate-200',
        ].join(' ')}
      >
        <span className={`h-2 w-2 rounded-full ${dotColor}`} />
        <Cpu size={14} />
        <span>REAL · ESP32</span>
      </button>

      <button
        type="button"
        onClick={() => onChange('simulador')}
        aria-pressed={isSim}
        className={[
          'flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200',
          isSim
            ? 'border border-[#4ed7ff]/40 bg-[#4ed7ff]/15 text-[#4ed7ff] shadow-[0_0_18px_rgba(78,215,255,0.18)]'
            : 'border border-transparent text-slate-400 hover:text-slate-200',
        ].join(' ')}
      >
        <FlaskConical size={14} />
        <span>SIMULADOR</span>
      </button>
    </div>
  );
}