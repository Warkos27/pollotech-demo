// Puntos de referencia de peso objetivo (g) del esquema de curvas (Ross 308 / Cobb 500).
// Los días intermedios se calculan por interpolación lineal entre puntos vecinos.
const PESO_CURVAS = {
  'Ross 308': [
    [0, 43],
    [7, 213],
    [14, 584],
    [20, 1053],
    [42, 3220],
    [56, 4370],
  ],
  'Cobb 500': [
    [0, 42],
    [7, 185],
    [14, 470],
    [20, 869],
    [42, 2840],
    [56, 3900],
  ],
};

export const LINEAS_GENETICAS = Object.keys(PESO_CURVAS);

export function fechaHaceDiasISO(dias) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - dias);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Lotes iniciales de ejemplo (puedes editarlos o borrarlos desde el panel)
export const LOTES_INICIALES = [
  {
    id: 'lote-inicial-1',
    codigo: 'L-2026-01',
    linea: 'Ross 308',
    fechaIngreso: fechaHaceDiasISO(20),
    aves: 1500,
    bajas: 24,
    nota: 'Lote base de referencia',
  },
  {
    id: 'lote-inicial-2',
    codigo: 'PT-2026-02',
    linea: 'Cobb 500',
    fechaIngreso: fechaHaceDiasISO(9),
    aves: 500,
    bajas: 0,
    nota: 'Prueba etapa de desarrollo',
  },
];

// Parsea YYYY-MM-DD en hora local para evitar desfases por zona horaria (UTC-5)
export function calcularDiasEdad(fechaIngreso) {
  if (!fechaIngreso) return 0;
  const inicio = new Date(`${fechaIngreso}T00:00:00`);
  if (Number.isNaN(inicio.getTime())) return 0;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const diff = Math.floor((hoy - inicio) / 86400000);
  return Math.max(0, diff);
}

export function pesoObjetivoPorDia(linea, dias) {
  const puntos = PESO_CURVAS[linea] || PESO_CURVAS['Ross 308'];
  const d = Math.max(0, dias);

  if (d <= puntos[0][0]) return puntos[0][1];
  const ultimo = puntos[puntos.length - 1];
  if (d >= ultimo[0]) return ultimo[1];

  for (let i = 0; i < puntos.length - 1; i++) {
    const [d1, p1] = puntos[i];
    const [d2, p2] = puntos[i + 1];
    if (d >= d1 && d <= d2) {
      const ratio = (d - d1) / (d2 - d1);
      return Math.round(p1 + ratio * (p2 - p1));
    }
  }
  return ultimo[1];
}

// Días 0-7 -> Semana 1, 8-14 -> Semana 2, 15-21 -> Semana 3, 22+ -> Semana 4
export function semanaDesdeDias(dias) {
  if (dias <= 7) return 1;
  if (dias <= 14) return 2;
  if (dias <= 21) return 3;
  return 4;
}

export function formatearPeso(gramos) {
  return `${Math.round(gramos).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} g`;
}

export function normalizarCodigoLote(raw) {
  return raw.trim().toUpperCase();
}

export function validarCodigoLote(raw, lotes, excludeId = null) {
  const codigo = normalizarCodigoLote(raw);
  if (!codigo) return 'Escribe un código de lote.';
  if (!/^[A-Z0-9][A-Z0-9-_]{1,19}$/.test(codigo)) {
    return 'Usa de 2 a 20 caracteres: letras, números, guion (-) o guion bajo (_).';
  }
  const duplicado = lotes.some(
    (l) => l.id !== excludeId && l.codigo.toUpperCase() === codigo
  );
  if (duplicado) return `El código "${codigo}" ya existe. Debe ser único.`;
  return '';
}