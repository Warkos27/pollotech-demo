import { useState } from 'react';
import {
  Bell, Clock, Cpu, Database, FileDown, FlaskConical, Layers,
  LayoutDashboard, Pin, PinOff, Settings, ShieldAlert, Syringe, TrendingUp, X
} from 'lucide-react';
import PolloTechLogo from './PolloTechLogo';

const NAV_GROUPS = [
  {
    title: 'Monitoreo',
    items: [
      { id: 'tablero', label: 'Tablero en vivo', icon: LayoutDashboard },
      { id: 'historial', label: 'Historial (InfluxDB)', icon: TrendingUp },
      { id: 'alarmas', label: 'Alarmas y reglas', icon: Bell },
      { id: 'dispositivos', label: 'Nodos ESP32', icon: Cpu },
      { id: 'lotes', label: 'Gestión de lotes', icon: Layers }, 
      { id: 'sanitario', label: 'Plan sanitario', icon: Syringe },
      { id: 'reportes', label: 'Reportes y exportación', icon: FileDown },
    ],
  },
  {
    title: 'Control y pruebas',
    items: [
      { id: 'actuadores', label: 'Actuadores y relés', icon: ShieldAlert },
      { id: 'simulador', label: 'Banco de simulación', icon: FlaskConical },
      { id: 'eventos', label: 'Bitácora local', icon: Clock },
    ],
  },
  {
    title: 'Sistema',
    items: [
      { id: 'broker', label: 'Broker e InfluxDB', icon: Database },
      { id: 'config', label: 'Configuración', icon: Settings },
    ],
  },
];

export default function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  pinned,
  onTogglePin,
}) {
  const [hovered, setHovered] = useState(false);
  const expanded = pinned || hovered;
  const isOpen = expanded || mobileOpen;

  const handleSelect = (id) => {
    onSelect(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={[
          'fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-white/[.08] bg-[#0a1324]/95 backdrop-blur-md',
          'transition-[width,transform] duration-300 ease-out overflow-hidden',
          mobileOpen ? 'w-[268px] translate-x-0 shadow-2xl' : 'w-[268px] -translate-x-full',
          'lg:translate-x-0',
          expanded ? 'lg:w-[268px] lg:shadow-[12px_0_40px_rgba(0,0,0,0.45)]' : 'lg:w-[72px]',
        ].join(' ')}
      >
        {/* Cabecera del riel con logo POLLOTECH animado */}
        <div className="flex h-[78px] shrink-0 items-center justify-between border-b border-white/[.07] px-4">
          <div className="flex min-w-0 items-center gap-3">
            <PolloTechLogo size={40} active={isOpen} />
            <div
              className={`min-w-0 whitespace-nowrap transition-all duration-300 ${
                isOpen
                  ? 'translate-x-0 opacity-100'
                  : 'lg:pointer-events-none lg:-translate-x-1 lg:opacity-0'
              }`}
            >
              <p className="font-display text-[15px] font-bold tracking-[0.09em] text-white leading-none">
                POLLO<span className="bg-gradient-to-r from-[#ffe600] to-[#f59e0b] bg-clip-text text-transparent">TECH</span>
              </p>
              <span
                aria-hidden="true"
                className={`mt-1 block h-[2px] origin-left rounded-full bg-gradient-to-r from-[#ffe600] via-[#f59e0b] to-transparent transition-transform duration-500 ease-out ${
                  isOpen ? 'scale-x-100' : 'scale-x-0'
                }`}
              />
              <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.22em] text-slate-400">
                Sistema IoT
              </p>
            </div>
          </div>

          {/* Botón fijar (solo desktop expandido) */}
          <button
            type="button"
            onClick={onTogglePin}
            title={pinned ? 'Desfijar menú (modo hover)' : 'Fijar menú abierto'}
            className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:border-[#ffe600]/40 hover:text-[#ffe600] lg:flex ${
              expanded ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {pinned ? <PinOff size={14} /> : <Pin size={14} />}
          </button>

          {/* Botón X (solo móvil) */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:text-white lg:hidden"
          >
            <X size={16} />
          </button>
        </div>

        {/* Navegación */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="mb-6 last:mb-0">
              <p
                className={`mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500 whitespace-nowrap transition-opacity duration-200 ${
                  isOpen ? 'opacity-100' : 'lg:opacity-0'
                }`}
              >
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        title={!expanded ? item.label : undefined}
                        className={[
                          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap',
                          active
                            ? 'border border-[#ffe600]/30 bg-[#ffe600]/10 text-[#ffe600]'
                            : 'border border-transparent text-slate-400 hover:bg-white/[.05] hover:text-white',
                        ].join(' ')}
                      >
                        <Icon size={18} className="shrink-0" />
                        <span
                          className={`transition-opacity duration-200 ${
                            isOpen ? 'opacity-100' : 'lg:pointer-events-none lg:opacity-0'
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Pie del riel */}
        <div className="shrink-0 border-t border-white/[.07] px-4 py-3">
          <div className="flex items-center gap-3 overflow-hidden whitespace-nowrap text-[11px] text-slate-500">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#ffe600] shadow-[0_0_8px_rgba(255,230,0,0.6)]" />
            <span
              className={`transition-opacity duration-200 ${
                isOpen ? 'opacity-100' : 'lg:pointer-events-none lg:opacity-0'
              }`}
            >
              {pinned ? 'Menú fijado' : 'Auto-ocultar activo'}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}