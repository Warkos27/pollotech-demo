export const APP_SETTINGS_STORAGE_KEY = 'pollotech_settings_v1';

export const ROLE_META = {
  administrador: {
    label: 'Administrador',
    short: 'Admin',
    badge: 'border-[#ffe600]/40 bg-[#ffe600]/12 text-[#ffe600]',
    dot: 'bg-[#ffe600]',
    desc: 'Acceso total al sistema, usuarios, lotes y configuración.',
  },
  tecnico: {
    label: 'Técnico',
    short: 'Técnico',
    badge: 'border-[#4ed7ff]/40 bg-[#4ed7ff]/12 text-[#4ed7ff]',
    dot: 'bg-[#4ed7ff]',
    desc: 'Ajusta umbrales, calibración, simulación y reportes.',
  },
  operario: {
    label: 'Operario',
    short: 'Operario',
    badge: 'border-[#54e5b1]/40 bg-[#54e5b1]/12 text-[#54e5b1]',
    dot: 'bg-[#54e5b1]',
    desc: 'Monitorea, registra lotes diarios/sanidad y atiende alarmas.',
  },
};

export const PERMISSION_DEFS = [
  {
    key: 'forzarManual',
    label: 'Forzar modo manual y actuadores',
    desc: 'Permite encender/apagar calefacción, ventiladores, bomba y tolva manualmente.',
    roles: { administrador: true, tecnico: true, operario: false },
  },
  {
    key: 'exportarReportes',
    label: 'Exportar reportes PDF / CSV',
    desc: 'Habilita la pestaña Reportes y exportación con gastos y datos del cliente.',
    roles: { administrador: true, tecnico: true, operario: false },
  },
  {
    key: 'usarSimulador',
    label: 'Usar banco de simulación',
    desc: 'Permite activar el modo SIMULADOR y lanzar pruebas aisladas.',
    roles: { administrador: true, tecnico: true, operario: false },
  },
  {
    key: 'editarUmbrales',
    label: 'Editar umbrales, broker y calibración',
    desc: 'Permite modificar rangos semanales, histéresis, MQTT, agua y tolva.',
    roles: { administrador: true, tecnico: true, operario: false },
  },
  {
    key: 'gestionarLotes',
    label: 'Crear, editar y eliminar lotes',
    desc: 'Controla el alta, edición y borrado de lotes desde el panel o Gestión de lotes.',
    roles: { administrador: true, tecnico: false, operario: false },
  },
  {
    key: 'gestionarUsuarios',
    label: 'Administrar usuarios y permisos',
    desc: 'Permite crear cuentas, cambiar roles y conceder permisos especiales.',
    roles: { administrador: true, tecnico: false, operario: false },
  },
];

export const DEFAULT_WEEKLY_RANGES = {
  1: { temperatura: [30, 32], humedad: [60, 70], amoniaco: [0, 10], calidad_aire: [400, 800], luminosidad: [20, 1000] },
  2: { temperatura: [28, 30], humedad: [60, 70], amoniaco: [0, 15], calidad_aire: [400, 900], luminosidad: [20, 1000] },
  3: { temperatura: [26, 28], humedad: [55, 65], amoniaco: [0, 20], calidad_aire: [400, 1000], luminosidad: [20, 1000] },
  4: { temperatura: [24, 26], humedad: [55, 65], amoniaco: [0, 25], calidad_aire: [400, 1000], luminosidad: [20, 1000] },
};

export const CLIMATE_PRESETS = {
  estandar: {
    label: 'Estándar (base PolloTech)',
    desc: 'Valores originales configurados en tu App.jsx.',
    heaterHysteresisC: 1.0,
    fanTempHysteresisC: 0.5,
    fanNh3HysteresisPpm: 1.5,
    fanCo2HysteresisPpm: 40,
    weeklyRanges: DEFAULT_WEEKLY_RANGES,
  },
  guayaquil: {
    label: 'Guayaquil (cálido y húmedo)',
    desc: 'Margen superior ligeramente más estricto en NH₃/CO₂ y ventilación más sensible.',
    heaterHysteresisC: 1.0,
    fanTempHysteresisC: 0.4,
    fanNh3HysteresisPpm: 1.0,
    fanCo2HysteresisPpm: 30,
    weeklyRanges: {
      1: { temperatura: [30, 32], humedad: [60, 72], amoniaco: [0, 10], calidad_aire: [400, 780], luminosidad: [20, 1000] },
      2: { temperatura: [28, 29.5], humedad: [60, 72], amoniaco: [0, 12], calidad_aire: [400, 850], luminosidad: [20, 1000] },
      3: { temperatura: [26, 27.5], humedad: [55, 70], amoniaco: [0, 18], calidad_aire: [400, 920], luminosidad: [20, 1000] },
      4: { temperatura: [24, 26], humedad: [55, 70], amoniaco: [0, 20], calidad_aire: [400, 950], luminosidad: [20, 1000] },
    },
  },
};

export const DEFAULT_USERS = [
  {
    id: 'usr-admin',
    nombre: 'Marko Rojas (Admin)',
    usuario: 'admin',
    rol: 'administrador',
    activo: true,
    permisosEspeciales: {},
  },
  {
    id: 'usr-tecnico',
    nombre: 'Técnico de Campo',
    usuario: 'tecnico',
    rol: 'tecnico',
    activo: true,
    permisosEspeciales: {},
  },
  {
    id: 'usr-operario',
    nombre: 'Operario Galpón',
    usuario: 'operario',
    rol: 'operario',
    activo: true,
    permisosEspeciales: {},
  },
];

export const DEFAULT_APP_SETTINGS = {
  // Conexión MQTT
  mqttUrl: 'ws://localhost:9001',
  mqttTopic: 'donpollo/markos_lote1/telemetria',
  maxHistory: 30,

  // Calibración física: agua (HC-SR04) y alimento (HX711 + MG996R)
  waterTankHeightCm: 10.0,
  waterMinAlertPct: 20,
  waterStopPct: 90,
  foodMinG: 30,
  foodMaxG: 200,
  foodRefillLowG: 30,
  foodRefillHighG: 165, // objetivo 150–170 g

  // Crianza, histéresis y perfil climático (umbrales)
  climateProfile: 'estandar',
  heaterHysteresisC: 1.0,
  fanTempHysteresisC: 0.5,
  fanNh3HysteresisPpm: 1.5,
  fanCo2HysteresisPpm: 40,
  minResponseSec: 5,
  coMaxPpm: 50, // campo referencial para futuro sensor CO
  weeklyRanges: DEFAULT_WEEKLY_RANGES,

  // Interfaz
  pinSidebarDefault: false,

  // Usuarios y permisos (simulación frontend compatible con esquema de usuarios.php)
  activeUserId: 'usr-admin',
  users: DEFAULT_USERS,
};

function cloneRanges(src) {
  const base = src && typeof src === 'object' ? src : DEFAULT_WEEKLY_RANGES;
  const out = {};
  for (const wk of [1, 2, 3, 4]) {
    const def = DEFAULT_WEEKLY_RANGES[wk];
    const row = base[wk] || def;
    out[wk] = {
      temperatura: Array.isArray(row.temperatura) && row.temperatura.length === 2 ? [...row.temperatura] : [...def.temperatura],
      humedad: Array.isArray(row.humedad) && row.humedad.length === 2 ? [...row.humedad] : [...def.humedad],
      amoniaco: Array.isArray(row.amoniaco) && row.amoniaco.length === 2 ? [...row.amoniaco] : [...def.amoniaco],
      calidad_aire: Array.isArray(row.calidad_aire) && row.calidad_aire.length === 2 ? [...row.calidad_aire] : [...def.calidad_aire],
      luminosidad: Array.isArray(row.luminosidad) && row.luminosidad.length === 2 ? [...row.luminosidad] : [...def.luminosidad],
    };
  }
  return out;
}

export function loadAppSettings() {
  try {
    const raw = localStorage.getItem(APP_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_SETTINGS, weeklyRanges: cloneRanges(DEFAULT_WEEKLY_RANGES) };
    const parsed = JSON.parse(raw);
    const users = Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : DEFAULT_USERS;
    const activeUserId = users.some((u) => u.id === parsed.activeUserId) ? parsed.activeUserId : users[0].id;
    return {
      ...DEFAULT_APP_SETTINGS,
      ...parsed,
      weeklyRanges: cloneRanges(parsed.weeklyRanges),
      users,
      activeUserId,
    };
  } catch {
    return { ...DEFAULT_APP_SETTINGS, weeklyRanges: cloneRanges(DEFAULT_WEEKLY_RANGES) };
  }
}

export function buildWeeklyRanges(weeklyRanges, foodConfig) {
  const safe = cloneRanges(weeklyRanges);
  const minKg = Number.isFinite(foodConfig?.minKg) ? foodConfig.minKg : 0.03;
  const maxKg = Number.isFinite(foodConfig?.maxKg) ? foodConfig.maxKg : 0.2;
  return {
    1: { ...safe[1], alimento: [minKg, maxKg] },
    2: { ...safe[2], alimento: [minKg, maxKg] },
    3: { ...safe[3], alimento: [minKg, maxKg] },
    4: { ...safe[4], alimento: [minKg, maxKg] },
  };
}

/** Equivalente en React a la función puede($permiso) de funciones.php */
export function hasPermission(user, permKey) {
  if (!user || !user.activo) return false;
  if (user.rol === 'administrador') return true;
  if (user.permisosEspeciales && typeof user.permisosEspeciales[permKey] === 'boolean') {
    return user.permisosEspeciales[permKey];
  }
  const def = PERMISSION_DEFS.find((p) => p.key === permKey);
  if (!def) return false;
  return Boolean(def.roles[user.rol]);
}