export const ALARM_RULES_STORAGE_KEY = 'pollotech_alarm_rules_v1';
export const REAL_ALARMS_STORAGE_KEY = 'pollotech_real_alarms_v1';

export const SEVERITY_META = {
  critica: {
    label: 'Crítica',
    order: 0,
    leftBar: 'bg-rose-500',
    cardBorder: 'border-rose-500/35 pt-border-crit',
    badge: 'border-rose-500/40 bg-rose-500/20 text-rose-200',
    glow: 'from-rose-500/12 via-transparent to-transparent',
    accentText: 'text-rose-300',
    dot: 'bg-rose-500',
    ring: '#f43f5e',
  },
  alerta: {
    label: 'Alerta',
    order: 1,
    leftBar: 'bg-amber-400',
    cardBorder: 'border-amber-400/35 pt-border-warn',
    badge: 'border-amber-400/40 bg-amber-400/15 text-amber-200',
    glow: 'from-amber-400/10 via-transparent to-transparent',
    accentText: 'text-amber-300',
    dot: 'bg-amber-400',
    ring: '#fbbf24',
  },
  informativa: {
    label: 'Informativa',
    order: 2,
    leftBar: 'bg-sky-400',
    cardBorder: 'border-sky-400/25',
    badge: 'border-sky-400/35 bg-sky-400/15 text-sky-200',
    glow: 'from-sky-400/10 via-transparent to-transparent',
    accentText: 'text-sky-300',
    dot: 'bg-sky-400',
    ring: '#38bdf8',
  },
};

export const STATE_META = {
  pending: {
    label: 'Confirmando',
    cls: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
  },
  active: {
    label: 'Activa',
    cls: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  },
  acknowledged: {
    label: 'Reconocida',
    cls: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  },
  resolved: {
    label: 'Resuelta',
    cls: 'border-slate-500/35 bg-slate-700/35 text-slate-300',
  },
};

export const DEFAULT_ALARM_RULES = [
  {
    id: 'temp_crit_high',
    name: 'Calor crítico (estrés térmico)',
    category: 'Clima',
    iconType: 'siren',
    enabled: true,
    severity: 'critica',
    delaySec: 8,
    offset: 2.0,
    offsetLabel: '+°C sobre máx.',
    description: 'Se dispara cuando la temperatura supera el máximo semanal por el margen indicado.',
  },
  {
    id: 'temp_warn_high',
    name: 'Temperatura sobre lo ideal',
    category: 'Clima',
    iconType: 'heat',
    enabled: true,
    severity: 'alerta',
    delaySec: 15,
    offset: 0.0,
    offsetLabel: '+°C sobre máx.',
    description: 'Aviso preventivo si la temperatura sale del rango óptimo semanal.',
  },
  {
    id: 'temp_low',
    name: 'Riesgo de frío / hipotermia',
    category: 'Clima',
    iconType: 'cold',
    enabled: true,
    severity: 'critica',
    delaySec: 10,
    offset: 0.0,
    offsetLabel: '-°C bajo mín.',
    description: 'Protege a los pollitos cuando cae la temperatura bajo el mínimo de la semana.',
  },
  {
    id: 'hum_high',
    name: 'Humedad relativa alta',
    category: 'Clima',
    iconType: 'water',
    enabled: true,
    severity: 'alerta',
    delaySec: 20,
    offset: 0,
    offsetLabel: '+% sobre máx.',
    description: 'Advierte riesgo de condensación o cama húmeda.',
  },
  {
    id: 'hum_low',
    name: 'Ambiente seco (humedad baja)',
    category: 'Clima',
    iconType: 'info',
    enabled: true,
    severity: 'informativa',
    delaySec: 25,
    offset: 0,
    offsetLabel: '-% bajo mín.',
    description: 'Aviso informativo por posible exceso de polvo en el galpón.',
  },
  {
    id: 'nh3_crit',
    name: 'Amoníaco NH₃ crítico',
    category: 'Gases',
    iconType: 'gas',
    enabled: true,
    severity: 'critica',
    delaySec: 6,
    offset: 5,
    offsetLabel: '+ppm sobre máx.',
    description: 'Nivel peligroso de NH₃: exige extracción máxima inmediata.',
  },
  {
    id: 'nh3_high',
    name: 'Amoníaco NH₃ elevado',
    category: 'Gases',
    iconType: 'gas',
    enabled: true,
    severity: 'alerta',
    delaySec: 12,
    offset: 0,
    offsetLabel: '+ppm sobre máx.',
    description: 'Nivel por encima del límite semanal recomendado.',
  },
  {
    id: 'co2_high',
    name: 'CO₂ elevado (ventilación)',
    category: 'Gases',
    iconType: 'gas',
    enabled: true,
    severity: 'alerta',
    delaySec: 15,
    offset: 0,
    offsetLabel: '+ppm sobre máx.',
    description: 'Calidad de aire degradada; revisar extracción.',
  },
  {
    id: 'fan_fault',
    name: 'Falla de ventilador (V1 / V2)',
    category: 'Hardware',
    iconType: 'fan',
    enabled: true,
    severity: 'critica',
    delaySec: 0,
    offset: 0,
    offsetLabel: null,
    description: 'Sin retardo: avisa de inmediato cuando un ventilador no responde.',
  },
  {
    id: 'water_low',
    name: 'Nivel bajo en bebedero',
    category: 'Suministro',
    iconType: 'water',
    enabled: true,
    severity: 'critica',
    delaySec: 8,
    offset: 0,
    offsetLabel: null,
    description: 'Ultrasonido HC-SR04 por debajo del mínimo de seguridad.',
  },
  {
    id: 'food_low',
    name: 'Alimento bajo en tolva',
    category: 'Suministro',
    iconType: 'food',
    enabled: true,
    severity: 'alerta',
    delaySec: 10,
    offset: 0,
    offsetLabel: null,
    description: 'Celda HX711 detecta reserva baja de alimento.',
  },
  {
    id: 'mqtt_offline',
    name: 'Broker MQTT desconectado',
    category: 'Red',
    iconType: 'fan',
    enabled: true,
    severity: 'alerta',
    delaySec: 10,
    offset: 0,
    offsetLabel: null,
    description: 'Solo en modo REAL: alerta si se pierde la conexión local con Mosquitto.',
  },
  {
    id: 'pump_active',
    name: 'Llenado de agua en curso',
    category: 'Evento',
    iconType: 'water',
    enabled: true,
    severity: 'informativa',
    delaySec: 2,
    offset: 0,
    offsetLabel: null,
    description: 'Notifica cuando la minibomba entra a reponer el nivel del bebedero.',
  },
  {
    id: 'heater_active',
    name: 'Calefacción activa',
    category: 'Evento',
    iconType: 'heat',
    enabled: true,
    severity: 'informativa',
    delaySec: 3,
    offset: 0,
    offsetLabel: null,
    description: 'Registra el encendido del foco calefactor para estabilidad térmica.',
  },
];

export function loadAlarmRules() {
  try {
    const raw = JSON.parse(localStorage.getItem(ALARM_RULES_STORAGE_KEY) || 'null');
    if (!Array.isArray(raw)) return DEFAULT_ALARM_RULES;
    const savedMap = Object.fromEntries(raw.map((r) => [r.id, r]));
    return DEFAULT_ALARM_RULES.map((def) => {
      const s = savedMap[def.id];
      if (!s) return def;
      return {
        ...def,
        enabled: typeof s.enabled === 'boolean' ? s.enabled : def.enabled,
        severity: SEVERITY_META[s.severity] ? s.severity : def.severity,
        delaySec: Number.isFinite(Number(s.delaySec)) ? Math.max(0, Math.min(300, Number(s.delaySec))) : def.delaySec,
        offset: Number.isFinite(Number(s.offset)) ? Math.max(0, Math.min(500, Number(s.offset))) : def.offset,
      };
    });
  } catch {
    return DEFAULT_ALARM_RULES;
  }
}

export function loadRealAlarms() {
  try {
    const raw = JSON.parse(localStorage.getItem(REAL_ALARMS_STORAGE_KEY) || 'null');
    return Array.isArray(raw) ? raw.slice(0, 200) : [];
  } catch {
    return [];
  }
}

/**
 * Evalúa las reglas actuales contra la telemetría y devuelve:
 * { nextAlarms, preventedDelta, newlyActivated }
 */
export function evaluateRulesTick({
  prevAlarms,
  rules,
  telemetry,
  rangos,
  actuators,
  hasData,
  hasWater,
  waterCm,
  waterMaxCm,
  waterMinAlertPct,
  foodConfig,
  foodUnitCfg,
  connection,
  origen,
  lote,
  now = Date.now(),
}) {
  const ruleMap = Object.fromEntries(rules.map((r) => [r.id, r]));
  const openByRule = {};
  for (const a of prevAlarms) {
    if (a.state === 'pending' || a.state === 'active' || a.state === 'acknowledged') {
      openByRule[a.ruleId] = a;
    }
  }

  const waterPct = hasWater && waterCm !== null ? Math.round((waterCm / waterMaxCm) * 100) : null;
  const tCritRule = ruleMap.temp_crit_high;
  const nhCritRule = ruleMap.nh3_crit;

  const tCritActive = Boolean(
    hasData && tCritRule?.enabled && telemetry.temperatura >= rangos.temperatura[1] + (tCritRule.offset ?? 2)
  );
  const nhCritActive = Boolean(
    hasData && nhCritRule?.enabled && telemetry.amoniaco >= rangos.amoniaco[1] + (nhCritRule.offset ?? 5)
  );

  // Devuelve { triggered, recoverSafe, title, message, currentValue, thresholdText, severityOverride, iconOverride }
  function checkRule(rule) {
    const prev = openByRule[rule.id];
    const tMax = rangos.temperatura[1];
    const tMin = rangos.temperatura[0];
    const hMax = rangos.humedad[1];
    const hMin = rangos.humedad[0];
    const nhMax = rangos.amoniaco[1];
    const co2Max = rangos.calidad_aire[1];

    switch (rule.id) {
      case 'temp_crit_high': {
        if (!hasData) return null;
        const limit = tMax + rule.offset;
        return {
          triggered: telemetry.temperatura >= limit,
          recoverSafe: telemetry.temperatura <= limit - 0.5,
          title: 'Calor crítico en galpón',
          message: 'Temperatura muy por encima del límite semanal. Activar extracción máxima de emergencia.',
          currentValue: `${telemetry.temperatura.toFixed(1)} °C`,
          thresholdText: `Límite crítico ≥ ${limit.toFixed(1)} °C`,
        };
      }
      case 'temp_warn_high': {
        if (!hasData) return null;
        const limit = tMax + rule.offset;
        const isWarn = telemetry.temperatura > limit && !tCritActive;
        return {
          triggered: isWarn,
          recoverSafe: tCritActive || telemetry.temperatura <= limit - 0.4,
          title: 'Temperatura sobre lo ideal',
          message: 'Conviene mantener al menos un ventilador operando para estabilizar el ambiente.',
          currentValue: `${telemetry.temperatura.toFixed(1)} °C`,
          thresholdText: `Máx. ideal ${limit.toFixed(1)} °C`,
        };
      }
      case 'temp_low': {
        if (!hasData) return null;
        const limit = tMin - rule.offset;
        return {
          triggered: telemetry.temperatura < limit,
          recoverSafe: telemetry.temperatura >= limit + 0.5,
          title: 'Riesgo de frío / hipotermia',
          message: 'Temperatura debajo del confort de la semana. Verifica el foco calefactor de 12 V.',
          currentValue: `${telemetry.temperatura.toFixed(1)} °C`,
          thresholdText: `Mín. ideal ${limit.toFixed(1)} °C`,
        };
      }
      case 'hum_high': {
        if (!hasData) return null;
        const limit = hMax + rule.offset;
        return {
          triggered: telemetry.humedad > limit,
          recoverSafe: telemetry.humedad <= limit - 2,
          title: 'Humedad relativa alta',
          message: 'Exceso de humedad: riesgo de cama mojada y aumento de amoníaco.',
          currentValue: `${telemetry.humedad.toFixed(1)}%`,
          thresholdText: `Máx. ideal ${limit.toFixed(0)}%`,
        };
      }
      case 'hum_low': {
        if (!hasData) return null;
        const limit = hMin - rule.offset;
        return {
          triggered: telemetry.humedad < limit,
          recoverSafe: telemetry.humedad >= limit + 2,
          title: 'Ambiente seco',
          message: 'Humedad por debajo del rango ideal; vigila polvo en suspensión.',
          currentValue: `${telemetry.humedad.toFixed(1)}%`,
          thresholdText: `Mín. ideal ${limit.toFixed(0)}%`,
        };
      }
      case 'nh3_crit': {
        if (!hasData) return null;
        const limit = nhMax + rule.offset;
        return {
          triggered: telemetry.amoniaco >= limit,
          recoverSafe: telemetry.amoniaco <= limit - 1.5,
          title: 'Amoníaco NH₃ crítico',
          message: 'Nivel irritante para las vías respiratorias. Extracción doble obligatoria.',
          currentValue: `${telemetry.amoniaco.toFixed(1)} ppm`,
          thresholdText: `Crítico ≥ ${limit.toFixed(0)} ppm`,
        };
      }
      case 'nh3_high': {
        if (!hasData) return null;
        const limit = nhMax + rule.offset;
        const isWarn = telemetry.amoniaco > limit && !nhCritActive;
        return {
          triggered: isWarn,
          recoverSafe: nhCritActive || telemetry.amoniaco <= limit - 1.2,
          title: 'Amoníaco NH₃ elevado',
          message: 'Ventilación recomendada para evitar acumulación de gases.',
          currentValue: `${telemetry.amoniaco.toFixed(1)} ppm`,
          thresholdText: `Máx. ideal ${limit.toFixed(0)} ppm`,
        };
      }
      case 'co2_high': {
        if (!hasData) return null;
        const limit = co2Max + rule.offset;
        return {
          triggered: telemetry.calidad_aire > limit,
          recoverSafe: telemetry.calidad_aire <= limit - 40,
          title: 'CO₂ elevado en galpón',
          message: 'Renovación de aire necesaria para mantener buena oxigenación.',
          currentValue: `${Math.round(telemetry.calidad_aire)} ppm`,
          thresholdText: `Máx. ideal ${Math.round(limit)} ppm`,
        };
      }
      case 'fan_fault': {
        const f1 = actuators.fan1Fault;
        const f2 = actuators.fan2Fault;
        const both = f1 && f2;
        return {
          triggered: f1 || f2,
          recoverSafe: !f1 && !f2,
          title: both
            ? 'V1 y V2 sin respuesta'
            : f1
              ? 'Ventilador 1 dañado / sin respuesta'
              : 'Ventilador 2 dañado / sin respuesta',
          message: both
            ? 'Emergencia de ventilación: revisa relés, fusibles y alimentación de ambos extractores.'
            : f1
              ? 'V2 quedó asignado como respaldo obligatorio hasta reparar V1.'
              : 'V1 quedó asignado como respaldo obligatorio hasta reparar V2.',
          currentValue: both ? '0/2 operativos' : '1/2 operativos',
          thresholdText: 'Redundancia requerida: 2/2',
          severityOverride: both ? 'critica' : prev?.severity || rule.severity,
        };
      }
      case 'water_low': {
        if (!hasWater || waterPct === null) return null;
        return {
          triggered: waterPct < waterMinAlertPct,
          recoverSafe: waterPct >= waterMinAlertPct + 5,
          title: 'Nivel bajo en bebedero',
          message: 'La minibomba debe rellenar el depósito. Revisa reserva de agua si no sube.',
          currentValue: `${waterPct}% (${waterCm.toFixed(1)} cm)`,
          thresholdText: `Mín. seguridad ${waterMinAlertPct}%`,
        };
      }
      case 'food_low': {
        if (!hasData) return null;
        const valDisp = `${foodUnitCfg.format(telemetry.alimento * foodUnitCfg.factor)} ${foodUnitCfg.label}`;
        const minDisp = `${foodUnitCfg.format(foodConfig.refillLowKg * foodUnitCfg.factor)} ${foodUnitCfg.label}`;
        return {
          triggered: telemetry.alimento <= foodConfig.refillLowKg,
          recoverSafe: telemetry.alimento >= foodConfig.refillLowKg + 0.015,
          title: 'Alimento bajo en tolva',
          message: 'El servo MG996R debe dosificar pronto o requiere recarga manual.',
          currentValue: valDisp,
          thresholdText: `Mín. tolva ${minDisp}`,
        };
      }
      case 'mqtt_offline': {
        if (origen !== 'REAL') return null;
        return {
          triggered: connection === 'offline',
          recoverSafe: connection === 'connected',
          title: 'Sin enlace con broker MQTT',
          message: 'No llegan tramas del ESP32. Verifica contenedor Mosquitto (9001) y red DonPollo_Red.',
          currentValue: connection === 'offline' ? 'Desconectado' : 'En línea',
          thresholdText: 'Estado esperado: conectado',
        };
      }
      case 'pump_active': {
        return {
          triggered: Boolean(hasWater && actuators.bomba),
          recoverSafe: !actuators.bomba,
          title: 'Llenado automático de agua',
          message: 'Minibomba encendida reponiendo el nivel del bebedero.',
          currentValue: waterPct !== null ? `${waterPct}%` : 'Activa',
          thresholdText: 'Informativo · ciclo normal',
        };
      }
      case 'heater_active': {
        return {
          triggered: Boolean(hasData && actuators.calefactor),
          recoverSafe: !actuators.calefactor,
          title: 'Calefacción en curso',
          message: 'Foco calefactor de 12 V protegiendo la temperatura del lote.',
          currentValue: hasData ? `${telemetry.temperatura.toFixed(1)} °C` : 'ON',
          thresholdText: 'Informativo · ciclo térmico',
        };
      }
      default:
        return null;
    }
  }

  let preventedDelta = 0;
  const newlyActivated = [];
  const nextOpen = [];
  const resolvedNow = [];
  const touchedRuleIds = new Set();

  for (const rule of rules) {
    const existing = openByRule[rule.id];
    if (!rule.enabled) {
      if (existing && existing.state !== 'pending') {
        resolvedNow.push({ ...existing, state: 'resolved', resolvedAt: now });
      }
      if (existing) touchedRuleIds.add(rule.id);
      continue;
    }

    const res = checkRule(rule);
    if (!res) {
      if (existing) {
        nextOpen.push(existing);
        touchedRuleIds.add(rule.id);
      }
      continue;
    }

    if (res.triggered) {
      const severity = res.severityOverride || rule.severity;
      if (existing) {
        touchedRuleIds.add(rule.id);
        const delayMs = rule.delaySec * 1000;
        const shouldPromote = existing.state === 'pending' && now - existing.startedAt >= delayMs;
        const updated = {
          ...existing,
          severity,
          title: res.title,
          message: res.message,
          currentValue: res.currentValue,
          thresholdText: res.thresholdText,
          delaySec: rule.delaySec,
          lastSeenAt: now,
          ...(shouldPromote ? { state: 'active', activatedAt: now } : {}),
        };
        if (shouldPromote) newlyActivated.push(updated);
        nextOpen.push(updated);
      } else {
        const instant = rule.delaySec <= 0;
        const created = {
          id: `${origen}-${rule.id}-${now}-${Math.random().toString(36).slice(2, 6)}`,
          ruleId: rule.id,
          origen,
          lote: lote || '—',
          category: rule.category,
          iconType: res.iconOverride || rule.iconType,
          severity,
          state: instant ? 'active' : 'pending',
          title: res.title,
          message: res.message,
          currentValue: res.currentValue,
          thresholdText: res.thresholdText,
          delaySec: rule.delaySec,
          startedAt: now,
          activatedAt: instant ? now : null,
          resolvedAt: null,
          lastSeenAt: now,
          ackAt: null,
          ackNote: '',
        };
        if (instant) newlyActivated.push(created);
        nextOpen.push(created);
      }
    } else if (existing) {
      touchedRuleIds.add(rule.id);
      if (existing.state === 'pending') {
        // Pico fugaz filtrado por el retardo anti-falsas alarmas
        preventedDelta += 1;
      } else if (res.recoverSafe) {
        resolvedNow.push({ ...existing, state: 'resolved', resolvedAt: now, lastSeenAt: now });
      } else {
        // Sigue en banda de histéresis
        nextOpen.push({ ...existing, lastSeenAt: now });
      }
    }
  }

  // Conserva alarmas abiertas que no pertenezcan a ninguna regla (ej. escenarios manuales demo)
  for (const a of prevAlarms) {
    if (
      (a.state === 'pending' || a.state === 'active' || a.state === 'acknowledged') &&
      !touchedRuleIds.has(a.ruleId) &&
      a.isManualDemo
    ) {
      // Si es demo pendiente, también promueve cuando se cumple el retardo
      if (a.state === 'pending' && now - a.startedAt >= (a.delaySec || 6) * 1000) {
        const promoted = {
          ...a,
          state: 'active',
          message: a.activeMessage || a.message,
          activatedAt: now,
          lastSeenAt: now,
        };
        newlyActivated.push(promoted);
        nextOpen.push(promoted);
      } else {
        nextOpen.push(a);
      }
    }
  }

  const prevResolved = prevAlarms.filter((a) => a.state === 'resolved');
  const combined = [...nextOpen, ...resolvedNow, ...prevResolved].slice(0, 220);

  return {
    nextAlarms: combined,
    preventedDelta,
    newlyActivated,
  };
}

/** Genera un set realista de alarmas de prueba (solo SIMULADOR) */
export function buildDemoAlarmPack(rangos, lote, now = Date.now()) {
  return [
    {
      id: `demo-crit-${now}`,
      ruleId: 'demo_heat_crit',
      isManualDemo: true,
      origen: 'SIMULADOR',
      lote,
      category: 'Clima',
      iconType: 'siren',
      severity: 'critica',
      state: 'active',
      title: 'Calor crítico en galpón',
      message: 'Temperatura elevada sostenida. Extracción V1/V2 recomendada al 100%.',
      currentValue: `${(rangos.temperatura[1] + 2.8).toFixed(1)} °C`,
      thresholdText: `Límite crítico ≥ ${(rangos.temperatura[1] + 2).toFixed(1)} °C`,
      delaySec: 8,
      startedAt: now - 148000,
      activatedAt: now - 140000,
      resolvedAt: null,
      lastSeenAt: now,
      ackAt: null,
      ackNote: '',
    },
    {
      id: `demo-fan-${now}`,
      ruleId: 'demo_fan_fault',
      isManualDemo: true,
      origen: 'SIMULADOR',
      lote,
      category: 'Hardware',
      iconType: 'fan',
      severity: 'critica',
      state: 'acknowledged',
      title: 'Ventilador 1 dañado / sin respuesta',
      message: 'V2 quedó asignado como respaldo obligatorio hasta reparar V1.',
      currentValue: '1/2 operativos',
      thresholdText: 'Redundancia requerida: 2/2',
      delaySec: 0,
      startedAt: now - 420000,
      activatedAt: now - 420000,
      resolvedAt: null,
      lastSeenAt: now,
      ackAt: now - 180000,
      ackNote: 'Revisé relé IN2 del ESP32; falso contacto en bornera. V2 cubriendo extracción.',
    },
    {
      id: `demo-nh3-${now}`,
      ruleId: 'demo_nh3_warn',
      isManualDemo: true,
      origen: 'SIMULADOR',
      lote,
      category: 'Gases',
      iconType: 'gas',
      severity: 'alerta',
      state: 'active',
      title: 'Amoníaco NH₃ elevado',
      message: 'Subida gradual de gases cerca del sensor MQ-135. Vigilar ventilación cruzada.',
      currentValue: `${(rangos.amoniaco[1] + 2.6).toFixed(1)} ppm`,
      thresholdText: `Máx. ideal ${rangos.amoniaco[1]} ppm`,
      delaySec: 12,
      startedAt: now - 95000,
      activatedAt: now - 83000,
      resolvedAt: null,
      lastSeenAt: now,
      ackAt: null,
      ackNote: '',
    },
    {
      id: `demo-water-${now}`,
      ruleId: 'demo_water_info',
      isManualDemo: true,
      origen: 'SIMULADOR',
      lote,
      category: 'Evento',
      iconType: 'water',
      severity: 'informativa',
      state: 'active',
      title: 'Llenado automático de agua',
      message: 'Minibomba encendida reponiendo el bebedero hasta el 90%.',
      currentValue: '34% (3.4 cm)',
      thresholdText: 'Informativo · ciclo normal',
      delaySec: 2,
      startedAt: now - 44000,
      activatedAt: now - 42000,
      resolvedAt: null,
      lastSeenAt: now,
      ackAt: null,
      ackNote: '',
    },
    {
      id: `demo-pending-${now}`,
      ruleId: 'demo_food_pending',
      activeMessage: 'Reserva baja sostenida en tolva. El servo MG996R debe dosificar pronto o requiere recarga manual.',
      isManualDemo: true,
      origen: 'SIMULADOR',
      lote,
      category: 'Suministro',
      iconType: 'food',
      severity: 'alerta',
      state: 'pending',
      title: 'Alimento bajo en tolva',
      message: 'Esperando confirmación anti-falsas alarmas antes de disparar aviso definitivo.',
      currentValue: '24 g',
      thresholdText: 'Mín. tolva 30 g',
      delaySec: 12,
      startedAt: now,
      activatedAt: null,
      resolvedAt: null,
      lastSeenAt: now,
      ackAt: null,
      ackNote: '',
    },
  ];
}

/** Timbre sintetizado breve con Web Audio API (sin archivos MP3 externos) */
export function playAlertChime(severity = 'critica') {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = severity === 'critica' ? [880, 659, 880] : [587, 784];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = severity === 'critica' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.14);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.15);
    });
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    // Silencioso si el navegador restringe autoplay
  }
}