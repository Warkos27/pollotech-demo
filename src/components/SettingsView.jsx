import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  Download,
  Edit3,
  Gauge,
  HelpCircle,
  Info,
  Lock,
  Plus,
  Radio,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  Sliders,
  Thermometer,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import {
  APP_SETTINGS_STORAGE_KEY,
  CLIMATE_PRESETS,
  DEFAULT_APP_SETTINGS,
  DEFAULT_WEEKLY_RANGES,
  PERMISSION_DEFS,
  ROLE_META,
  hasPermission,
} from '../data/appSettings';

const TABS = [
  { id: 'usuarios', label: 'Usuarios y permisos', icon: Users },
  { id: 'crianza', label: 'Crianza e histéresis', icon: Thermometer },
  { id: 'conexion', label: 'Conexión y calibración', icon: Sliders },
  { id: 'respaldo', label: 'Respaldo y datos', icon: Database },
  { id: 'ayuda', label: 'Ayuda y guía', icon: HelpCircle },
];

const KNOWN_KEY_LABELS = {
  pollotech_settings_v1: 'Configuración, usuarios y umbrales',
  pollotech_lotes_v1: 'Lotes registrados',
  pollotech_unidad_alimento_v1: 'Unidad preferida de alimento',
  pollotech_plan_sanitario_v1: 'Plan sanitario y bioseguridad',
  pollotech_registros_diarios_v1: 'Registros diarios de lotes',
  pollotech_reportes_meta_v1: 'Datos de cliente y gastos (reportes)',
};

const VARIABLE_META = [
  { key: 'temperatura', label: 'Temperatura (°C)', step: '0.5' },
  { key: 'humedad', label: 'Humedad (%)', step: '1' },
  { key: 'amoniaco', label: 'Amoníaco NH₃ (ppm)', step: '1' },
  { key: 'calidad_aire', label: 'Calidad aire CO₂ (ppm)', step: '10' },
  { key: 'luminosidad', label: 'Luminosidad (lux)', step: '10' },
];

function estimateBytes(str) {
  try {
    return new Blob([str]).size;
  } catch {
    return String(str || '').length;
  }
}

function countItems(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return `${parsed.length} ítems`;
    if (parsed && typeof parsed === 'object') return `${Object.keys(parsed).length} claves`;
    return '1 valor';
  } catch {
    return 'texto';
  }
}

function sqlEscape(v) {
  return String(v ?? '').replace(/'/g, "''");
}

function UserFormModal({ mode, initialUser, onClose, onSave }) {
  const isEdit = mode === 'edit' && Boolean(initialUser?.id);
  const [form, setForm] = useState(() => ({
    nombre: initialUser?.nombre || '',
    usuario: initialUser?.usuario || '',
    rol: initialUser?.rol || 'operario',
    activo: initialUser?.activo ?? true,
    permisosEspeciales: { ...(initialUser?.permisosEspeciales || {}) },
  }));
  const [error, setError] = useState('');

  const handleToggleSpecial = (permKey, currentEffective) => {
    setForm((prev) => {
      const nextMap = { ...prev.permisosEspeciales };
      if (prev.rol === 'administrador') return prev;
      nextMap[permKey] = !currentEffective;
      return { ...prev, permisosEspeciales: nextMap };
    });
  };

  const handleResetSpecial = (permKey) => {
    setForm((prev) => {
      const nextMap = { ...prev.permisosEspeciales };
      delete nextMap[permKey];
      return { ...prev, permisosEspeciales: nextMap };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nombre = form.nombre.trim();
    const usuario = form.usuario.trim().toLowerCase().replace(/\s+/g, '.');
    if (!nombre) return setError('Ingresa el nombre completo o alias.');
    if (!usuario) return setError('Ingresa un nombre de usuario.');
    onSave({
      id: isEdit ? initialUser.id : `usr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nombre,
      usuario,
      rol: form.rol,
      activo: form.activo,
      permisosEspeciales: form.rol === 'administrador' ? {} : form.permisosEspeciales,
    });
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-700/60 bg-[#0b1627] shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-800/80 bg-[#0b1627]/95 px-6 py-4 backdrop-blur-md">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-[#4ed7ff]">
              usuarios.php · ENUM rol
            </p>
            <h3 className="font-display text-lg font-bold text-white">
              {isEdit ? 'Editar usuario y permisos' : 'Nuevo usuario'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 text-slate-300 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-300">
              <span>Nombre visible *</span>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
                placeholder="Ej. Carlos Mendoza"
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
              />
            </label>
            <label className="space-y-1 text-xs text-slate-300">
              <span>Usuario *</span>
              <input
                type="text"
                value={form.usuario}
                onChange={(e) => setForm((f) => ({ ...f, usuario: e.target.value }))}
                placeholder="Ej. cmendoza"
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff]"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-300">
              <span>Rol base (`ENUM`)</span>
              <select
                value={form.rol}
                onChange={(e) => setForm((f) => ({ ...f, rol: e.target.value }))}
                className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 text-xs text-white outline-none focus:border-[#4ed7ff]"
              >
                <option value="administrador">administrador (Acceso total)</option>
                <option value="tecnico">tecnico (Config y soporte)</option>
                <option value="operario">operario (Monitoreo y campo)</option>
              </select>
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, activo: !f.activo }))}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  form.activo
                    ? 'border-[#54e5b1]/45 bg-[#54e5b1]/10 text-[#54e5b1]'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                }`}
              >
                <span>Estado de cuenta</span>
                <span>{form.activo ? 'ACTIVA' : 'INACTIVA'}</span>
              </button>
            </div>
          </div>

          {form.rol !== 'administrador' ? (
            <div className="space-y-2 rounded-2xl border border-slate-800 bg-[#081220]/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Permisos especiales individuales
              </p>
              <p className="text-[11px] text-slate-500">
                Sobrescribe lo que permite el rol <strong className="text-slate-300">{form.rol}</strong> por defecto.
              </p>
              <div className="mt-2 space-y-2">
                {PERMISSION_DEFS.map((p) => {
                  const hasOverride = typeof form.permisosEspeciales[p.key] === 'boolean';
                  const baseVal = Boolean(p.roles[form.rol]);
                  const effective = hasOverride ? form.permisosEspeciales[p.key] : baseVal;
                  return (
                    <div
                      key={p.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#0b1627]/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white">
                          {p.label}{' '}
                          {hasOverride && (
                            <span className="ml-1 rounded bg-[#ffcf5a]/15 px-1.5 py-0.5 font-mono text-[9px] text-[#ffcf5a]">
                              especial
                            </span>
                          )}
                        </p>
                        <p className="truncate text-[10px] text-slate-400">{p.desc}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {hasOverride && (
                          <button
                            type="button"
                            onClick={() => handleResetSpecial(p.key)}
                            title="Volver al valor del rol"
                            className="rounded-lg border border-slate-700 px-2 py-1 text-[10px] text-slate-400 hover:text-white"
                          >
                            Base
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleSpecial(p.key, effective)}
                          className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                            effective
                              ? 'border-[#54e5b1]/45 bg-[#54e5b1]/15 text-[#54e5b1]'
                              : 'border-slate-700 bg-[#081220] text-slate-400'
                          }`}
                        >
                          {effective ? 'Permitido' : 'Bloqueado'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#ffe600]/30 bg-[#ffe600]/8 p-3 text-xs text-[#ffe600]">
              El rol <strong>administrador</strong> siempre conserva todos los permisos activos.
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-[#0c1829] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#4ed7ff] px-5 py-2 text-xs font-bold text-[#05202d] hover:bg-[#82e4ff]"
            >
              {isEdit ? 'Guardar usuario' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SettingsView({
  settings,
  onUpdateSettings,
  activeUser,
  foodUnit = 'g',
  onChangeFoodUnit,
  soundEnabled = false,
  onToggleSound,
  sidebarPinned = false,
  onTogglePinSidebar,
  connection = 'offline',
  onReconnectMqtt,
  knownStorageKeys = [],
  onBackToDashboard,
}) {
  const [activeTab, setActiveTab] = useState('usuarios');
  const [userModal, setUserModal] = useState(null);
  const [toast, setToast] = useState({ type: 'ok', text: '' });
  const [errorMsg, setErrorMsg] = useState('');

  // Draft para Crianza e histéresis
  const [crianzaDraft, setCrianzaDraft] = useState(() => ({
    climateProfile: settings.climateProfile,
    heaterHysteresisC: settings.heaterHysteresisC,
    fanTempHysteresisC: settings.fanTempHysteresisC,
    fanNh3HysteresisPpm: settings.fanNh3HysteresisPpm,
    fanCo2HysteresisPpm: settings.fanCo2HysteresisPpm,
    minResponseSec: settings.minResponseSec,
    coMaxPpm: settings.coMaxPpm,
    weeklyRanges: JSON.parse(JSON.stringify(settings.weeklyRanges || DEFAULT_WEEKLY_RANGES)),
  }));

  // Draft para Conexión y calibración
  const [connDraft, setConnDraft] = useState(() => ({
    mqttUrl: settings.mqttUrl,
    mqttTopic: settings.mqttTopic,
    maxHistory: settings.maxHistory,
    waterTankHeightCm: settings.waterTankHeightCm,
    waterMinAlertPct: settings.waterMinAlertPct,
    waterStopPct: settings.waterStopPct,
    foodMinG: settings.foodMinG,
    foodMaxG: settings.foodMaxG,
    foodRefillLowG: settings.foodRefillLowG,
    foodRefillHighG: settings.foodRefillHighG,
    pinSidebarDefault: settings.pinSidebarDefault,
  }));

  // Respaldo
  const fileInputRef = useRef(null);
  const [storageTick, setStorageTick] = useState(0);
  const [pendingImport, setPendingImport] = useState(null); // { filename, entries }
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    setCrianzaDraft({
      climateProfile: settings.climateProfile,
      heaterHysteresisC: settings.heaterHysteresisC,
      fanTempHysteresisC: settings.fanTempHysteresisC,
      fanNh3HysteresisPpm: settings.fanNh3HysteresisPpm,
      fanCo2HysteresisPpm: settings.fanCo2HysteresisPpm,
      minResponseSec: settings.minResponseSec,
      coMaxPpm: settings.coMaxPpm,
      weeklyRanges: JSON.parse(JSON.stringify(settings.weeklyRanges || DEFAULT_WEEKLY_RANGES)),
    });
    setConnDraft({
      mqttUrl: settings.mqttUrl,
      mqttTopic: settings.mqttTopic,
      maxHistory: settings.maxHistory,
      waterTankHeightCm: settings.waterTankHeightCm,
      waterMinAlertPct: settings.waterMinAlertPct,
      waterStopPct: settings.waterStopPct,
      foodMinG: settings.foodMinG,
      foodMaxG: settings.foodMaxG,
      foodRefillLowG: settings.foodRefillLowG,
      foodRefillHighG: settings.foodRefillHighG,
      pinSidebarDefault: settings.pinSidebarDefault,
    });
  }, [settings]);

  const canManageUsers = hasPermission(activeUser, 'gestionarUsuarios');
  const canEditUmbrales = hasPermission(activeUser, 'editarUmbrales');

  const notify = (text, type = 'ok') => {
    setErrorMsg('');
    setToast({ type, text });
    setTimeout(() => setToast({ type: 'ok', text: '' }), 3000);
  };

  // === Acciones de usuarios ===
  const handleSwitchActiveUser = (userId) => {
    onUpdateSettings((prev) => ({ ...prev, activeUserId: userId }));
    const target = settings.users.find((u) => u.id === userId);
    if (target) notify(`Probando panel como ${target.nombre} (${target.rol}).`);
  };

  const handleSaveUser = (userData) => {
    if (!canManageUsers) return setErrorMsg('No tienes permiso para administrar usuarios.');
    onUpdateSettings((prev) => {
      const exists = prev.users.some((u) => u.id === userData.id);
      const nextUsers = exists
        ? prev.users.map((u) => (u.id === userData.id ? userData : u))
        : [...prev.users, userData];
      return { ...prev, users: nextUsers };
    });
    setUserModal(null);
    notify(`Usuario "${userData.nombre}" guardado.`);
  };

  const handleDeleteUser = (userId) => {
    if (!canManageUsers) return;
    const target = settings.users.find((u) => u.id === userId);
    const adminsCount = settings.users.filter((u) => u.rol === 'administrador' && u.activo).length;
    if (target?.rol === 'administrador' && adminsCount <= 1) {
      return setErrorMsg('No puedes eliminar al último administrador activo.');
    }
    onUpdateSettings((prev) => {
      const nextUsers = prev.users.filter((u) => u.id !== userId);
      const nextActive = prev.activeUserId === userId ? nextUsers[0]?.id : prev.activeUserId;
      return { ...prev, users: nextUsers, activeUserId: nextActive };
    });
    notify(`Usuario eliminado.`);
  };

  const handleToggleQuickSpecial = (userId, permKey) => {
    if (!canManageUsers) return;
    onUpdateSettings((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== userId || u.rol === 'administrador') return u;
        const curr = hasPermission(u, permKey);
        return {
          ...u,
          permisosEspeciales: { ...(u.permisosEspeciales || {}), [permKey]: !curr },
        };
      }),
    }));
    notify('Permiso especial actualizado.');
  };

  const handleCopyUsersSql = async () => {
    const lines = [
      '-- Esquema compatible con tabla usuarios (pollotech.sql)',
      '-- Genera los hashes reales en PHP con password_hash($clave, PASSWORD_BCRYPT)',
      ...settings.users.map(
        (u) =>
          `INSERT INTO usuarios (nombre, usuario, password_hash, rol, activo) VALUES ('${sqlEscape(u.nombre)}', '${sqlEscape(u.usuario)}', '$2y$10$REEMPLAZAR_HASH_BCRYPT', '${sqlEscape(u.rol)}', ${u.activo ? 1 : 0});`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      notify('SQL de usuarios copiado al portapapeles.');
    } catch {
      setErrorMsg('No se pudo copiar automáticamente.');
    }
  };

  // === Acciones de crianza e histéresis ===
  const handleApplyClimatePreset = (presetKey) => {
    if (!canEditUmbrales) return;
    const preset = CLIMATE_PRESETS[presetKey];
    if (!preset) return;
    setCrianzaDraft((prev) => ({
      ...prev,
      climateProfile: presetKey,
      heaterHysteresisC: preset.heaterHysteresisC,
      fanTempHysteresisC: preset.fanTempHysteresisC,
      fanNh3HysteresisPpm: preset.fanNh3HysteresisPpm,
      fanCo2HysteresisPpm: preset.fanCo2HysteresisPpm,
      weeklyRanges: JSON.parse(JSON.stringify(preset.weeklyRanges)),
    }));
    notify(`Perfil "${preset.label}" cargado. Pulsa Guardar cambios para aplicarlo.`);
  };

  const handleRangeCellChange = (week, varKey, idx, val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return;
    setCrianzaDraft((prev) => {
      const next = JSON.parse(JSON.stringify(prev.weeklyRanges));
      next[week][varKey][idx] = num;
      return { ...prev, weeklyRanges: next };
    });
  };

  const handleSaveCrianza = () => {
    if (!canEditUmbrales) return setErrorMsg('No tienes permiso para editar umbrales.');
    for (const wk of [1, 2, 3, 4]) {
      for (const v of VARIABLE_META) {
        const [mn, mx] = crianzaDraft.weeklyRanges[wk][v.key];
        if (mn >= mx) {
          return setErrorMsg(`Semana ${wk} · ${v.label}: el mínimo (${mn}) debe ser menor que el máximo (${mx}).`);
        }
      }
    }
    onUpdateSettings((prev) => ({
      ...prev,
      climateProfile: crianzaDraft.climateProfile,
      heaterHysteresisC: Math.max(0.2, Number(crianzaDraft.heaterHysteresisC) || 1),
      fanTempHysteresisC: Math.max(0.1, Number(crianzaDraft.fanTempHysteresisC) || 0.5),
      fanNh3HysteresisPpm: Math.max(0.2, Number(crianzaDraft.fanNh3HysteresisPpm) || 1.5),
      fanCo2HysteresisPpm: Math.max(5, Number(crianzaDraft.fanCo2HysteresisPpm) || 40),
      minResponseSec: Math.max(1, Number(crianzaDraft.minResponseSec) || 5),
      coMaxPpm: Math.max(10, Number(crianzaDraft.coMaxPpm) || 50),
      weeklyRanges: JSON.parse(JSON.stringify(crianzaDraft.weeklyRanges)),
    }));
    notify('Parámetros de crianza e histéresis guardados y activos en el tablero.');
  };

  const handleCopyEsp32Json = async () => {
    const payload = {
      perfil: crianzaDraft.climateProfile,
      histeresis_calefactor_c: Number(crianzaDraft.heaterHysteresisC),
      histeresis_fan_temp_c: Number(crianzaDraft.fanTempHysteresisC),
      histeresis_fan_nh3_ppm: Number(crianzaDraft.fanNh3HysteresisPpm),
      histeresis_fan_co2_ppm: Number(crianzaDraft.fanCo2HysteresisPpm),
      retardo_min_s: Number(crianzaDraft.minResponseSec),
      co_max_ppm: Number(crianzaDraft.coMaxPpm),
      agua_altura_cm: Number(connDraft.waterTankHeightCm),
      agua_min_pct: Number(connDraft.waterMinAlertPct),
      agua_corte_pct: Number(connDraft.waterStopPct),
      tolva_min_g: Number(connDraft.foodMinG),
      tolva_max_g: Number(connDraft.foodMaxG),
      tolva_recarga_baja_g: Number(connDraft.foodRefillLowG),
      tolva_recarga_alta_g: Number(connDraft.foodRefillHighG),
      rangos_semanales: crianzaDraft.weeklyRanges,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      notify('JSON de umbrales y calibración copiado para ESP32 / MQTT.');
    } catch {
      setErrorMsg('No se pudo copiar automáticamente.');
    }
  };

  // === Acciones de conexión y calibración ===
  const handleSaveConnection = () => {
    if (!canEditUmbrales) return setErrorMsg('No tienes permiso para editar la conexión o calibración.');
    const url = connDraft.mqttUrl.trim();
    const topic = connDraft.mqttTopic.trim();
    if (!url.startsWith('ws://') && !url.startsWith('wss://')) {
      return setErrorMsg('La URL del broker para navegador debe iniciar con ws:// o wss://.');
    }
    if (!topic) return setErrorMsg('El tópico MQTT no puede quedar vacío.');

    const waterH = Number(connDraft.waterTankHeightCm);
    const wMin = Number(connDraft.waterMinAlertPct);
    const wStop = Number(connDraft.waterStopPct);
    if (!Number.isFinite(waterH) || waterH <= 0) return setErrorMsg('La altura útil del tanque debe ser mayor a 0 cm.');
    if (wMin < 0 || wStop > 100 || wMin >= wStop) {
      return setErrorMsg('El porcentaje mínimo de agua debe ser menor que el porcentaje de corte (0–100%).');
    }

    const fMin = Number(connDraft.foodMinG);
    const fMax = Number(connDraft.foodMaxG);
    const fLow = Number(connDraft.foodRefillLowG);
    const fHigh = Number(connDraft.foodRefillHighG);
    if (fMin <= 0 || fMax <= fMin) return setErrorMsg('En la tolva, el mínimo debe ser mayor a 0 g y menor al máximo.');
    if (fLow < 0 || fHigh > fMax || fLow >= fHigh) {
      return setErrorMsg('El rango de recarga automática debe estar dentro de 0 g y el máximo de tolva.');
    }

    const maxHist = Math.max(10, Math.min(120, Math.round(Number(connDraft.maxHistory) || 30)));

    onUpdateSettings((prev) => ({
      ...prev,
      mqttUrl: url,
      mqttTopic: topic,
      maxHistory: maxHist,
      waterTankHeightCm: waterH,
      waterMinAlertPct: wMin,
      waterStopPct: wStop,
      foodMinG: fMin,
      foodMaxG: fMax,
      foodRefillLowG: fLow,
      foodRefillHighG: fHigh,
      pinSidebarDefault: Boolean(connDraft.pinSidebarDefault),
    }));
    notify('Conexión MQTT y calibración guardadas. Reconectando si cambió el broker.');
  };

  // === Inventario y respaldo de localStorage ===
  const storageInventory = useMemo(() => {
    const keysSet = new Set([...Object.keys(KNOWN_KEY_LABELS), ...knownStorageKeys]);
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith('pollotech_')) keysSet.add(k);
      }
    } catch {
      // Sin acceso
    }
    return [...keysSet]
      .sort()
      .map((key) => {
        let raw = null;
        try {
          raw = localStorage.getItem(key);
        } catch {
          raw = null;
        }
        return {
          key,
          label: KNOWN_KEY_LABELS[key] || 'Módulo PolloTech',
          exists: raw !== null,
          bytes: raw !== null ? estimateBytes(raw) : 0,
          summary: raw !== null ? countItems(raw) : 'vacío',
        };
      });
  }, [knownStorageKeys, storageTick]);

  const totalStorageKb = (storageInventory.reduce((s, x) => s + x.bytes, 0) / 1024).toFixed(1);

  const handleExportBackup = () => {
    const data = {};
    storageInventory.forEach((item) => {
      if (item.exists) {
        try {
          data[item.key] = localStorage.getItem(item.key);
        } catch {
          // ignore
        }
      }
    });
    const backup = {
      app: 'PolloTech IoT',
      version: 1,
      exportedAt: new Date().toISOString(),
      keysCount: Object.keys(data).length,
      data,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pollotech_respaldo_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Respaldo JSON descargado (${backup.keysCount} claves).`);
  };

  const handlePickImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const payload = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      const entries = Object.entries(payload).filter(
        ([k, v]) => (k.startsWith('pollotech_') || knownStorageKeys.includes(k)) && v !== undefined
      );
      if (entries.length === 0) {
        return setErrorMsg('El archivo no contiene claves válidas de PolloTech.');
      }
      setPendingImport({ filename: file.name, entries });
    } catch {
      setErrorMsg('Archivo JSON inválido o dañado.');
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    try {
      pendingImport.entries.forEach(([k, v]) => {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      });
      setPendingImport(null);
      setStorageTick((t) => t + 1);
      window.location.reload();
    } catch {
      setErrorMsg('No se pudo restaurar el respaldo en localStorage.');
    }
  };

  const handleResetSettingsOnly = () => {
    if (!canEditUmbrales) return setErrorMsg('No tienes permiso para restaurar la configuración.');
    onUpdateSettings(() => JSON.parse(JSON.stringify(DEFAULT_APP_SETTINGS)));
    setStorageTick((t) => t + 1);
    notify('Ajustes y usuarios restaurados a valores base (lotes y reportes intactos).');
  };

  const handleClearAllData = () => {
    if (!canManageUsers) return setErrorMsg('Solo un administrador puede borrar todos los datos locales.');
    storageInventory.forEach((item) => {
      try {
        localStorage.removeItem(item.key);
      } catch {
        // ignore
      }
    });
    setConfirmClearAll(false);
    setStorageTick((t) => t + 1);
    window.location.reload();
  };

  const cardSurface =
    'rounded-3xl border border-slate-700/45 bg-gradient-to-b from-[#0f1e34]/95 to-[#0a1526]/95 shadow-[0_12px_34px_-14px_rgba(2,6,23,0.7)]';

  const roleMeta = ROLE_META[activeUser?.rol] || ROLE_META.operario;

  return (
    <div className="space-y-5 py-7">
      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-xs font-medium uppercase tracking-[.18em] text-[#ffe600]">
            <Shield size={13} />
            Configuración · configuracion.php + usuarios.php
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Configuración del sistema
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Administra usuarios y permisos (`administrador`, `tecnico`, `operario`), rangos semanales, histéresis, conexión MQTT, calibración de sensores, respaldos y ayuda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${roleMeta.badge}`}>
            <span className={`h-2 w-2 rounded-full ${roleMeta.dot}`} />
            {activeUser?.nombre} · {roleMeta.short}
          </span>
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

      {/* AVISOS */}
      {toast.text && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#54e5b1]/35 bg-[#54e5b1]/10 px-4 py-3 text-xs font-semibold text-[#54e5b1]">
          <CheckCircle2 size={15} />
          {toast.text}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300">
          <span className="flex items-center gap-2">
            <ShieldAlert size={15} />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg('')} className="text-rose-200 hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {/* NAVEGACIÓN POR 5 SUB-PESTAÑAS */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold transition ${
                active
                  ? 'border-[#ffe600]/45 bg-[#ffe600]/12 text-[#ffe600]'
                  : 'border-slate-700/70 bg-[#0b1627]/80 text-slate-400 hover:border-slate-600 hover:text-white'
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ================== SUB-PESTAÑA 1: USUARIOS Y PERMISOS ================== */}
      {activeTab === 'usuarios' && (
        <div className="space-y-5">
          {/* Selector de rol en vivo (siempre habilitado para pruebas) */}
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <UserCheck size={17} className="text-[#ffe600]" />
                  <h2 className="font-display text-lg font-bold text-white">Probar permisos en vivo</h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Cambia de cuenta para comprobar qué bloquea <code className="font-mono text-[#54e5b1]">puede()</code> en actuadores, lotes, simulador, reportes y configuración.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {settings.users.map((u) => {
                  const rm = ROLE_META[u.rol] || ROLE_META.operario;
                  const active = u.id === activeUser?.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleSwitchActiveUser(u.id)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? `${rm.badge} ring-1 ring-white/25`
                          : 'border-slate-800 bg-[#081220] text-slate-400 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${rm.dot} ${!u.activo ? 'opacity-30' : ''}`} />
                      {u.nombre}
                      {!u.activo && <span className="font-mono text-[9px] text-rose-400">(inactiva)</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-4 flex items-start gap-2 rounded-xl border border-slate-800 bg-[#081220]/70 p-3 text-[11px] leading-relaxed text-slate-400">
              <Info size={14} className="mt-0.5 shrink-0 text-[#4ed7ff]" />
              <span>
                <strong>Nota de seguridad:</strong> en el proyecto PHP del profesor las contraseñas se cifran con <strong>bcrypt</strong> en servidor. En esta versión React con <code className="font-mono">localStorage</code> este módulo simula los roles y permisos para operar y probar la interfaz; no sustituye una autenticación real con backend.
              </span>
            </p>
          </section>

          {/* Lista de usuarios */}
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Cuentas registradas ({settings.users.length})</h2>
                <p className="text-[11px] text-slate-400">
                  {canManageUsers
                    ? 'Crea cuentas o activa permisos especiales individuales con un clic.'
                    : 'Solo el rol administrador puede editar o eliminar usuarios.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyUsersSql}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#081220] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                >
                  <Copy size={13} />
                  Copiar SQL
                </button>
                <button
                  type="button"
                  disabled={!canManageUsers}
                  onClick={() => setUserModal({ mode: 'create' })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4ed7ff] px-4 py-2 text-xs font-bold text-[#05202d] transition hover:bg-[#82e4ff] disabled:opacity-40"
                >
                  <Plus size={14} />
                  Nuevo usuario
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#081220]/70">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0d1a2e] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-3 py-3">Rol (`ENUM`)</th>
                    <th className="px-3 py-3">Estado</th>
                    <th className="px-3 py-3">Permisos especiales rápidos</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {settings.users.map((u) => {
                    const rm = ROLE_META[u.rol] || ROLE_META.operario;
                    return (
                      <tr key={u.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-white">{u.nombre}</p>
                          <p className="font-mono text-[10px] text-slate-500">@{u.usuario}</p>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${rm.badge}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${rm.dot}`} />
                            {u.rol}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                              u.activo
                                ? 'border-[#54e5b1]/35 bg-[#54e5b1]/10 text-[#54e5b1]'
                                : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                            }`}
                          >
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {u.rol === 'administrador' ? (
                            <span className="font-mono text-[10px] text-slate-500">Acceso total inherente</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { k: 'forzarManual', lbl: 'Manual' },
                                { k: 'exportarReportes', lbl: 'PDF/CSV' },
                                { k: 'usarSimulador', lbl: 'Simulador' },
                              ].map((chip) => {
                                const allowed = hasPermission(u, chip.k);
                                return (
                                  <button
                                    key={chip.k}
                                    type="button"
                                    disabled={!canManageUsers}
                                    onClick={() => handleToggleQuickSpecial(u.id, chip.k)}
                                    title={allowed ? 'Permitido (clic para bloquear)' : 'Bloqueado (clic para habilitar)'}
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[10px] font-semibold transition disabled:opacity-60 ${
                                      allowed
                                        ? 'border-[#54e5b1]/40 bg-[#54e5b1]/12 text-[#54e5b1]'
                                        : 'border-slate-800 bg-[#0b1627] text-slate-500 hover:border-slate-600'
                                    }`}
                                  >
                                    {allowed ? <Check size={10} /> : <Lock size={10} />}
                                    {chip.lbl}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!canManageUsers}
                              onClick={() => setUserModal({ mode: 'edit', user: u })}
                              aria-label={`Editar ${u.nombre}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-[#ffcf5a]/50 hover:text-[#ffcf5a] disabled:opacity-40"
                            >
                              <Edit3 size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={!canManageUsers}
                              onClick={() => handleDeleteUser(u.id)}
                              aria-label={`Eliminar ${u.nombre}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 text-slate-400 hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-40"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Matriz de permisos base (funciones.php) */}
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <h2 className="mb-3 font-display text-lg font-bold text-white">
              Matriz base `PERMISOS` (modelo de `funciones.php`)
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#081220]/70">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0d1a2e] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Permiso</th>
                    <th className="px-3 py-3 text-center">Administrador</th>
                    <th className="px-3 py-3 text-center">Técnico</th>
                    <th className="px-3 py-3 text-center">Operario</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {PERMISSION_DEFS.map((p) => (
                    <tr key={p.key} className="even:bg-white/[0.015]">
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-white">{p.label}</p>
                        <p className="text-[10px] text-slate-400">{p.desc}</p>
                      </td>
                      {(['administrador', 'tecnico', 'operario']).map((rol) => (
                        <td key={rol} className="px-3 py-2.5 text-center">
                          {p.roles[rol] ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#54e5b1]/15 text-[#54e5b1]">
                              <Check size={13} />
                            </span>
                          ) : (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-800/80 text-slate-500">
                              <X size={12} />
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ================== SUB-PESTAÑA 2: CRIANZA E HISTÉRESIS ================== */}
      {activeTab === 'crianza' && (
        <div className="space-y-5">
          {!canEditUmbrales && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#ffcf5a]/35 bg-[#ffcf5a]/10 px-4 py-3 text-xs text-[#ffcf5a]">
              <Lock size={14} />
              Modo solo lectura: tu rol ({activeUser?.rol}) no tiene permiso <strong>editarUmbrales</strong>.
            </div>
          )}

          {/* Perfiles climáticos + unidad global */}
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Perfil climático y unidad global</h2>
                <p className="text-xs text-slate-400">
                  Carga rangos base editables para las semanas 1–4. Se refleja al instante en Tablero, Actuadores, Alarmas y Reportes.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Unidad alimento:</span>
                <div className="inline-flex rounded-xl border border-slate-700/80 bg-[#081220] p-0.5">
                  {(['g', 'kg', 'lb']).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => onChangeFoodUnit?.(u)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        foodUnit === u ? 'bg-[#f59e0b]/25 text-[#fbbf24]' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {Object.entries(CLIMATE_PRESETS).map(([key, preset]) => {
                const active = crianzaDraft.climateProfile === key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!canEditUmbrales}
                    onClick={() => handleApplyClimatePreset(key)}
                    className={`rounded-2xl border p-4 text-left transition disabled:opacity-60 ${
                      active
                        ? 'border-[#54e5b1]/50 bg-[#54e5b1]/10'
                        : 'border-slate-800 bg-[#081220]/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-white">{preset.label}</p>
                      {active && <span className="rounded bg-[#54e5b1]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#54e5b1]">Activo</span>}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Histéresis y retardo (tabla umbrales de configuracion.php) */}
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <h2 className="mb-1 font-display text-lg font-bold text-white">Histéresis y tiempos de respuesta</h2>
            <p className="mb-4 text-xs text-slate-400">
              Evita que el foco calefactor y los ventiladores se enciendan y apaguen repetidamente cerca del límite.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                { key: 'heaterHysteresisC', label: 'Histéresis calefacción (°C)', hint: 'Apaga foco al subir mín + este valor', step: '0.1' },
                { key: 'fanTempHysteresisC', label: 'Histéresis ventilación temp (°C)', hint: 'Mantiene V1 bajo el máx', step: '0.1' },
                { key: 'fanNh3HysteresisPpm', label: 'Histéresis ventilación NH₃ (ppm)', hint: 'Mantiene V1 bajo límite NH₃', step: '0.5' },
                { key: 'fanCo2HysteresisPpm', label: 'Histéresis ventilación CO₂ (ppm)', hint: 'Mantiene V1 bajo límite CO₂', step: '5' },
                { key: 'minResponseSec', label: 'Retardo mínimo ESP32 (s)', hint: 'Referencia para exportar JSON', step: '1' },
                { key: 'coMaxPpm', label: 'Límite CO futuro (ppm)', hint: 'Reservado si agregas sensor CO', step: '5' },
              ].map((f) => (
                <label key={f.key} className="space-y-1 rounded-2xl border border-slate-800/80 bg-[#081220]/70 p-3.5 text-xs text-slate-300">
                  <span className="font-semibold text-white">{f.label}</span>
                  <input
                    type="number"
                    step={f.step}
                    disabled={!canEditUmbrales}
                    value={crianzaDraft[f.key]}
                    onChange={(e) => setCrianzaDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700/80 bg-[#0b1627] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                  />
                  <span className="block text-[10px] text-slate-500">{f.hint}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Rangos semanales (Semanas 1 a 4) */}
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Rangos por semana (`rangosSemanales`)</h2>
                <p className="text-xs text-slate-400">Edita los valores mínimos y máximos de cada etapa broiler.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyEsp32Json}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#081220] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                >
                  <Copy size={13} />
                  Copiar JSON ESP32
                </button>
                <button
                  type="button"
                  disabled={!canEditUmbrales}
                  onClick={() => handleApplyClimatePreset('estandar')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#081220] px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-40"
                >
                  <RotateCcw size={13} />
                  Restaurar base
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#081220]/70">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0d1a2e] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Variable</th>
                    {[1, 2, 3, 4].map((wk) => (
                      <th key={wk} className="px-3 py-3 text-center">Semana {wk} (Mín / Máx)</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {VARIABLE_META.map((v) => (
                    <tr key={v.key}>
                      <td className="px-4 py-3 font-semibold text-white">{v.label}</td>
                      {[1, 2, 3, 4].map((wk) => {
                        const pair = crianzaDraft.weeklyRanges[wk]?.[v.key] || [0, 0];
                        return (
                          <td key={wk} className="px-2 py-2.5">
                            <div className="flex items-center justify-center gap-1.5">
                              <input
                                type="number"
                                step={v.step}
                                disabled={!canEditUmbrales}
                                value={pair[0]}
                                onChange={(e) => handleRangeCellChange(wk, v.key, 0, e.target.value)}
                                className="w-16 rounded-lg border border-slate-700 bg-[#0b1627] px-2 py-1 text-center font-mono text-[11px] text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                              />
                              <span className="text-slate-600">–</span>
                              <input
                                type="number"
                                step={v.step}
                                disabled={!canEditUmbrales}
                                value={pair[1]}
                                onChange={(e) => handleRangeCellChange(wk, v.key, 1, e.target.value)}
                                className="w-16 rounded-lg border border-slate-700 bg-[#0b1627] px-2 py-1 text-center font-mono text-[11px] text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                              />
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={!canEditUmbrales}
                onClick={handleSaveCrianza}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4ed7ff] px-5 py-2.5 text-xs font-bold text-[#05202d] hover:bg-[#82e4ff] disabled:opacity-40"
              >
                <Save size={14} />
                Guardar cambios de crianza
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ================== SUB-PESTAÑA 3: CONEXIÓN Y CALIBRACIÓN ================== */}
      {activeTab === 'conexion' && (
        <div className="space-y-5">
          {!canEditUmbrales && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#ffcf5a]/35 bg-[#ffcf5a]/10 px-4 py-3 text-xs text-[#ffcf5a]">
              <Lock size={14} />
              Modo solo lectura: tu rol ({activeUser?.rol}) no tiene permiso <strong>editarUmbrales</strong>.
            </div>
          )}

          {/* Broker MQTT */}
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4ed7ff]/12 text-[#4ed7ff]">
                  <Wifi size={18} />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">Broker MQTT y telemetría</h2>
                  <p className="text-xs text-slate-400">Estado actual: <strong className="text-white">{connection}</strong></p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onReconnectMqtt?.()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#081220] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#4ed7ff]/50"
              >
                <Radio size={13} />
                Reconectar ahora
              </button>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <div className="space-y-2">
                <label className="block space-y-1 text-xs text-slate-300">
                  <span>URL WebSocket del broker</span>
                  <input
                    type="text"
                    disabled={!canEditUmbrales}
                    value={connDraft.mqttUrl}
                    onChange={(e) => setConnDraft((d) => ({ ...d, mqttUrl: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={!canEditUmbrales}
                    onClick={() => setConnDraft((d) => ({ ...d, mqttUrl: 'ws://localhost:9001' }))}
                    className="rounded-lg border border-slate-800 bg-[#081220] px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-slate-600 disabled:opacity-50"
                  >
                    Mosquitto local (:9001)
                  </button>
                  <button
                    type="button"
                    disabled={!canEditUmbrales}
                    onClick={() => setConnDraft((d) => ({ ...d, mqttUrl: 'ws://broker.hivemq.com:8000/mqtt' }))}
                    className="rounded-lg border border-slate-800 bg-[#081220] px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-slate-600 disabled:opacity-50"
                  >
                    HiveMQ público (:8000)
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Tópico de telemetría</span>
                  <input
                    type="text"
                    disabled={!canEditUmbrales}
                    value={connDraft.mqttTopic}
                    onChange={(e) => setConnDraft((d) => ({ ...d, mqttTopic: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                  />
                </label>
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Puntos en gráfica</span>
                  <input
                    type="number"
                    min="10"
                    max="120"
                    disabled={!canEditUmbrales}
                    value={connDraft.maxHistory}
                    onChange={(e) => setConnDraft((d) => ({ ...d, maxHistory: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Calibración física agua y tolva */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className={`${cardSurface} p-5 sm:p-6`}>
              <div className="mb-4 flex items-center gap-2">
                <Gauge size={17} className="text-[#4ed7ff]" />
                <h2 className="font-display text-lg font-bold text-white">Tanque de agua (`HC-SR04`)</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Altura útil (cm)</span>
                  <input
                    type="number"
                    step="0.5"
                    disabled={!canEditUmbrales}
                    value={connDraft.waterTankHeightCm}
                    onChange={(e) => setConnDraft((d) => ({ ...d, waterTankHeightCm: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                  />
                </label>
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Alerta mín. (%)</span>
                  <input
                    type="number"
                    disabled={!canEditUmbrales}
                    value={connDraft.waterMinAlertPct}
                    onChange={(e) => setConnDraft((d) => ({ ...d, waterMinAlertPct: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                  />
                </label>
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Corte bomba (%)</span>
                  <input
                    type="number"
                    disabled={!canEditUmbrales}
                    value={connDraft.waterStopPct}
                    onChange={(e) => setConnDraft((d) => ({ ...d, waterStopPct: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#4ed7ff] disabled:opacity-60"
                  />
                </label>
              </div>
            </section>

            <section className={`${cardSurface} p-5 sm:p-6`}>
              <div className="mb-4 flex items-center gap-2">
                <Cpu size={17} className="text-[#f59e0b]" />
                <h2 className="font-display text-lg font-bold text-white">Tolva alimento (`HX711` + `MG996R`)</h2>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Mín. (g)</span>
                  <input
                    type="number"
                    disabled={!canEditUmbrales}
                    value={connDraft.foodMinG}
                    onChange={(e) => setConnDraft((d) => ({ ...d, foodMinG: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#f59e0b] disabled:opacity-60"
                  />
                </label>
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Máx. (g)</span>
                  <input
                    type="number"
                    disabled={!canEditUmbrales}
                    value={connDraft.foodMaxG}
                    onChange={(e) => setConnDraft((d) => ({ ...d, foodMaxG: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#f59e0b] disabled:opacity-60"
                  />
                </label>
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Recarga desde (g)</span>
                  <input
                    type="number"
                    disabled={!canEditUmbrales}
                    value={connDraft.foodRefillLowG}
                    onChange={(e) => setConnDraft((d) => ({ ...d, foodRefillLowG: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#f59e0b] disabled:opacity-60"
                  />
                </label>
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Corta en (g)</span>
                  <input
                    type="number"
                    disabled={!canEditUmbrales}
                    value={connDraft.foodRefillHighG}
                    onChange={(e) => setConnDraft((d) => ({ ...d, foodRefillHighG: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#081220] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#f59e0b] disabled:opacity-60"
                  />
                </label>
              </div>
            </section>
          </div>

          {/* Preferencias de interfaz */}
          <section className={`${cardSurface} flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6`}>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = !connDraft.pinSidebarDefault;
                  setConnDraft((d) => ({ ...d, pinSidebarDefault: next }));
                  if (Boolean(sidebarPinned) !== next) onTogglePinSidebar?.();
                }}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  sidebarPinned
                    ? 'border-[#ffe600]/45 bg-[#ffe600]/12 text-[#ffe600]'
                    : 'border-slate-700 bg-[#081220] text-slate-300 hover:text-white'
                }`}
              >
                Menú lateral fijado: {sidebarPinned ? 'SÍ' : 'NO'}
              </button>

              <button
                type="button"
                onClick={() => onToggleSound?.()}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  soundEnabled
                    ? 'border-[#54e5b1]/45 bg-[#54e5b1]/12 text-[#54e5b1]'
                    : 'border-slate-700 bg-[#081220] text-slate-300 hover:text-white'
                }`}
              >
                {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                Sonido de alarmas: {soundEnabled ? 'ACTIVO' : 'SILENCIO'}
              </button>
            </div>

            <button
              type="button"
              disabled={!canEditUmbrales}
              onClick={handleSaveConnection}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4ed7ff] px-5 py-2.5 text-xs font-bold text-[#05202d] hover:bg-[#82e4ff] disabled:opacity-40"
            >
              <Save size={14} />
              Guardar conexión y calibración
            </button>
          </section>
        </div>
      )}

      {/* ================== SUB-PESTAÑA 4: RESPALDO Y DATOS LOCALES ================== */}
      {activeTab === 'respaldo' && (
        <div className="space-y-5">
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Respaldo completo (`localStorage`)</h2>
                <p className="text-xs text-slate-400">
                  Exporta un archivo <code className="font-mono">.json</code> antes de cambiar de navegador o llevar PolloTech a otra PC. Uso actual: <strong className="text-white">{totalStorageKb} KB</strong>.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handlePickImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#081220] px-4 py-2 text-xs font-semibold text-white hover:border-[#4ed7ff]/50"
                >
                  <Upload size={14} className="text-[#4ed7ff]" />
                  Importar JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#54e5b1] px-4 py-2 text-xs font-bold text-[#052019] hover:bg-[#7bf0c4]"
                >
                  <Download size={14} />
                  Exportar respaldo
                </button>
              </div>
            </div>

            {pendingImport && (
              <div className="mb-4 rounded-2xl border border-[#ffcf5a]/45 bg-[#ffcf5a]/10 p-4 text-xs">
                <p className="font-bold text-[#ffcf5a]">
                  Confirmar restauración: {pendingImport.filename} ({pendingImport.entries.length} claves)
                </p>
                <p className="mt-1 text-slate-300">
                  Se sobrescribirán las claves coincidentes y la página se recargará para aplicar los datos.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="rounded-xl bg-[#ffcf5a] px-3.5 py-1.5 font-bold text-[#2b1a02]"
                  >
                    Restaurar y recargar
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="rounded-xl border border-slate-700 px-3 py-1.5 text-slate-300"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#081220]/70">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0d1a2e] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Clave</th>
                    <th className="px-3 py-3">Módulo</th>
                    <th className="px-3 py-3">Contenido</th>
                    <th className="px-4 py-3 text-right">Tamaño</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {storageInventory.map((item) => (
                    <tr key={item.key}>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#4ed7ff]">{item.key}</td>
                      <td className="px-3 py-2.5 text-slate-200">{item.label}</td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-400">{item.summary}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-300">
                        {(item.bytes / 1024).toFixed(2)} KB
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`${cardSurface} flex flex-wrap items-center justify-between gap-4 border-rose-500/25 p-5 sm:p-6`}>
            <div>
              <h3 className="font-display text-base font-bold text-white">Restauración y limpieza</h3>
              <p className="text-xs text-slate-400">
                Puedes restaurar solo <code className="font-mono">{APP_SETTINGS_STORAGE_KEY}</code> o limpiar todos los módulos guardados.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!canEditUmbrales}
                onClick={handleResetSettingsOnly}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ffcf5a]/40 bg-[#ffcf5a]/10 px-3.5 py-2 text-xs font-semibold text-[#ffcf5a] disabled:opacity-40"
              >
                <RotateCcw size={13} />
                Restaurar solo ajustes
              </button>

              {confirmClearAll ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearAllData}
                    className="rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white"
                  >
                    Confirmar borrado total
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canManageUsers}
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 disabled:opacity-40"
                >
                  <Trash2 size={13} />
                  Borrar datos locales
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ================== SUB-PESTAÑA 5: AYUDA Y GUÍA RÁPIDA ================== */}
      {activeTab === 'ayuda' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center gap-2">
              <BookOpen size={17} className="text-[#54e5b1]" />
              <h2 className="font-display text-lg font-bold text-white">Flujo recomendado de operación</h2>
            </div>
            <ol className="space-y-2.5 text-xs leading-relaxed text-slate-300">
              <li><strong className="text-white">1. Gestión de lotes:</strong> crea o selecciona el lote activo para fijar su fecha de ingreso y semana broiler.</li>
              <li><strong className="text-white">2. Fuente de datos:</strong> verifica el punto verde de MQTT (<code className="font-mono text-[#4ed7ff]">REAL</code>) o cambia a <code className="font-mono text-[#4ed7ff]">SIMULADOR</code> para pruebas aisladas.</li>
              <li><strong className="text-white">3. Tablero en vivo:</strong> revisa temperatura, humedad, CO₂, NH₃, luminosidad, alimento y tanque de agua (<code className="font-mono">HC-SR04</code>).</li>
              <li><strong className="text-white">4. Alarmas y actuadores:</strong> reconoce alertas, verifica redundancia V1/V2 y mantén los relés en <code className="font-mono">AUTO</code> salvo mantenimiento.</li>
              <li><strong className="text-white">5. Plan sanitario:</strong> registra vacunas, medicación y observaciones (equivalente a <code className="font-mono">sanitario.php</code>).</li>
              <li><strong className="text-white">6. Reportes y exportación:</strong> ingresa cliente y gastos de agua, luz y comida para descargar el PDF bancario o CSV.</li>
            </ol>
          </section>

          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center gap-2">
              <Info size={17} className="text-[#4ed7ff]" />
              <h2 className="font-display text-lg font-bold text-white">Conceptos rápidos</h2>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-300">
              <div className="rounded-xl border border-slate-800 bg-[#081220]/70 p-3">
                <p className="font-semibold text-white">¿Qué es la histéresis?</p>
                <p className="mt-0.5 text-slate-400">
                  Margen entre encender y apagar un actuador. Ejemplo: si la mínima es 28 °C y la histéresis es 1.0 °C, el foco enciende bajo 28 °C y se apaga recién al alcanzar 29 °C para no parpadear.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#081220]/70 p-3">
                <p className="font-semibold text-white">REAL vs SIMULADOR</p>
                <p className="mt-0.5 text-slate-400">
                  <strong className="text-[#54e5b1]">REAL</strong> lee y envía comandos al broker MQTT del ESP32. <strong className="text-[#4ed7ff]">SIM</strong> genera lecturas en memoria del navegador sin tocar hardware ni InfluxDB.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#081220]/70 p-3">
                <p className="font-semibold text-white">Roles (`administrador` / `tecnico` / `operario`)</p>
                <p className="mt-0.5 text-slate-400">
                  Replican los 3 roles de <code className="font-mono">usuarios.php</code>. Desde la sub-pestaña 1 puedes probar bloqueos y otorgar permisos especiales individuales.
                </p>
              </div>
            </div>
          </section>

          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center gap-2">
              <ShieldAlert size={17} className="text-[#ffcf5a]" />
              <h2 className="font-display text-lg font-bold text-white">Solución rápida de fallos</h2>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
              <li><strong className="text-white">No llegan lecturas del ESP32:</strong> revisa que el contenedor Mosquitto exponga WebSocket en <code className="font-mono">ws://localhost:9001</code>, que el ESP32 esté en <code className="font-mono">DonPollo_Red</code> y publique JSON en el tópico configurado.</li>
              <li><strong className="text-white">Pantalla negra tras editar un archivo:</strong> abre DevTools → Consola (`F12`) y busca <code className="font-mono">ReferenceError</code> (suele ser un <code className="font-mono">import</code> faltante en <code className="font-mono">Sidebar.jsx</code> o <code className="font-mono">App.jsx</code>).</li>
              <li><strong className="text-white">Error `504 Outdated Optimize Dep`:</strong> detén Vite (`Ctrl + C`) y arranca con <code className="font-mono">npm run dev -- --force</code>.</li>
              <li><strong className="text-white">PDF sin lecturas de sensores:</strong> cambia la fuente en Reportes a <code className="font-mono">SIMULADOR</code> (y carga las 24 h en Historial) o espera paquetes reales.</li>
            </ul>
          </section>

          <section className={`${cardSurface} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center gap-2">
              <Cpu size={17} className="text-[#f59e0b]" />
              <h2 className="font-display text-lg font-bold text-white">Ficha técnica PolloTech</h2>
            </div>
            <div className="space-y-1.5 font-mono text-[11px] text-slate-300">
              <p><span className="text-slate-500">Arquitectura:</span> ESP32 → MQTT → React / Telegraf → InfluxDB</p>
              <p><span className="text-slate-500">Red local:</span> DonPollo_Red</p>
              <p><span className="text-slate-500">Puertos:</span> Mosquitto 1883 / 9001 WS · InfluxDB 8086 · Vite 5173</p>
              <p><span className="text-slate-500">Sensores:</span> DHT22, MQ-135, HC-SR04 (agua), HX711 (alimento)</p>
              <p><span className="text-slate-500">Actuadores:</span> Foco calefactor 12V, Ventiladores V1/V2, Minibomba, Servo MG996R</p>
              <p><span className="text-slate-500">Compat. PHP/SQL:</span> plan_sanitario · usuarios · umbrales</p>
            </div>
          </section>
        </div>
      )}

      {userModal && (
        <UserFormModal
          mode={userModal.mode}
          initialUser={userModal.user}
          onClose={() => setUserModal(null)}
          onSave={handleSaveUser}
        />
      )}
    </div>
  );
}