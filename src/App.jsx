import { useEffect, useMemo, useRef, useState } from 'react';
import mqtt from 'mqtt';
import {
  ArrowDownRight, ArrowUpRight, Bell, Clock, Cloud,
  Droplets, FlaskConical, Gauge, Lightbulb, Lock, Menu, Radio,
  RefreshCw, Thermometer, Wheat, Wind
} from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import Sidebar from './components/Sidebar';
import ModeSwitch from './components/ModeSwitch';
import WaterTankCard from './components/WaterTankCard';
import ActuatorsPanel from './components/ActuatorsPanel';
import HistoryView from './components/HistoryView';
import AlarmsView from './components/AlarmsView';
import { AlarmCardSpotIcon, SirenSpotSvg } from './components/AlarmIllustrations';
import { LotModal, LotSelector, LotSummaryBar } from './components/LotPanel';
import { LOTES_INICIALES, calcularDiasEdad, semanaDesdeDias } from './data/lotes';
import {
  ALARM_RULES_STORAGE_KEY,
  DEFAULT_ALARM_RULES,
  REAL_ALARMS_STORAGE_KEY,
  SEVERITY_META,
  buildDemoAlarmPack,
  evaluateRulesTick,
  loadAlarmRules,
  loadRealAlarms,
  playAlertChime,
} from './data/alarmRules';

import NodesView from './components/NodesView';
import ActuatorsView from './components/ActuatorsView';
import SimulatorView from './components/SimulatorView';
import EventsView from './components/EventsView';
import BrokerView from './components/BrokerView';
import LotsView from './components/LotsView';
import SanitaryView from './components/SanitaryView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import {
  APP_SETTINGS_STORAGE_KEY,
  buildWeeklyRanges,
  hasPermission,
  loadAppSettings,
} from './data/appSettings';

// Valores base de respaldo (los valores activos se editan desde Configuración -> appSettings).
const DEFAULT_MQTT_URL = 'ws://localhost:9001';
const DEFAULT_MQTT_TOPIC = 'donpollo/markos_lote1/telemetria';
const DEFAULT_MAX_HISTORY = 30;
const MAX_LOG_ROWS = 2000;
const LOTES_STORAGE_KEY = 'pollotech_lotes_v1';
const FOOD_UNIT_KEY = 'pollotech_unidad_alimento_v1';

// Parámetros físicos base (alimento guardado internamente en kg: 0.030–0.200 kg = 30–200 g).
const DEFAULT_FOOD_CONFIG = {
  minKg: 0.03,
  maxKg: 0.2,
  refillLowKg: 0.03,
  refillHighKg: 0.165, // rango objetivo 150–170 g
};

const DEFAULT_WATER_TANK_HEIGHT_CM = 10.0;
const DEFAULT_WATER_MIN_ALERT_PCT = 20;
const DEFAULT_WATER_STOP_PCT = 90;

const FOOD_UNITS = {
  g: { label: 'g', factor: 1000, format: (v) => Math.round(v).toString(), trendDecimals: 0 },
  kg: { label: 'kg', factor: 1, format: (v) => v.toFixed(3), trendDecimals: 3 },
  lb: { label: 'lb', factor: 2.20462, format: (v) => v.toFixed(2), trendDecimals: 2 },
};

const metricDefinitions = [
  { key: 'temperatura', label: 'Temperatura', unit: '°C', icon: Thermometer, color: '#54e5b1', softColor: 'rgba(84,229,177,.16)', min: 15, max: 40, format: (v) => v.toFixed(1) },
  { key: 'humedad', label: 'Humedad relativa', unit: '%', icon: Droplets, color: '#4ed7ff', softColor: 'rgba(78,215,255,.16)', min: 0, max: 100, format: (v) => v.toFixed(1) },
  { key: 'calidad_aire', label: 'Calidad del aire CO₂', unit: 'ppm', icon: Wind, color: '#bd8cff', softColor: 'rgba(189,140,255,.16)', min: 0, max: 1000, format: (v) => Math.round(v).toString() },
  { key: 'amoniaco', label: 'Amoníaco NH3', unit: 'ppm', icon: Cloud, color: '#ffcf5a', softColor: 'rgba(255,207,90,.16)', min: 0, max: 50, format: (v) => v.toFixed(1) },
  { key: 'luminosidad', label: 'Luminosidad', unit: 'lux', icon: Lightbulb, color: '#ff8f70', softColor: 'rgba(255,143,112,.16)', min: 0, max: 1000, format: (v) => Math.round(v).toString() },
  { key: 'alimento', label: 'Alimento Restante', unit: 'g', icon: Wheat, defaultColor: '#f59e0b', min: 0, max: DEFAULT_FOOD_CONFIG.maxKg, format: (v) => Math.round(v * 1000).toString() },
];

const initialTelemetry = { temperatura: 0, humedad: 0, calidad_aire: 0, amoniaco: 0, luminosidad: 0, alimento: 0 };

const initialActuators = {
  calefactor: false,
  heatMode: 'auto',
  fan1: false,
  fan2: false,
  fan1Fault: false,
  fan2Fault: false,
  fanMode: 'auto',
  bomba: false,
  bombaMode: 'auto',
  tolvaAbierta: false,
  tolvaMode: 'auto',
};

function createSample(data) {
  return {
    ...data,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    timestamp: Date.now(),
  };
}

function createLogEntry(
  origen,
  lote,
  telemetry,
  waterCm,
  actuators,
  ts = Date.now(),
  maxWaterCm = DEFAULT_WATER_TANK_HEIGHT_CM
) {
  const safeMax = maxWaterCm > 0 ? maxWaterCm : DEFAULT_WATER_TANK_HEIGHT_CM;
  const safeWater = Number.isFinite(waterCm) ? Math.max(0, Math.min(safeMax, waterCm)) : null;
  return {
    id: `${origen}-${ts}-${Math.random().toString(36).slice(2, 7)}`,
    ts,
    origen,
    lote: lote || '—',
    temperatura: telemetry.temperatura,
    humedad: telemetry.humedad,
    amoniaco: telemetry.amoniaco,
    calidad_aire: telemetry.calidad_aire,
    luminosidad: telemetry.luminosidad,
    alimento: telemetry.alimento,
    aguaCm: safeWater,
    aguaPct: safeWater !== null ? Math.round((safeWater / safeMax) * 100) : null,
    fan1: actuators.fan1,
    fan2: actuators.fan2,
    fan1Fault: actuators.fan1Fault,
    fan2Fault: actuators.fan2Fault,
    calefactor: actuators.calefactor,
    bomba: actuators.bomba,
    tolvaAbierta: actuators.tolvaAbierta,
  };
}

/** Genera 24 h orgánicas (cada 5 min = 288 puntos) SOLO para pruebas aisladas del SIMULADOR */
function generateSim24hLogs(
  rangos,
  lotCode,
  waterMaxCm = DEFAULT_WATER_TANK_HEIGHT_CM,
  waterMinAlertPct = DEFAULT_WATER_MIN_ALERT_PCT,
  waterStopPct = DEFAULT_WATER_STOP_PCT,
  foodCfg = DEFAULT_FOOD_CONFIG
) {
  const now = Date.now();
  const points = 288;
  const intervalMs = 5 * 60 * 1000;
  const rows = [];

  const safeWaterMax = waterMaxCm > 0 ? waterMaxCm : DEFAULT_WATER_TANK_HEIGHT_CM;
  const tMid = (rangos.temperatura[0] + rangos.temperatura[1]) / 2;
  let temp = tMid;
  let hum = 63;
  let nh = 5.5;
  let co2 = 560;
  let food = Number(Math.max(foodCfg.minKg, Math.min(foodCfg.maxKg, foodCfg.maxKg * 0.725)).toFixed(3));
  let water = Number((safeWaterMax * 0.84).toFixed(2));
  let heater = false;
  let bomba = false;
  let tolva = false;

  for (let i = points; i >= 1; i -= 1) {
    const ts = now - i * intervalMs;
    const d = new Date(ts);
    const hour = d.getHours() + d.getMinutes() / 60;

    const solarWave = Math.sin(((hour - 8) / 24) * 2 * Math.PI) * 1.1;
    const isHeatEvent = i >= 100 && i <= 114;
    const targetTemp = tMid + solarWave + (isHeatEvent ? 2.6 : 0);
    temp = Number((temp + (targetTemp - temp) * 0.22 + (Math.random() - 0.5) * 0.18).toFixed(1));

    const targetHum = 63 - solarWave * 4.5 - (isHeatEvent ? 3 : 0);
    hum = Number(Math.max(48, Math.min(82, hum + (targetHum - hum) * 0.2 + (Math.random() - 0.5) * 0.9)).toFixed(1));

    const isNhEvent = i >= 105 && i <= 118;
    const targetNh = isNhEvent ? rangos.amoniaco[1] + 5.5 : Math.max(4, rangos.amoniaco[1] * 0.35);
    nh = Number(Math.max(2, nh + (targetNh - nh) * 0.2 + (Math.random() - 0.5) * 0.35).toFixed(1));

    const targetCo2 = isNhEvent ? rangos.calidad_aire[1] + 180 : 570 + solarWave * 28;
    co2 = Math.round(Math.max(430, co2 + (targetCo2 - co2) * 0.2 + (Math.random() - 0.5) * 20));

    const lux = Math.round(
      hour >= 6 && hour <= 18
        ? 280 + Math.sin(((hour - 6) / 12) * Math.PI) * 360 + Math.random() * 25
        : 25 + Math.random() * 10
    );

    if (temp < rangos.temperatura[0]) heater = true;
    else if (temp >= rangos.temperatura[0] + 0.8) heater = false;

    const fan1Fault = i >= 72 && i <= 79;
    const need2 =
      temp >= rangos.temperatura[1] + 2 ||
      nh >= rangos.amoniaco[1] + 5 ||
      co2 >= rangos.calidad_aire[1] + 150;
    const need1 =
      need2 ||
      temp > rangos.temperatura[1] ||
      nh > rangos.amoniaco[1] ||
      co2 > rangos.calidad_aire[1];
    const fan1 = !fan1Fault && need1;
    const fan2 = need2 || (fan1Fault && need1);

    if (water / safeWaterMax < waterMinAlertPct / 100) bomba = true;
    else if (water / safeWaterMax >= waterStopPct / 100) bomba = false;
    water = Number(
      Math.max(
        safeWaterMax * 0.08,
        Math.min(safeWaterMax, water + (bomba ? safeWaterMax * 0.24 : -safeWaterMax * 0.016 + (Math.random() - 0.5) * 0.04))
      ).toFixed(2)
    );

    if (food <= foodCfg.refillLowKg) tolva = true;
    else if (food >= foodCfg.refillHighKg) tolva = false;
    food = Number(
      Math.max(0.015, Math.min(foodCfg.maxKg, food + (tolva ? 0.045 : -0.004 - Math.random() * 0.0015))).toFixed(3)
    );

    rows.push(
      createLogEntry(
        'SIMULADOR',
        lotCode,
        { temperatura: temp, humedad: hum, amoniaco: nh, calidad_aire: co2, luminosidad: lux, alimento: food },
        water,
        { fan1, fan2, fan1Fault, fan2Fault: false, calefactor: heater, bomba, tolvaAbierta: tolva },
        ts,
        safeWaterMax
      )
    );
  }
  return rows;
}

function evaluarVentilacion(telemetry, rangos, actuators, hasData, hyst = {}) {
  const { fan1, fan2, fan1Fault, fan2Fault, fanMode } = actuators;
  const alerts = [];

  if (!hasData) {
    if (fan1Fault && fan2Fault) {
      alerts.push({
        id: 'both-fault-nodata',
        level: 'critical',
        title: 'Ambos ventiladores marcados como dañados / sin respuesta',
        detail: 'Revisa los relés, cables y alimentación de V1 y V2.',
      });
    } else if (fan1Fault || fan2Fault) {
      const f = fan1Fault ? 1 : 2;
      const ok = fan1Fault ? 2 : 1;
      alerts.push({
        id: `single-fault-nodata-${f}`,
        level: 'warn',
        title: `Ventilador ${f} dañado / no responde`,
        detail: `El ventilador ${ok} queda asignado como respaldo obligatorio al recibir lecturas.`,
      });
    }
    return {
      needed: 0,
      recFan1: false,
      recFan2: false,
      summary: 'Esperando lecturas del galpón para evaluar ventilación automática.',
      alerts,
    };
  }

  const tMax = rangos.temperatura[1];
  const nhMax = rangos.amoniaco[1];
  const co2Max = rangos.calidad_aire[1];

  const critReasons = [];
  if (telemetry.temperatura >= tMax + 2) critReasons.push(`calor excesivo (${telemetry.temperatura.toFixed(1)} °C)`);
  if (telemetry.amoniaco >= nhMax + 5) critReasons.push(`amoníaco crítico (${telemetry.amoniaco.toFixed(1)} ppm)`);
  if (telemetry.calidad_aire >= co2Max + 150) critReasons.push(`CO₂ crítico (${Math.round(telemetry.calidad_aire)} ppm)`);

  const warnReasons = [];
  if (telemetry.temperatura > tMax) warnReasons.push(`temperatura elevada (${telemetry.temperatura.toFixed(1)} °C)`);
  if (telemetry.amoniaco > nhMax) warnReasons.push(`amoníaco elevado (${telemetry.amoniaco.toFixed(1)} ppm)`);
  if (telemetry.calidad_aire > co2Max) warnReasons.push(`CO₂ elevado (${Math.round(telemetry.calidad_aire)} ppm)`);

  const tempHyst = Number.isFinite(Number(hyst.fanTempHysteresisC)) ? Number(hyst.fanTempHysteresisC) : 0.5;
  const nh3Hyst = Number.isFinite(Number(hyst.fanNh3HysteresisPpm)) ? Number(hyst.fanNh3HysteresisPpm) : 1.5;
  const co2Hyst = Number.isFinite(Number(hyst.fanCo2HysteresisPpm)) ? Number(hyst.fanCo2HysteresisPpm) : 40;

  const currentlyActive = (fan1 && !fan1Fault) || (fan2 && !fan2Fault);
  const keepStage1 =
    currentlyActive &&
    (telemetry.temperatura > tMax - tempHyst ||
      telemetry.amoniaco > nhMax - nh3Hyst ||
      telemetry.calidad_aire > co2Max - co2Hyst);

  let needed = 0;
  if (critReasons.length > 0) needed = 2;
  else if (warnReasons.length > 0 || keepStage1) needed = 1;

  let recFan1 = false;
  let recFan2 = false;
  if (needed === 1) {
    if (!fan1Fault) recFan1 = true;
    else if (!fan2Fault) recFan2 = true;
  } else if (needed === 2) {
    if (!fan1Fault) recFan1 = true;
    if (!fan2Fault) recFan2 = true;
  }

  const workingCount = (fan1 && !fan1Fault ? 1 : 0) + (fan2 && !fan2Fault ? 1 : 0);

  if (fan1Fault && fan2Fault) {
    alerts.push({
      id: 'both-fault',
      level: 'critical',
      title: '¡EMERGENCIA! Ventiladores 1 y 2 dañados o sin respuesta',
      detail:
        needed > 0
          ? `Demanda activa (${[...critReasons, ...warnReasons].join(', ') || 'ventilación requerida'}). Intervenir de inmediato.`
          : 'Sin ventilación disponible si sube la temperatura o el amoníaco.',
    });
  } else if (critReasons.length > 0) {
    if (fan1Fault || fan2Fault) {
      const f = fan1Fault ? 1 : 2;
      const ok = fan1Fault ? 2 : 1;
      alerts.push({
        id: 'crit-with-fault',
        level: 'critical',
        title: `Crítico: ${critReasons.join(' + ')} y Ventilador ${f} dañado`,
        detail: `Obligatorio mantener Ventilador ${ok} encendido al 100% hasta reparar V${f}.`,
      });
    } else if (fanMode === 'manual' && workingCount < 2) {
      alerts.push({
        id: 'crit-manual-under',
        level: 'critical',
        title: `Obligatorio prender ambos ventiladores: ${critReasons.join(' + ')}`,
        detail: 'Modo manual activo con menos de 2 ventiladores encendidos.',
      });
    } else {
      alerts.push({
        id: 'crit-stage2',
        level: 'critical',
        title: `Etapa 2 activa (2 ventiladores obligatorios): ${critReasons.join(' + ')}`,
        detail: 'Extracción máxima para normalizar el ambiente.',
      });
    }
  } else if (fan1Fault || fan2Fault) {
    const f = fan1Fault ? 1 : 2;
    const ok = fan1Fault ? 2 : 1;
    if (needed === 1) {
      alerts.push({
        id: `fault-backup-${f}`,
        level: 'critical',
        title: `Ventilador ${f} dañado / no responde — Ventilador ${ok} en respaldo obligatorio`,
        detail:
          fanMode === 'manual' && !(ok === 1 ? fan1 : fan2)
            ? `Enciende el ventilador ${ok} o pasa a AUTO para cubrir la demanda.`
            : `V${ok} cubre la extracción por ${warnReasons.join(', ') || 'temperatura/aire cercano al límite'}.`,
      });
    } else {
      alerts.push({
        id: `fault-idle-${f}`,
        level: 'warn',
        title: `Ventilador ${f} dañado / sin respuesta`,
        detail: `Ventilador ${ok} queda listo como respaldo obligatorio ante calor o gases.`,
      });
    }
  } else if (needed === 1) {
    if (fanMode === 'manual' && workingCount === 0) {
      alerts.push({
        id: 'warn-manual-off',
        level: 'warn',
        title: `Se recomienda encender 1 ventilador: ${warnReasons.join(', ') || 'cercano al límite'}`,
        detail: 'Modo manual activo con ambos ventiladores apagados.',
      });
    } else {
      alerts.push({
        id: 'info-stage1',
        level: 'info',
        title: `Etapa 1 activa: ${warnReasons.join(', ') || 'manteniendo estabilidad por histéresis'}`,
        detail: 'Un ventilador es suficiente mientras no alcance el umbral crítico.',
      });
    }
  }

  let summary = 'Ambiente dentro de rango · ambos ventiladores en espera.';
  if (fan1Fault && fan2Fault) summary = 'Sin ventilación operativa: revisar ambos relés / ventiladores.';
  else if (needed === 2) summary = `Demanda crítica (${critReasons.join(' + ')}) · 2 ventiladores obligatorios.`;
  else if (needed === 1 && (fan1Fault || fan2Fault)) {
    const f = fan1Fault ? 1 : 2;
    const ok = fan1Fault ? 2 : 1;
    summary = `Falla en V${f} · V${ok} activado como respaldo obligatorio.`;
  } else if (needed === 1) {
    summary = 'Demanda moderada · operando con 1 ventilador.';
  } else if (fan1Fault || fan2Fault) {
    const f = fan1Fault ? 1 : 2;
    const ok = fan1Fault ? 2 : 1;
    summary = `En espera · V${f} fuera de línea (respaldo asignado a V${ok}).`;
  }

  return { needed, recFan1, recFan2, summary, alerts };
}

function stepSimEnvironment(rangos, prev, prevAct, hasPrev, foodCfg = DEFAULT_FOOD_CONFIG) {
  const [tMin, tMax] = rangos.temperatura;
  const [hMin, hMax] = rangos.humedad;
  const nhMax = rangos.amoniaco[1];
  const co2Max = rangos.calidad_aire[1];
  const defaultFood = Number(Math.max(foodCfg.minKg, Math.min(foodCfg.maxKg, foodCfg.maxKg * 0.675)).toFixed(3));

  if (!hasPrev) {
    return {
      temperatura: Number(((tMin + tMax) / 2).toFixed(2)),
      humedad: 63.0,
      calidad_aire: 590,
      amoniaco: 6.2,
      luminosidad: 320,
      alimento: defaultFood,
    };
  }

  const fan1On = prevAct.fan1 && !prevAct.fan1Fault;
  const fan2On = prevAct.fan2 && !prevAct.fan2Fault;
  const fansOnCount = (fan1On ? 1 : 0) + (fan2On ? 1 : 0);

  const heatDelta = prevAct.calefactor ? 0.36 : 0;
  const coolDelta = fansOnCount * -0.34;
  const ambientDrift = 0.08 + (Math.random() - 0.38) * 0.25;
  const nextTemp = Math.max(tMin - 3.5, Math.min(tMax + 5.5, prev.temperatura + heatDelta + coolDelta + ambientDrift));

  const humDelta = fansOnCount * -0.5 + (Math.random() - 0.45) * 1.4;
  const nextHum = Math.max(hMin - 12, Math.min(hMax + 15, prev.humedad + humDelta));

  const nhDelta = 0.28 + fansOnCount * -0.75 + (Math.random() - 0.4) * 0.35;
  const nextNh = Math.max(0.5, Math.min(nhMax + 12, prev.amoniaco + nhDelta));

  const co2Delta = 11 + fansOnCount * -34 + (Math.random() - 0.45) * 14;
  const nextCo2 = Math.round(Math.max(410, Math.min(co2Max + 350, prev.calidad_aire + co2Delta)));

  const nextLux = Math.round(Math.max(20, Math.min(1000, prev.luminosidad + (Math.random() - 0.5) * 28)));

  let nextFood = prev.alimento > 0 && prev.alimento <= foodCfg.maxKg ? prev.alimento : defaultFood;
  if (prevAct.tolvaAbierta) {
    nextFood += 0.024 + Math.random() * 0.008;
  } else {
    nextFood -= 0.004 + Math.random() * 0.003;
  }
  nextFood = Math.max(0, Math.min(foodCfg.maxKg, nextFood));

  return {
    temperatura: Number(nextTemp.toFixed(2)),
    humedad: Number(nextHum.toFixed(1)),
    calidad_aire: nextCo2,
    amoniaco: Number(nextNh.toFixed(2)),
    luminosidad: nextLux,
    alimento: Number(nextFood.toFixed(3)),
  };
}

function stepSimWater(prevCm, bombaOn, hasPrev, maxWaterCm = DEFAULT_WATER_TANK_HEIGHT_CM) {
  const safeMax = maxWaterCm > 0 ? maxWaterCm : DEFAULT_WATER_TANK_HEIGHT_CM;
  if (!hasPrev) return Number((safeMax * 0.82).toFixed(2));
  const delta = bombaOn ? 0.9 + Math.random() * 0.3 : -(0.12 + Math.random() * 0.14);
  return Number(Math.max(0, Math.min(safeMax, prevCm + delta)).toFixed(2));
}

const SECTION_META = {
  dispositivos: { title: 'Nodos ESP32', desc: `Nodo objetivo actual sobre ${DEFAULT_MQTT_TOPIC} en ${DEFAULT_MQTT_URL}.` },
  actuadores: { title: 'Actuadores y relés', desc: 'Control de V1/V2, calefacción 12V, minibomba (HC-SR04) y servo MG996R (HX711).' },
  simulador: { title: 'Banco de simulación', desc: 'Escenarios aislados de prueba.' },
  eventos: { title: 'Bitácora local', desc: 'Registro cronológico local (REAL vs SIMULADOR).' },
  broker: { title: 'Broker e InfluxDB', desc: 'Mosquitto (1883 / 9001), Telegraf e InfluxDB (8086).' },
  config: { title: 'Configuración', desc: 'Usuarios, permisos, umbrales, calibración y respaldos.' },
};

function FeederAnimation({ value, max, isDanger }) {
  const safeMax = max > 0 ? max : 1;
  const percentage = Math.max(0, Math.min(100, (value / safeMax) * 100));
  const renderColor = isDanger ? '#ef4444' : '#f59e0b';

  return (
    <div className="relative flex h-[142px] items-end justify-center overflow-hidden pt-4">
      <svg viewBox="0 0 100 120" className="h-full w-full max-w-[140px] drop-shadow-[0_10px_20px_rgba(245,158,11,0.15)]">
        <path d="M 30 10 L 70 10 L 70 80 L 90 100 L 90 110 L 10 110 L 10 100 L 30 80 Z" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeLinejoin="round" />
        <clipPath id="feeder-clip">
          <path d="M 30 10 L 70 10 L 70 80 L 90 100 L 90 110 L 10 110 L 10 100 L 30 80 Z" />
        </clipPath>
        <rect
          x="0"
          y={120 - (percentage / 100) * 120}
          width="100"
          height="120"
          fill={renderColor}
          clipPath="url(#feeder-clip)"
          style={{ transition: 'y 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
        <path d="M 35 15 L 45 15 L 45 75 L 35 75 Z" fill="rgba(255,255,255,0.1)" />
      </svg>
      <div className="absolute top-1/2 text-center drop-shadow-md">
        <div className={`font-display text-xl font-bold tracking-tight ${isDanger ? 'text-red-100' : 'text-white'}`}>{percentage.toFixed(0)}%</div>
      </div>
    </div>
  );
}

function SemiGauge({ value, min, max, color, isDanger }) {
  const safeSpan = max - min > 0 ? max - min : 1;
  const percentage = Math.max(0, Math.min(100, ((value - min) / safeSpan) * 100));
  const angle = -90 + percentage * 1.8;
  const renderColor = isDanger ? '#ef4444' : color;

  return (
    <div className="relative flex h-[142px] items-end justify-center overflow-hidden pt-4">
      <svg viewBox="0 0 220 130" className="h-full w-full max-w-[240px]">
        <path d="M 20 110 A 90 90 0 0 1 200 110" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="12" strokeLinecap="round" />
        <path d="M 20 110 A 90 90 0 0 1 200 110" fill="none" stroke={renderColor} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${percentage * 2.83} 283`} />
        <line x1="110" y1="110" x2="110" y2="42" stroke="white" strokeWidth="3" strokeLinecap="round" transform={`rotate(${angle} 110 110)`} />
        <circle cx="110" cy="110" r="7" fill={renderColor} stroke="#08111f" strokeWidth="4" />
      </svg>
      <div className="absolute bottom-1 text-center">
        <div className={`font-display text-2xl font-semibold tracking-tight ${isDanger ? 'text-red-400' : 'text-white'}`}>{percentage.toFixed(0)}%</div>
        <div className="text-[10px] uppercase tracking-[.18em] text-slate-500">del rango</div>
      </div>
    </div>
  );
}

function SensorCard({
  metric,
  value,
  history,
  rangoIdeal,
  hasData,
  isSim,
  foodUnit = 'g',
  onChangeFoodUnit,
}) {
  const [showAltVisual, setShowAltVisual] = useState(false);
  const Icon = metric.icon;
  const isFood = metric.key === 'alimento';
  const unitCfg = isFood ? FOOD_UNITS[foodUnit] || FOOD_UNITS.g : null;
  const factor = unitCfg ? unitCfg.factor : 1;

  const displayValue = value * factor;
  const displayUnit = unitCfg ? unitCfg.label : metric.unit;
  const formatVal = unitCfg ? unitCfg.format : metric.format;
  const trendRaw = hasData && history.length > 1
    ? value - (history[history.length - 2][metric.key] ?? value)
    : 0;
  const trend = trendRaw * factor;
  const trendText = unitCfg ? Math.abs(trend).toFixed(unitCfg.trendDecimals) : Math.abs(trend).toFixed(2);

  const chartData = history.map((sample) => ({
    time: sample.time,
    value: Number(((sample[metric.key] ?? 0) * factor).toFixed(3)),
  }));

  const isDanger = hasData && (
    isFood
      ? value < rangoIdeal[0]
      : value < rangoIdeal[0] || value > rangoIdeal[1]
  );

  const baseColor = metric.color || metric.defaultColor;
  const activeColor = !hasData ? '#64748b' : isDanger ? '#ef4444' : baseColor;
  const softColor = !hasData
    ? 'rgba(100,116,139,0.12)'
    : isDanger
      ? 'rgba(239, 68, 68, 0.15)'
      : metric.softColor || `${baseColor}20`;

  const minLabel = isFood
    ? `${unitCfg.format(rangoIdeal[0] * factor)} ${unitCfg.label}`
    : `${rangoIdeal[0]}`;
  const maxLabel = isFood
    ? `${unitCfg.format(rangoIdeal[1] * factor)} ${unitCfg.label}`
    : `${rangoIdeal[1]}`;

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl border bg-[#101b2d]/90 p-5 shadow-2xl transition duration-300 ${
        isDanger
          ? 'border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.15)]'
          : 'border-white/[.08] hover:-translate-y-0.5 hover:border-white/[.18]'
      }`}
    >
      <div className="absolute inset-x-0 top-0 h-px opacity-70" style={{ backgroundColor: activeColor }} />
      <div
        className={`pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full blur-3xl transition duration-500 ${
          isDanger ? 'scale-150' : 'group-hover:scale-150'
        }`}
        style={{ backgroundColor: softColor }}
      />

      <div className="relative flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10" style={{ color: activeColor, backgroundColor: softColor }}>
            <Icon size={19} strokeWidth={1.8} className={isDanger ? 'animate-pulse' : ''} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[11px] font-medium uppercase tracking-[.18em] text-slate-500">Sensor</p>
              {isSim && (
                <span className="rounded border border-[#4ed7ff]/30 bg-[#4ed7ff]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#4ed7ff]">
                  SIM
                </span>
              )}
              {!hasData && (
                <span className="rounded border border-slate-600/40 bg-slate-700/30 px-1.5 py-0.5 text-[9px] font-bold text-slate-400">
                  ESPERANDO
                </span>
              )}
              {isDanger && (
                <span className="rounded border border-red-500/30 bg-red-500/20 px-1.5 py-0.5 text-[9px] font-bold text-red-400 animate-pulse">
                  ALERTA
                </span>
              )}
            </div>
            <h2 className={`mt-1 text-sm font-medium ${isDanger ? 'text-red-100' : 'text-slate-200'}`}>{metric.label}</h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isFood && onChangeFoodUnit && (
            <div
              role="group"
              aria-label="Unidad de alimento"
              className="inline-flex items-center rounded-lg border border-white/10 bg-[#0b1526] p-0.5"
            >
              {Object.keys(FOOD_UNITS).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onChangeFoodUnit(u)}
                  aria-pressed={foodUnit === u}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold leading-none transition ${
                    foodUnit === u
                      ? 'bg-[#f59e0b]/25 text-[#fbbf24]'
                      : 'text-slate-500 hover:text-slate-200'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowAltVisual(!showAltVisual)}
            className="rounded-lg border border-white/10 p-2 text-slate-500 transition hover:border-white/25 hover:text-white"
            title={showAltVisual ? 'Mostrar gráfica' : 'Mostrar visual alternativo'}
          >
            <Gauge size={15} />
          </button>
        </div>
      </div>

      <div className="relative mt-5 flex items-end gap-2">
        <span className={`font-display text-4xl font-semibold tracking-tight ${!hasData ? 'text-slate-500' : isDanger ? 'text-red-400' : 'text-white'}`}>
          {hasData ? formatVal(displayValue) : '—'}
        </span>
        {hasData && (
          <span className={`mb-1 text-sm ${isDanger ? 'text-red-400/70' : 'text-slate-500'}`}>{displayUnit}</span>
        )}
        {hasData && (
          <span className={`mb-1 ml-auto flex items-center gap-1 text-xs font-medium ${trend >= 0 ? (isDanger ? 'text-red-300' : 'text-emerald-300') : (isDanger ? 'text-red-300' : 'text-blue-300')}`}>
            {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {trendText}
          </span>
        )}
      </div>

      <div className="mt-4 h-[150px]">
        {!hasData ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-white/[.07] bg-black/10 text-xs text-slate-500">
            Sin lecturas del ESP32 todavía
          </div>
        ) : isFood && showAltVisual ? (
          <FeederAnimation value={value} max={rangoIdeal[1]} isDanger={isDanger} />
        ) : showAltVisual ? (
          <SemiGauge
            value={displayValue}
            min={metric.min * factor}
            max={metric.max * factor}
            color={baseColor}
            isDanger={isDanger}
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 12, right: 0, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id={`fill-${metric.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={activeColor} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={activeColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,.05)" />
              <XAxis dataKey="time" hide />
              <YAxis domain={['auto', 'auto']} hide />
              <Tooltip
                formatter={(v) => [`${formatVal(Number(v))} ${displayUnit}`, metric.label]}
                contentStyle={{ background: '#111d31', border: isDanger ? '1px solid #ef4444' : '1px solid rgba(255,255,255,.12)', borderRadius: 10, fontSize: 11 }}
                labelStyle={{ color: '#8491a8' }}
                itemStyle={{ color: activeColor }}
              />
              <Area type="monotone" dataKey="value" stroke={activeColor} strokeWidth={isDanger ? 3 : 2} fill={`url(#fill-${metric.key})`} dot={false} isAnimationActive />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="relative mt-2 flex justify-between text-[10px] uppercase tracking-[.15em] text-slate-500">
        <span className={hasData && value < rangoIdeal[0] ? 'font-bold text-red-400' : ''}>mín {minLabel}</span>
        <span className={!isFood && hasData && value > rangoIdeal[1] ? 'font-bold text-red-400' : ''}>máx {maxLabel}</span>
      </div>
    </article>
  );
}

function formatSnoozeLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`;
}

function PermissionLockedCard({ role, title, permKey, onOpenConfig }) {
  return (
    <section className="py-10">
      <div className="mx-auto max-w-xl rounded-3xl border border-[#ffcf5a]/35 bg-[#0f1e34]/95 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ffcf5a]/30 bg-[#ffcf5a]/10 text-[#ffcf5a]">
          <Lock size={22} />
        </div>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[.2em] text-[#ffcf5a]">
          Permiso requerido
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">{title}</h1>
        <p className="mt-2 text-sm text-slate-400">
          El rol activo (<strong className="text-white">{role}</strong>) no tiene habilitado el permiso{' '}
          <code className="font-mono text-[#ffcf5a]">{permKey}</code>. Actívalo como permiso especial en Configuración o cambia de usuario.
        </p>
        <button
          type="button"
          onClick={onOpenConfig}
          className="mt-6 rounded-xl bg-[#ffe600] px-5 py-2.5 text-xs font-bold text-[#1d1800] transition hover:bg-[#ffed4a]"
        >
          Abrir Usuarios y permisos
        </button>
      </div>
    </section>
  );
}

const IS_LOCALHOST =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

function App() {
  const [activeSection, setActiveSection] = useState('tablero');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ===== CONFIGURACIÓN DINÁMICA (usuarios, permisos, umbrales, MQTT y calibración) =====
  const [appSettings, setAppSettings] = useState(loadAppSettings);
  const [sidebarPinned, setSidebarPinned] = useState(() => Boolean(appSettings.pinSidebarDefault));
  const [permNotice, setPermNotice] = useState('');
  const permTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(appSettings));
    } catch {
      // Sin acceso a localStorage
    }
  }, [appSettings]);

  useEffect(() => () => {
    if (permTimerRef.current) clearTimeout(permTimerRef.current);
  }, []);

  const mqttUrl = appSettings.mqttUrl || DEFAULT_MQTT_URL;
  const mqttTopic = appSettings.mqttTopic || DEFAULT_MQTT_TOPIC;
  const maxHistory = Math.max(10, Number(appSettings.maxHistory) || DEFAULT_MAX_HISTORY);
  const waterTankHeightCm = Number(appSettings.waterTankHeightCm) || DEFAULT_WATER_TANK_HEIGHT_CM;
  const waterMinAlertPct = Number.isFinite(Number(appSettings.waterMinAlertPct)) ? Number(appSettings.waterMinAlertPct) : DEFAULT_WATER_MIN_ALERT_PCT;
  const waterStopPct = Number.isFinite(Number(appSettings.waterStopPct)) ? Number(appSettings.waterStopPct) : DEFAULT_WATER_STOP_PCT;

  const foodConfig = useMemo(() => ({
    minKg: (Number(appSettings.foodMinG) || 30) / 1000,
    maxKg: (Number(appSettings.foodMaxG) || 200) / 1000,
    refillLowKg: (Number(appSettings.foodRefillLowG) || 30) / 1000,
    refillHighKg: (Number(appSettings.foodRefillHighG) || 165) / 1000,
  }), [appSettings.foodMinG, appSettings.foodMaxG, appSettings.foodRefillLowG, appSettings.foodRefillHighG]);

  const liveWeeklyRanges = useMemo(
    () => buildWeeklyRanges(appSettings.weeklyRanges, foodConfig),
    [appSettings.weeklyRanges, foodConfig]
  );

  const dynamicMetricDefinitions = useMemo(
    () => metricDefinitions.map((m) => (m.key === 'alimento' ? { ...m, max: foodConfig.maxKg } : m)),
    [foodConfig.maxKg]
  );

  const activeUser = useMemo(
    () => appSettings.users.find((u) => u.id === appSettings.activeUserId) || appSettings.users[0],
    [appSettings.users, appSettings.activeUserId]
  );

  const can = (permKey) => hasPermission(activeUser, permKey);

  const denyIfNeeded = (permKey, msg) => {
    if (can(permKey)) return false;
    setPermNotice(
      msg || `Tu rol "${activeUser?.rol}" no tiene permiso (${permKey}). Cambia de usuario o habilítalo en Configuración.`
    );
    if (permTimerRef.current) clearTimeout(permTimerRef.current);
    permTimerRef.current = setTimeout(() => setPermNotice(''), 4200);
    return true;
  };

  const [dataMode, setDataMode] = useState(IS_LOCALHOST ? 'real' : 'simulador');
  const [foodUnit, setFoodUnit] = useState(() => {
    try {
      const saved = localStorage.getItem(FOOD_UNIT_KEY);
      return saved && FOOD_UNITS[saved] ? saved : 'g';
    } catch {
      return 'g';
    }
  });

  const handleChangeFoodUnit = (unit) => {
    setFoodUnit(unit);
    try {
      localStorage.setItem(FOOD_UNIT_KEY, unit);
    } catch {
      // Sin acceso a localStorage
    }
  };

  const [lotes, setLotes] = useState(() => {
    try {
      const saved = localStorage.getItem(LOTES_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : LOTES_INICIALES;
    } catch {
      return LOTES_INICIALES;
    }
  });
  const [activeLotId, setActiveLotId] = useState(() => lotes[0]?.id ?? '');
  const [lotModal, setLotModal] = useState(null);

  const activeLot = lotes.find((l) => l.id === activeLotId) ?? lotes[0];

  const [semanaActual, setSemanaActual] = useState(() =>
    semanaDesdeDias(calcularDiasEdad(activeLot?.fechaIngreso))
  );

  useEffect(() => {
    try {
      localStorage.setItem(LOTES_STORAGE_KEY, JSON.stringify(lotes));
    } catch (e) {
      console.warn('No se pudieron guardar los lotes en localStorage:', e);
    }
  }, [lotes]);

  const handleSelectLot = (lotId) => {
    setActiveLotId(lotId);
    const target = lotes.find((l) => l.id === lotId);
    if (target) setSemanaActual(semanaDesdeDias(calcularDiasEdad(target.fechaIngreso)));
  };

  const handleSaveLot = (lotData) => {
    if (denyIfNeeded('gestionarLotes', 'Tu rol no puede crear ni editar lotes.')) return;
    setLotes((prev) => {
      const exists = prev.some((l) => l.id === lotData.id);
      return exists ? prev.map((l) => (l.id === lotData.id ? lotData : l)) : [...prev, lotData];
    });
    setActiveLotId(lotData.id);
    setSemanaActual(semanaDesdeDias(calcularDiasEdad(lotData.fechaIngreso)));
    setLotModal(null);
  };

  const handleDeleteLot = (lotId) => {
    if (denyIfNeeded('gestionarLotes', 'Tu rol no puede eliminar lotes.')) return;
    const remaining = lotes.filter((l) => l.id !== lotId);
    if (remaining.length === 0) return;
    setLotes(remaining);
    if (activeLotId === lotId) {
      setActiveLotId(remaining[0].id);
      setSemanaActual(semanaDesdeDias(calcularDiasEdad(remaining[0].fechaIngreso)));
    }
    setLotModal(null);
  };

  // Estado aislado: REAL (MQTT -> sesión + InfluxDB)
  const [realTelemetry, setRealTelemetry] = useState(initialTelemetry);
  const [realHistory, setRealHistory] = useState([]);
  const [realLog, setRealLog] = useState([]);
  const [hasRealData, setHasRealData] = useState(false);
  const [realWaterCm, setRealWaterCm] = useState(null);
  const [hasRealWater, setHasRealWater] = useState(false);
  const [realLastUpdate, setRealLastUpdate] = useState('Esperando señal');
  const [realActuators, setRealActuators] = useState(initialActuators);
  const [realPeligroModal, setRealPeligroModal] = useState(false);
  const [connection, setConnection] = useState(IS_LOCALHOST ? 'connecting' : 'offline');

  const [realNodeMeta, setRealNodeMeta] = useState(null);
  const [realPacketCount, setRealPacketCount] = useState(0);
  const [lastRealMsgTs, setLastRealMsgTs] = useState(null);

  // Estado aislado: SIMULADOR (nunca publica por MQTT ni toca InfluxDB)
  const [simTelemetry, setSimTelemetry] = useState(initialTelemetry);
  const [simHistory, setSimHistory] = useState([]);
  const [simLog, setSimLog] = useState([]);
  const [hasSimData, setHasSimData] = useState(false);
  const [simWaterCm, setSimWaterCm] = useState(() => Number((waterTankHeightCm * 0.82).toFixed(2)));
  const [hasSimWater, setHasSimWater] = useState(false);
  const [simLastUpdate, setSimLastUpdate] = useState('Listo para simular');
  const [simActuators, setSimActuators] = useState(initialActuators);
  const [simNotice, setSimNotice] = useState('');

  // ===== MOTOR DE ALARMAS (aislado REAL vs SIMULADOR) =====
  const [alarmRules, setAlarmRules] = useState(loadAlarmRules);
  const [realAlarms, setRealAlarms] = useState(loadRealAlarms);
  const [simAlarms, setSimAlarms] = useState([]);
  const [preventedFalseReal, setPreventedFalseReal] = useState(0);
  const [preventedFalseSim, setPreventedFalseSim] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [snoozedToasts, setSnoozedToasts] = useState({});
  const [toastClock, setToastClock] = useState(() => Date.now());

  useEffect(() => {
    try {
      localStorage.setItem(ALARM_RULES_STORAGE_KEY, JSON.stringify(alarmRules));
    } catch {
      // Sin acceso a localStorage
    }
  }, [alarmRules]);

  useEffect(() => {
    try {
      localStorage.setItem(REAL_ALARMS_STORAGE_KEY, JSON.stringify(realAlarms.slice(0, 200)));
    } catch {
      // Sin acceso a localStorage
    }
  }, [realAlarms]);

  const [advertenciaOptima, setAdvertenciaOptima] = useState(false);
  const [realTestWarning, setRealTestWarning] = useState(null);

  const shouldConnectMqtt = IS_LOCALHOST || dataMode === 'real';

  const mqttClientRef = useRef(null);
  const shouldConnectMqttRef = useRef(shouldConnectMqtt);
  const dataModeRef = useRef(dataMode);
  const activeLotCodeRef = useRef(activeLot?.codigo ?? '—');
  const semanaRef = useRef(semanaActual);
  const foodUnitRef = useRef(foodUnit);
  const connectionRef = useRef(connection);
  const alarmRulesRef = useRef(alarmRules);
  const soundEnabledRef = useRef(soundEnabled);

  const appSettingsRef = useRef(appSettings);
  const liveWeeklyRangesRef = useRef(liveWeeklyRanges);
  const foodConfigRef = useRef(foodConfig);
  const waterTankHeightCmRef = useRef(waterTankHeightCm);
  const waterMinAlertPctRef = useRef(waterMinAlertPct);
  const waterStopPctRef = useRef(waterStopPct);
  const maxHistoryRef = useRef(maxHistory);

  const realTelemetryRef = useRef(realTelemetry);
  const realActuatorsRef = useRef(realActuators);
  const realWaterCmRef = useRef(realWaterCm);
  const hasRealDataRef = useRef(hasRealData);
  const hasRealWaterRef = useRef(hasRealWater);
  const realAlarmsRef = useRef(realAlarms);

  const simTelemetryRef = useRef(simTelemetry);
  const simWaterCmRef = useRef(simWaterCm);
  const simActuatorsRef = useRef(simActuators);
  const hasSimDataRef = useRef(hasSimData);
  const hasSimWaterRef = useRef(hasSimWater);
  const simAlarmsRef = useRef(simAlarms);

  useEffect(() => { shouldConnectMqttRef.current = shouldConnectMqtt; }, [shouldConnectMqtt]);
  useEffect(() => { dataModeRef.current = dataMode; }, [dataMode]);
  useEffect(() => { activeLotCodeRef.current = activeLot?.codigo ?? '—'; }, [activeLot?.codigo]);
  useEffect(() => { semanaRef.current = semanaActual; }, [semanaActual]);
  useEffect(() => { foodUnitRef.current = foodUnit; }, [foodUnit]);
  useEffect(() => { connectionRef.current = connection; }, [connection]);
  useEffect(() => { alarmRulesRef.current = alarmRules; }, [alarmRules]);
  useEffect(() => { soundEnabledRef.current = soundEnabled; }, [soundEnabled]);

  useEffect(() => { appSettingsRef.current = appSettings; }, [appSettings]);
  useEffect(() => { liveWeeklyRangesRef.current = liveWeeklyRanges; }, [liveWeeklyRanges]);
  useEffect(() => { foodConfigRef.current = foodConfig; }, [foodConfig]);
  useEffect(() => { waterTankHeightCmRef.current = waterTankHeightCm; }, [waterTankHeightCm]);
  useEffect(() => { waterMinAlertPctRef.current = waterMinAlertPct; }, [waterMinAlertPct]);
  useEffect(() => { waterStopPctRef.current = waterStopPct; }, [waterStopPct]);
  useEffect(() => { maxHistoryRef.current = maxHistory; }, [maxHistory]);

  useEffect(() => { realTelemetryRef.current = realTelemetry; }, [realTelemetry]);
  useEffect(() => { realActuatorsRef.current = realActuators; }, [realActuators]);
  useEffect(() => { realWaterCmRef.current = realWaterCm; }, [realWaterCm]);
  useEffect(() => { hasRealDataRef.current = hasRealData; }, [hasRealData]);
  useEffect(() => { hasRealWaterRef.current = hasRealWater; }, [hasRealWater]);
  useEffect(() => { realAlarmsRef.current = realAlarms; }, [realAlarms]);

  useEffect(() => { simTelemetryRef.current = simTelemetry; }, [simTelemetry]);
  useEffect(() => { simWaterCmRef.current = simWaterCm; }, [simWaterCm]);
  useEffect(() => { simActuatorsRef.current = simActuators; }, [simActuators]);
  useEffect(() => { hasSimDataRef.current = hasSimData; }, [hasSimData]);
  useEffect(() => { hasSimWaterRef.current = hasSimWater; }, [hasSimWater]);
  useEffect(() => { simAlarmsRef.current = simAlarms; }, [simAlarms]);

  // Evaluador continuo cada 1 segundo (retardos anti-falsas alarmas + histéresis)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setToastClock(now);
      const rangosActuales = liveWeeklyRangesRef.current[semanaRef.current];
      if (!rangosActuales) return;
      const foodUnitCfg = FOOD_UNITS[foodUnitRef.current] || FOOD_UNITS.g;

      if (
        shouldConnectMqttRef.current &&
        (hasRealDataRef.current || connectionRef.current === 'offline' || realAlarmsRef.current.length > 0)
      ) {
        const resReal = evaluateRulesTick({
          prevAlarms: realAlarmsRef.current,
          rules: alarmRulesRef.current,
          telemetry: realTelemetryRef.current,
          rangos: rangosActuales,
          actuators: realActuatorsRef.current,
          hasData: hasRealDataRef.current,
          hasWater: hasRealWaterRef.current,
          waterCm: realWaterCmRef.current,
          waterMaxCm: waterTankHeightCmRef.current,
          waterMinAlertPct: waterMinAlertPctRef.current,
          foodConfig: foodConfigRef.current,
          foodUnitCfg,
          connection: connectionRef.current,
          origen: 'REAL',
          lote: activeLotCodeRef.current,
          now,
        });
        realAlarmsRef.current = resReal.nextAlarms;
        setRealAlarms(resReal.nextAlarms);
        if (resReal.preventedDelta > 0) setPreventedFalseReal((c) => c + resReal.preventedDelta);
        if (soundEnabledRef.current && resReal.newlyActivated.length > 0) {
          if (resReal.newlyActivated.some((a) => a.severity === 'critica')) playAlertChime('critica');
          else if (resReal.newlyActivated.some((a) => a.severity === 'alerta')) playAlertChime('alerta');
        }
      }

      if (dataModeRef.current === 'simulador' && (hasSimDataRef.current || simAlarmsRef.current.length > 0)) {
        const resSim = evaluateRulesTick({
          prevAlarms: simAlarmsRef.current,
          rules: alarmRulesRef.current,
          telemetry: simTelemetryRef.current,
          rangos: rangosActuales,
          actuators: simActuatorsRef.current,
          hasData: hasSimDataRef.current,
          hasWater: hasSimWaterRef.current,
          waterCm: simWaterCmRef.current,
          waterMaxCm: waterTankHeightCmRef.current,
          waterMinAlertPct: waterMinAlertPctRef.current,
          foodConfig: foodConfigRef.current,
          foodUnitCfg,
          connection: 'connected',
          origen: 'SIMULADOR',
          lote: activeLotCodeRef.current,
          now,
        });
        simAlarmsRef.current = resSim.nextAlarms;
        setSimAlarms(resSim.nextAlarms);
        if (soundEnabledRef.current && resSim.newlyActivated.length > 0) {
          if (resSim.newlyActivated.some((a) => a.severity === 'critica')) playAlertChime('critica');
          else if (resSim.newlyActivated.some((a) => a.severity === 'alerta')) playAlertChime('alerta');
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Conexión MQTT dinámica (solo en localhost o si el usuario activa REAL)
  useEffect(() => {
    if (!shouldConnectMqtt) {
      mqttClientRef.current = null;
      setConnection('offline');
      return undefined;
    }

    setConnection('connecting');
    const client = mqtt.connect(mqttUrl, { reconnectPeriod: 3000, connectTimeout: 5000 });
    mqttClientRef.current = client;

    client.on('connect', () => {
      setConnection('connected');
      client.subscribe(mqttTopic);
    });
    client.on('reconnect', () => setConnection('connecting'));
    client.on('offline', () => setConnection('offline'));
    client.on('error', () => setConnection('offline'));

    client.on('message', (topic, payload) => {
      if (topic !== mqttTopic) return;
      try {
        const parsed = JSON.parse(payload.toString());
        if (parsed.alerta_override !== undefined) setRealPeligroModal(Boolean(parsed.alerta_override));

        const nextAct = { ...realActuatorsRef.current };
        if (parsed.estado_calefactor !== undefined) nextAct.calefactor = Boolean(parsed.estado_calefactor);
        if (parsed.estado_fan1 !== undefined) nextAct.fan1 = Boolean(parsed.estado_fan1);
        else if (parsed.estado_extractor !== undefined) nextAct.fan1 = Boolean(parsed.estado_extractor);
        if (parsed.estado_fan2 !== undefined) nextAct.fan2 = Boolean(parsed.estado_fan2);
        if (parsed.falla_fan1 !== undefined) nextAct.fan1Fault = Boolean(parsed.falla_fan1);
        if (parsed.falla_fan2 !== undefined) nextAct.fan2Fault = Boolean(parsed.falla_fan2);
        if (parsed.estado_bomba !== undefined) nextAct.bomba = Boolean(parsed.estado_bomba);
        if (parsed.estado_tolva !== undefined) nextAct.tolvaAbierta = Boolean(parsed.estado_tolva);
        else if (parsed.servo_angulo !== undefined) nextAct.tolvaAbierta = Number(parsed.servo_angulo) > 10;

        realActuatorsRef.current = nextAct;
        setRealActuators(nextAct);

        const maxWaterCm = waterTankHeightCmRef.current;
        let waterNext = realWaterCmRef.current;
        let parsedWater = null;
        if (parsed.nivel_agua_cm !== undefined) parsedWater = Number(parsed.nivel_agua_cm);
        else if (parsed.agua_cm !== undefined) parsedWater = Number(parsed.agua_cm);
        else if (parsed.distancia_agua_cm !== undefined) parsedWater = Math.max(0, maxWaterCm - Number(parsed.distancia_agua_cm));
        else if (parsed.nivel_agua !== undefined) parsedWater = (Math.max(0, Math.min(100, Number(parsed.nivel_agua))) / 100) * maxWaterCm;

        if (parsedWater !== null && Number.isFinite(parsedWater)) {
          waterNext = Math.max(0, Math.min(maxWaterCm, parsedWater));
          realWaterCmRef.current = waterNext;
          setRealWaterCm(waterNext);
          setHasRealWater(true);
        }

        const next = {
          temperatura: Number(parsed.temperatura ?? 0),
          humedad: Number(parsed.humedad ?? 0),
          calidad_aire: Number(parsed.calidad_aire ?? 0),
          amoniaco: Number(parsed.amoniaco ?? 0),
          luminosidad: Number(parsed.luminosidad ?? 0),
          alimento: Number(parsed.alimento ?? 0),
        };

        setRealTelemetry(next);
        setHasRealData(true);
        setRealHistory((current) => [...current, createSample(next)].slice(-maxHistoryRef.current));
        setRealLog((current) => [
          ...current,
          createLogEntry('REAL', activeLotCodeRef.current, next, waterNext, nextAct, Date.now(), maxWaterCm),
        ].slice(-MAX_LOG_ROWS));

        setRealPacketCount((c) => c + 1);
        setLastRealMsgTs(Date.now());
        if (
          parsed.rssi !== undefined ||
          parsed.uptime_s !== undefined ||
          parsed.free_heap_kb !== undefined ||
          parsed.flash_mb !== undefined ||
          parsed.fw_version !== undefined ||
          parsed.ip !== undefined ||
          parsed.mac !== undefined
        ) {
          setRealNodeMeta((prev) => ({
            rssi: parsed.rssi !== undefined ? Number(parsed.rssi) : prev?.rssi ?? null,
            uptimeSec: parsed.uptime_s !== undefined ? Number(parsed.uptime_s) : prev?.uptimeSec ?? null,
            freeHeapKb: parsed.free_heap_kb !== undefined ? Number(parsed.free_heap_kb) : prev?.freeHeapKb ?? null,
            flashMb: parsed.flash_mb !== undefined ? Number(parsed.flash_mb) : prev?.flashMb ?? null,
            fwVersion: parsed.fw_version !== undefined ? String(parsed.fw_version) : prev?.fwVersion ?? null,
            ip: parsed.ip !== undefined ? String(parsed.ip) : prev?.ip ?? null,
            mac: parsed.mac !== undefined ? String(parsed.mac) : prev?.mac ?? null,
          }));
        }

        setRealLastUpdate(new Date().toLocaleTimeString());

        if (dataModeRef.current === 'simulador') {
          setSimNotice('ESP32 transmitiendo en línea mientras simulas.');
        }
      } catch (e) {
        console.error('Error leyendo JSON MQTT:', e);
      }
    });

    return () => {
      client.end(true);
      mqttClientRef.current = null;
    };
  }, [mqttUrl, mqttTopic, shouldConnectMqtt]);

  const runSimStep = () => {
    const cfg = appSettingsRef.current;
    const rangosSim = liveWeeklyRangesRef.current[semanaRef.current];
    if (!rangosSim) return;
    const foodCfg = foodConfigRef.current;
    const maxWaterCm = waterTankHeightCmRef.current;
    const minWaterPct = waterMinAlertPctRef.current;
    const stopWaterPct = waterStopPctRef.current;
    const prevAct = simActuatorsRef.current;

    const nextT = stepSimEnvironment(rangosSim, simTelemetryRef.current, prevAct, hasSimDataRef.current, foodCfg);
    const nextW = stepSimWater(simWaterCmRef.current, prevAct.bomba, hasSimWaterRef.current, maxWaterCm);
    const waterPct = (nextW / maxWaterCm) * 100;

    const nextAct = { ...prevAct };

    if (nextAct.heatMode === 'auto') {
      const heatHyst = Number.isFinite(Number(cfg.heaterHysteresisC)) ? Number(cfg.heaterHysteresisC) : 1.0;
      if (nextT.temperatura < rangosSim.temperatura[0]) nextAct.calefactor = true;
      else if (nextT.temperatura >= rangosSim.temperatura[0] + heatHyst) nextAct.calefactor = false;
    }

    if (nextAct.fanMode === 'auto') {
      const ev = evaluarVentilacion(nextT, rangosSim, nextAct, true, cfg);
      nextAct.fan1 = ev.recFan1;
      nextAct.fan2 = ev.recFan2;
    }

    if (nextAct.bombaMode === 'auto') {
      if (waterPct < minWaterPct) nextAct.bomba = true;
      else if (waterPct >= stopWaterPct) nextAct.bomba = false;
    }

    if (nextAct.tolvaMode === 'auto') {
      if (nextT.alimento <= foodCfg.refillLowKg) nextAct.tolvaAbierta = true;
      else if (nextT.alimento >= foodCfg.refillHighKg) nextAct.tolvaAbierta = false;
    }

    simTelemetryRef.current = nextT;
    simWaterCmRef.current = nextW;
    simActuatorsRef.current = nextAct;
    hasSimDataRef.current = true;
    hasSimWaterRef.current = true;

    setSimTelemetry(nextT);
    setSimWaterCm(nextW);
    setSimActuators(nextAct);
    setHasSimData(true);
    setHasSimWater(true);
    setSimHistory((current) => [...current, createSample(nextT)].slice(-maxHistoryRef.current));
    setSimLog((current) => [
      ...current,
      createLogEntry('SIMULADOR', activeLotCodeRef.current, nextT, nextW, nextAct, Date.now(), maxWaterCm),
    ].slice(-MAX_LOG_ROWS));
    setSimLastUpdate(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    if (dataMode !== 'simulador') return undefined;
    const initTimer = setTimeout(runSimStep, 80);
    const timer = setInterval(runSimStep, 2000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [dataMode, semanaActual]);

  const publishRealCommand = (subtopic, payload) => {
    const client = mqttClientRef.current;
    if (client && client.connected) {
      client.publish(mqttTopic.replace('telemetria', subtopic), payload);
      return true;
    }
    console.warn(`Broker MQTT desconectado; no se envió ${subtopic}=${payload}`);
    return false;
  };

  const isSim = dataMode === 'simulador';

  const warnIfReal = (actionName) => {
    if (isSim) return false;
    setRealTestWarning(actionName);
    return true;
  };

  const rangos = liveWeeklyRanges[semanaActual];
  const telemetry = isSim ? simTelemetry : realTelemetry;
  const history = isSim ? simHistory : realHistory;
  const hasData = isSim ? hasSimData : hasRealData;
  const waterCm = isSim ? simWaterCm : realWaterCm;
  const hasWater = isSim ? hasSimWater : hasRealWater;
  const lastUpdate = isSim ? simLastUpdate : realLastUpdate;
  const actuators = isSim ? simActuators : realActuators;
  const peligroModal = !isSim && realPeligroModal;
  const currentAlarms = isSim ? simAlarms : realAlarms;
  const currentPrevented = isSim ? preventedFalseSim : preventedFalseReal;

  const fanEval = useMemo(
    () =>
      evaluarVentilacion(telemetry, rangos, actuators, hasData, {
        fanTempHysteresisC: appSettings.fanTempHysteresisC,
        fanNh3HysteresisPpm: appSettings.fanNh3HysteresisPpm,
        fanCo2HysteresisPpm: appSettings.fanCo2HysteresisPpm,
      }),
    [
      telemetry,
      rangos,
      actuators,
      hasData,
      appSettings.fanTempHysteresisC,
      appSettings.fanNh3HysteresisPpm,
      appSettings.fanCo2HysteresisPpm,
    ]
  );

  // Alarmas activas sin reconocer ordenadas por prioridad para la pila flotante
  const activeUnacked = useMemo(
    () =>
      currentAlarms
        .filter((a) => a.state === 'active')
        .sort((a, b) => {
          const oa = SEVERITY_META[a.severity]?.order ?? 2;
          const ob = SEVERITY_META[b.severity]?.order ?? 2;
          if (oa !== ob) return oa - ob;
          return (b.activatedAt || b.startedAt || 0) - (a.activatedAt || a.startedAt || 0);
        }),
    [currentAlarms]
  );

  const { visibleToasts, snoozedActive } = useMemo(() => {
    const visible = [];
    const snoozed = [];
    for (const a of activeUnacked) {
      const s = snoozedToasts[a.id];
      if (s && toastClock < s.until) {
        if (a.severity !== 'informativa' || s.type !== 'hide') {
          snoozed.push({ alarm: a, info: s });
        }
      } else {
        visible.push(a);
      }
    }
    return { visibleToasts: visible, snoozedActive: snoozed };
  }, [activeUnacked, snoozedToasts, toastClock]);

  const activeInfoKey = useMemo(
    () =>
      currentAlarms
        .filter((a) => a.severity === 'informativa' && a.state === 'active' && !snoozedToasts[a.id])
        .map((a) => a.id)
        .sort()
        .join(','),
    [currentAlarms, snoozedToasts]
  );

  useEffect(() => {
    if (!activeInfoKey) return undefined;
    const infoIds = activeInfoKey.split(',');
    const t = setTimeout(() => {
      setSnoozedToasts((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const id of infoIds) {
          if (!next[id]) {
            next[id] = { until: Infinity, type: 'hide' };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 12000);
    return () => clearTimeout(t);
  }, [activeInfoKey]);

  useEffect(() => {
    const crit = activeUnacked.filter((a) => a.severity === 'critica').length;
    const warn = activeUnacked.filter((a) => a.severity === 'alerta').length;
    if (crit > 0) document.title = `(${crit}) Crítica · PolloTech`;
    else if (warn > 0) document.title = `(${warn}) Alerta · PolloTech`;
    else document.title = 'PolloTech · Panel IoT';
  }, [activeUnacked]);

  const handleSnoozeToast = (alarm) => {
    if (alarm.severity === 'informativa') {
      setSnoozedToasts((prev) => ({
        ...prev,
        [alarm.id]: { until: Infinity, type: 'hide' },
      }));
      return;
    }
    const durationMs = alarm.severity === 'critica' ? 2 * 60 * 1000 : 5 * 60 * 1000;
    setSnoozedToasts((prev) => ({
      ...prev,
      [alarm.id]: { until: Date.now() + durationMs, type: 'snooze' },
    }));
  };

  const handleShowSnoozed = () => {
    setSnoozedToasts((prev) => {
      const next = { ...prev };
      for (const { alarm } of snoozedActive) {
        delete next[alarm.id];
      }
      return next;
    });
  };

  const handleAcknowledgeAlarm = (alarmId, note) => {
    const patch = (list) =>
      list.map((a) => (a.id === alarmId ? { ...a, state: 'acknowledged', ackAt: Date.now(), ackNote: note } : a));
    if (isSim) {
      setSimAlarms((prev) => {
        const next = patch(prev);
        simAlarmsRef.current = next;
        return next;
      });
    } else {
      setRealAlarms((prev) => {
        const next = patch(prev);
        realAlarmsRef.current = next;
        return next;
      });
    }
  };

  const handleResolveDemoAlarm = (alarmId) => {
    if (!isSim) return;
    setSimAlarms((prev) => {
      const next = prev.map((a) => (a.id === alarmId ? { ...a, state: 'resolved', resolvedAt: Date.now() } : a));
      simAlarmsRef.current = next;
      return next;
    });
  };

  const handleTriggerDemoAlarms = () => {
    if (warnIfReal('cargar el escenario demo de alarmas')) return;
    const pack = buildDemoAlarmPack(rangos, activeLot?.codigo ?? '—');
    setSimAlarms((prev) => {
      const prevResolved = prev.filter((a) => a.state === 'resolved');
      const next = [...pack, ...prevResolved].slice(0, 220);
      simAlarmsRef.current = next;
      return next;
    });
    setSnoozedToasts((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (k.startsWith('demo-') || k.startsWith('SIMULADOR-')) delete next[k];
      }
      return next;
    });
    if (soundEnabled) playAlertChime('critica');
    setSimNotice('Escenario animado de alarmas cargado solo en memoria SIM.');
  };

  const handleClearSimAlarms = () => {
    simAlarmsRef.current = [];
    setSimAlarms([]);
    setPreventedFalseSim(0);
    setSnoozedToasts((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (k.startsWith('demo-') || k.startsWith('SIMULADOR-')) delete next[k];
      }
      return next;
    });
  };

  const handleUpdateRule = (ruleId, patch) => {
    setAlarmRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)));
  };

  const handleResetRules = () => {
    setAlarmRules(DEFAULT_ALARM_RULES);
  };

  const ejecutarCalefaccion = (encender) => {
    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, calefactor: encender, heatMode: 'manual' };
        simActuatorsRef.current = next;
        return next;
      });
      setSimNotice(`Calefacción ${encender ? 'ON' : 'OFF'} en manual (hardware real bloqueado).`);
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, calefactor: encender, heatMode: 'manual' };
        realActuatorsRef.current = next;
        return next;
      });
      publishRealCommand('control/calefactor', encender ? 'ON' : 'OFF');
    }
    setAdvertenciaOptima(false);
  };

  const handleToggleCalefactor = () => {
    if (denyIfNeeded('forzarManual', 'Tu rol no puede forzar la calefacción manualmente.')) return;
    if (!actuators.calefactor && hasData && telemetry.temperatura >= rangos.temperatura[0]) {
      setAdvertenciaOptima(true);
    } else {
      ejecutarCalefaccion(!actuators.calefactor);
    }
  };

  const handleToggleHeatMode = () => {
    const nextMode = actuators.heatMode === 'auto' ? 'manual' : 'auto';
    if (nextMode === 'manual' && denyIfNeeded('forzarManual', 'Tu rol no puede pasar calefacción a modo manual.')) return;
    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, heatMode: nextMode };
        simActuatorsRef.current = next;
        return next;
      });
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, heatMode: nextMode };
        realActuatorsRef.current = next;
        return next;
      });
    }
  };

  const handleToggleFan = (num) => {
    if (denyIfNeeded('forzarManual', 'Tu rol no puede forzar los ventiladores manualmente.')) return;
    const isFault = num === 1 ? actuators.fan1Fault : actuators.fan2Fault;
    if (isFault) return;
    const key = num === 1 ? 'fan1' : 'fan2';
    const nextVal = !actuators[key];

    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, [key]: nextVal, fanMode: 'manual' };
        simActuatorsRef.current = next;
        return next;
      });
      setSimNotice(`Ventilador ${num} ${nextVal ? 'ON' : 'OFF'} en manual (hardware real bloqueado).`);
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, [key]: nextVal, fanMode: 'manual' };
        realActuatorsRef.current = next;
        return next;
      });
      publishRealCommand(`control/ventilador${num}`, nextVal ? 'ON' : 'OFF');
    }
  };

  const handleToggleFanMode = () => {
    const nextMode = actuators.fanMode === 'auto' ? 'manual' : 'auto';
    if (nextMode === 'manual' && denyIfNeeded('forzarManual', 'Tu rol no puede pasar ventilación a modo manual.')) return;
    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, fanMode: nextMode };
        if (nextMode === 'auto') {
          const ev = evaluarVentilacion(simTelemetryRef.current, rangos, next, hasSimDataRef.current, appSettingsRef.current);
          next.fan1 = ev.recFan1;
          next.fan2 = ev.recFan2;
        }
        simActuatorsRef.current = next;
        return next;
      });
      setSimNotice(`Ventilación en modo ${nextMode.toUpperCase()}.`);
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, fanMode: nextMode };
        realActuatorsRef.current = next;
        return next;
      });
      publishRealCommand('control/ventilacion_modo', nextMode.toUpperCase());
    }
  };

  const handleToggleFanFault = (num) => {
    if (warnIfReal(`simular la falla del Ventilador ${num}`)) return;
    const faultKey = num === 1 ? 'fan1Fault' : 'fan2Fault';
    const wasFault = simActuatorsRef.current[faultKey];
    setSimActuators((prev) => {
      const nextFault = !prev[faultKey];
      const next = { ...prev, [faultKey]: nextFault };
      if (nextFault) {
        next[num === 1 ? 'fan1' : 'fan2'] = false;
      }
      if (next.fanMode === 'auto') {
        const ev = evaluarVentilacion(simTelemetryRef.current, rangos, next, hasSimDataRef.current, appSettingsRef.current);
        next.fan1 = ev.recFan1;
        next.fan2 = ev.recFan2;
      }
      simActuatorsRef.current = next;
      return next;
    });
    setSimNotice(`Prueba: Ventilador ${num} marcado como ${wasFault ? 'operativo' : 'dañado / sin respuesta'}.`);
  };

  const handleTriggerHeatSpike = () => {
    if (warnIfReal('simular un pico de calor / NH₃ / CO₂')) return;
    const spikedT = {
      ...simTelemetryRef.current,
      temperatura: Number((rangos.temperatura[1] + 2.8).toFixed(1)),
      amoniaco: Number((rangos.amoniaco[1] + 7).toFixed(1)),
      calidad_aire: Math.round(rangos.calidad_aire[1] + 190),
    };
    const nextAct = { ...simActuatorsRef.current };
    if (nextAct.fanMode === 'auto') {
      const ev = evaluarVentilacion(spikedT, rangos, nextAct, true, appSettingsRef.current);
      nextAct.fan1 = ev.recFan1;
      nextAct.fan2 = ev.recFan2;
    }

    simTelemetryRef.current = spikedT;
    simActuatorsRef.current = nextAct;
    hasSimDataRef.current = true;
    setSimTelemetry(spikedT);
    setSimActuators(nextAct);
    setHasSimData(true);
    setSimHistory((current) => [...current, createSample(spikedT)].slice(-maxHistoryRef.current));
    setSimLog((current) => [
      ...current,
      createLogEntry('SIMULADOR', activeLotCodeRef.current, spikedT, simWaterCmRef.current, nextAct, Date.now(), waterTankHeightCmRef.current),
    ].slice(-MAX_LOG_ROWS));
    setSimLastUpdate(new Date().toLocaleTimeString());
    setSimNotice('Pico simulado de calor / NH₃ / CO₂ — revisa etapa 2 obligatoria.');
  };

  const handleResetFanTest = () => {
    if (warnIfReal('reiniciar la prueba de ventiladores')) return;
    const next = { ...simActuatorsRef.current, fan1Fault: false, fan2Fault: false, fanMode: 'auto' };
    const ev = evaluarVentilacion(simTelemetryRef.current, rangos, next, hasSimDataRef.current, appSettingsRef.current);
    next.fan1 = ev.recFan1;
    next.fan2 = ev.recFan2;
    simActuatorsRef.current = next;
    setSimActuators(next);
    setSimNotice('Ventiladores restaurados a operación normal en AUTO.');
  };

  const handleToggleBomba = () => {
    if (denyIfNeeded('forzarManual', 'Tu rol no puede forzar la minibomba manualmente.')) return;
    const nextVal = !actuators.bomba;
    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, bomba: nextVal, bombaMode: 'manual' };
        simActuatorsRef.current = next;
        return next;
      });
      setSimNotice(`Minibomba ${nextVal ? 'ON' : 'OFF'} en manual (hardware real bloqueado).`);
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, bomba: nextVal, bombaMode: 'manual' };
        realActuatorsRef.current = next;
        return next;
      });
      publishRealCommand('control/bomba', nextVal ? 'ON' : 'OFF');
    }
  };

  const handleToggleBombaMode = () => {
    const nextMode = actuators.bombaMode === 'auto' ? 'manual' : 'auto';
    if (nextMode === 'manual' && denyIfNeeded('forzarManual', 'Tu rol no puede pasar la bomba a modo manual.')) return;
    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, bombaMode: nextMode };
        simActuatorsRef.current = next;
        return next;
      });
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, bombaMode: nextMode };
        realActuatorsRef.current = next;
        return next;
      });
    }
  };

  const handleToggleTolva = () => {
    if (denyIfNeeded('forzarManual', 'Tu rol no puede forzar la tolva manualmente.')) return;
    const nextVal = !actuators.tolvaAbierta;
    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, tolvaAbierta: nextVal, tolvaMode: 'manual' };
        simActuatorsRef.current = next;
        return next;
      });
      setSimNotice(`Servo tolva ${nextVal ? 'abierto (90°)' : 'cerrado (0°)'} en manual.`);
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, tolvaAbierta: nextVal, tolvaMode: 'manual' };
        realActuatorsRef.current = next;
        return next;
      });
      publishRealCommand('control/tolva', nextVal ? 'DISPENSAR' : 'CERRAR');
    }
  };

  const handleToggleTolvaMode = () => {
    const nextMode = actuators.tolvaMode === 'auto' ? 'manual' : 'auto';
    if (nextMode === 'manual' && denyIfNeeded('forzarManual', 'Tu rol no puede pasar la tolva a modo manual.')) return;
    if (isSim) {
      setSimActuators((prev) => {
        const next = { ...prev, tolvaMode: nextMode };
        simActuatorsRef.current = next;
        return next;
      });
    } else {
      setRealActuators((prev) => {
        const next = { ...prev, tolvaMode: nextMode };
        realActuatorsRef.current = next;
        return next;
      });
    }
  };

  const handleSetAllActuatorsMode = (nextMode) => {
    if (nextMode === 'manual' && denyIfNeeded('forzarManual', 'Tu rol no puede cambiar los actuadores a modo manual.')) return;
    if (isSim) {
      setSimActuators((prev) => {
        const next = {
          ...prev,
          heatMode: nextMode,
          fanMode: nextMode,
          bombaMode: nextMode,
          tolvaMode: nextMode,
        };
        if (nextMode === 'auto') {
          const ev = evaluarVentilacion(simTelemetryRef.current, rangos, next, hasSimDataRef.current, appSettingsRef.current);
          next.fan1 = ev.recFan1;
          next.fan2 = ev.recFan2;
        }
        simActuatorsRef.current = next;
        return next;
      });
      setSimNotice(`Todos los actuadores pasaron a modo ${nextMode.toUpperCase()} (SIM).`);
    } else {
      setRealActuators((prev) => {
        const next = {
          ...prev,
          heatMode: nextMode,
          fanMode: nextMode,
          bombaMode: nextMode,
          tolvaMode: nextMode,
        };
        realActuatorsRef.current = next;
        return next;
      });
      publishRealCommand('control/ventilacion_modo', nextMode.toUpperCase());
    }
  };

  const handleSeedSim24h = () => {
    const seed = generateSim24hLogs(
      liveWeeklyRanges[semanaActual],
      activeLot?.codigo ?? '—',
      waterTankHeightCm,
      waterMinAlertPct,
      waterStopPct,
      foodConfig
    );
    setSimLog(seed);
    setSimNotice('Demo de 24 h cargada únicamente en el buffer SIMULADOR (no afecta InfluxDB).');
  };

  const handleSync = () => {
    if (isSim) runSimStep();
    else if (mqttClientRef.current) mqttClientRef.current.reconnect();
  };

  const openLotModalChecked = (mode) => {
    if (denyIfNeeded('gestionarLotes', 'Tu rol no puede crear ni editar lotes.')) return;
    setLotModal({ mode });
  };

  const statusLabel =
    connection === 'connected'
      ? hasRealData
        ? 'Broker conectado'
        : 'Conectado · sin lecturas'
      : connection === 'connecting'
        ? 'Conectando al broker'
        : 'Broker desconectado';

  const averageTemp = useMemo(
    () => (history.length ? history.reduce((sum, s) => sum + s.temperatura, 0) / history.length : 0),
    [history]
  );

  const sectionInfo = SECTION_META[activeSection];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#080f1c] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(35,99,116,.16),transparent_32%),radial-gradient(circle_at_0%_100%,rgba(26,64,92,.14),transparent_30%)]" />

      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        pinned={sidebarPinned}
        onTogglePin={() => setSidebarPinned((p) => !p)}
      />

      {/* MODAL DE AUTODEFENSA TÉRMICA (solo modo REAL) */}
      {peligroModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-500/50 bg-[#0a1120] p-8 text-center shadow-[0_0_80px_rgba(244,63,94,.2)]">
            <div className="mx-auto mb-3 flex h-24 w-24 items-center justify-center">
              <SirenSpotSvg size={86} />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">¡Peligro de Hipotermia!</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Has desactivado la calefacción manualmente mientras la temperatura está en un nivel crítico.
            </p>
            <div className="mt-6 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4">
              <p className="text-xs font-medium uppercase tracking-widest text-rose-400">Protocolo de autodefensa activo</p>
              <p className="mt-1 text-sm text-slate-200">
                El sistema anulará tu orden en <span className="font-bold text-white">10 segundos</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => ejecutarCalefaccion(true)}
              className="mt-6 w-full rounded-2xl bg-rose-500 py-3 text-sm font-semibold text-white shadow-[0_0_20px_rgba(244,63,94,.4)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              Reactivar Inmediatamente
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE AVISO: PRUEBA BLOQUEADA EN MODO REAL */}
      {realTestWarning && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-500/50 bg-[#0a1120] p-8 text-center shadow-[0_0_80px_rgba(244,63,94,.2)]">
            <div className="mx-auto mb-3 flex h-24 w-24 items-center justify-center">
              <SirenSpotSvg size={86} />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Estás en modo REAL
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Intentaste <strong className="text-rose-300">{realTestWarning}</strong>. Hacer pruebas o simulaciones en modo REAL es peligroso porque afecta al hardware físico.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setRealTestWarning(null)}
                className="flex-1 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setRealTestWarning(null);
                  if (denyIfNeeded('usarSimulador', 'Tu rol no tiene acceso al modo SIMULADOR.')) return;
                  setDataMode('simulador');
                  setSimNotice('');
                  setAdvertenciaOptima(false);
                }}
                className="flex-1 rounded-xl bg-[#4ed7ff] py-3 text-sm font-bold text-[#051824] transition hover:bg-[#7ae2ff]"
              >
                Ir a SIMULADOR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE ADVERTENCIA POR TEMPERATURA ÓPTIMA */}
      {advertenciaOptima && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/50 bg-[#0a1120] p-8 text-center shadow-[0_0_80px_rgba(245,158,11,.15)]">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/20">
              <Thermometer size={32} className="text-amber-500" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">Temperatura Óptima</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              El galpón se encuentra a <strong className="text-amber-400">{telemetry.temperatura.toFixed(1)} °C</strong>. Encender la calefacción ahora podría causar estrés térmico en las aves.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setAdvertenciaOptima(false)}
                className="flex-1 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => ejecutarCalefaccion(true)}
                className="flex-1 rounded-xl bg-amber-500 py-3 text-sm font-semibold text-white shadow-[0_0_20px_rgba(245,158,11,.4)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Forzar Encendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PILA DE NOTIFICACIONES FLOTANTES */}
      {activeSection !== 'alarmas' && (visibleToasts.length > 0 || snoozedActive.length > 0) && (
        <div className="fixed bottom-5 right-5 z-50 flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2.5">
          {visibleToasts.slice(0, 3).map((alarm) => {
            const sev = SEVERITY_META[alarm.severity] || SEVERITY_META.alerta;
            const isCrit = alarm.severity === 'critica';
            const isInfo = alarm.severity === 'informativa';
            const snoozeLabel = isCrit ? 'Posponer 2m' : isInfo ? 'Ocultar' : 'Posponer 5m';
            return (
              <div
                key={alarm.id}
                className={`pt-card-pop relative flex items-center gap-3 overflow-hidden rounded-3xl border bg-[#0e172a]/95 p-3.5 pl-5 shadow-2xl backdrop-blur-md ${sev.cardBorder}`}
              >
                <span className={`absolute inset-y-3 left-0 w-1.5 rounded-r-full ${sev.leftBar}`} />
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/[.07] bg-[#08111f]/90">
                  <AlarmCardSpotIcon iconType={alarm.iconType} severity={alarm.severity} size={42} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[9px] font-bold uppercase tracking-wider ${sev.accentText}`}>
                      {sev.label}
                    </span>
                    {alarm.origen === 'SIMULADOR' && (
                      <span className="rounded bg-[#4ed7ff]/15 px-1 text-[8px] font-bold text-[#4ed7ff]">SIM</span>
                    )}
                  </div>
                  <p className="truncate text-xs font-semibold text-white">{alarm.title}</p>
                  <p className={`text-[11px] font-medium ${sev.accentText}`}>{alarm.currentValue}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSnoozeToast(alarm)}
                    title={snoozeLabel}
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[.04] px-1.5 py-0.5 text-[9px] font-medium text-slate-300 transition hover:border-white/25 hover:text-white"
                  >
                    {!isInfo && <Clock size={10} />}
                    {snoozeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('alarmas')}
                    className={`rounded-xl px-2.5 py-1 text-[10px] font-bold transition ${
                      isCrit
                        ? 'bg-rose-500 text-white hover:bg-rose-400'
                        : isInfo
                          ? 'bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                          : 'bg-amber-400 text-[#2b1a02] hover:bg-amber-300'
                    }`}
                  >
                    Revisar
                  </button>
                </div>
              </div>
            );
          })}

          {visibleToasts.length > 3 && (
            <button
              type="button"
              onClick={() => setActiveSection('alarmas')}
              className="self-end rounded-full border border-white/15 bg-[#0e172a]/95 px-3 py-1 text-[10px] font-semibold text-slate-200 shadow-lg backdrop-blur-md transition hover:border-[#4ed7ff]/40 hover:text-[#4ed7ff]"
            >
              +{visibleToasts.length - 3} alertas más en Alarmas
            </button>
          )}

          {snoozedActive.length > 0 && (
            <div className="flex items-center justify-between gap-3 self-end rounded-full border border-white/15 bg-[#0e172a]/95 px-3 py-1.5 text-[11px] shadow-xl backdrop-blur-md">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Bell size={12} className={snoozedActive.some((s) => s.alarm.severity === 'critica') ? 'text-rose-400' : 'text-amber-300'} />
                <strong>{snoozedActive.length}</strong> pospuesta{snoozedActive.length > 1 ? 's' : ''} ·{' '}
                <span className="font-display text-slate-400">
                  {formatSnoozeLeft(Math.min(...snoozedActive.map((s) => s.info.until - toastClock)))}
                </span>
              </span>
              <button
                type="button"
                onClick={handleShowSnoozed}
                className="font-semibold text-[#4ed7ff] transition hover:text-[#86e4ff]"
              >
                Mostrar
              </button>
            </div>
          )}
        </div>
      )}

      {/* CONTENEDOR PRINCIPAL */}
      <main
        className={`relative min-h-screen transition-[padding] duration-300 ease-out ${
          sidebarPinned ? 'lg:pl-[268px]' : 'lg:pl-[72px]'
        }`}
      >
        <div className="mx-auto max-w-[1620px] px-5 py-5 sm:px-8 lg:px-10">
          {/* HEADER */}
          <header className="flex flex-col gap-5 border-b border-white/[.07] pb-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir menú"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] text-slate-300 transition hover:text-white lg:hidden"
              >
                <Menu size={20} />
              </button>
              <div>
                <p className="font-display text-lg font-bold tracking-[0.08em] text-white">
                  POLLO<span className="bg-gradient-to-r from-[#ffe600] to-[#f59e0b] bg-clip-text text-transparent">TECH</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-500">Centro de control · Edge computing local</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <ModeSwitch
                mode={dataMode}
                onChange={(nextMode) => {
                  if (nextMode === 'simulador' && denyIfNeeded('usarSimulador', 'Tu rol no tiene acceso al modo SIMULADOR.')) {
                    return;
                  }
                  setDataMode(nextMode);
                  setSimNotice('');
                  setAdvertenciaOptima(false);
                }}
                connection={connection}
                hasRealData={hasRealData}
              />

              <LotSelector
                lotes={lotes}
                activeLot={activeLot}
                onSelectLot={handleSelectLot}
                onCreateClick={() => openLotModalChecked('create')}
                onEditClick={() => openLotModalChecked('edit')}
              />

              <button
                type="button"
                onClick={() => setActiveSection('config')}
                title="Cambiar usuario o permisos en Configuración"
                className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.03] px-3 py-2 text-xs transition hover:border-[#ffe600]/40"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    activeUser?.rol === 'administrador'
                      ? 'bg-[#ffe600]'
                      : activeUser?.rol === 'tecnico'
                        ? 'bg-[#4ed7ff]'
                        : 'bg-[#54e5b1]'
                  }`}
                />
                <span className="font-medium text-slate-200">{activeUser?.rol}</span>
              </button>

              <div className="flex items-center gap-2.5 rounded-xl border border-white/[.08] bg-white/[.03] px-3.5 py-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    connection === 'connected'
                      ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                      : connection === 'connecting'
                        ? 'animate-pulse bg-amber-300'
                        : 'bg-rose-400'
                  }`}
                />
                <div>
                  <p className="text-xs font-medium text-slate-300">{statusLabel}</p>
                  <p className="text-[10px] text-slate-500">{mqttUrl}</p>
                </div>
              </div>
            </div>
          </header>

          {/* AVISO DE PERMISO DENEGADO */}
          {permNotice && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ffcf5a]/45 bg-[#ffcf5a]/10 px-4 py-2.5 text-xs font-medium text-[#ffcf5a]">
              <span>{permNotice}</span>
              <button
                type="button"
                onClick={() => setActiveSection('config')}
                className="rounded-lg border border-[#ffcf5a]/40 px-2.5 py-1 text-[11px] font-bold hover:bg-[#ffcf5a]/15"
              >
                Ir a permisos
              </button>
            </div>
          )}

          {/* BANNER DE AISLAMIENTO EN MODO SIMULADOR */}
          {isSim && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#4ed7ff]/35 bg-[#4ed7ff]/10 px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5 text-[#4ed7ff]">
                <FlaskConical size={16} className="shrink-0" />
                <span>
                  <strong>MODO SIMULADOR ACTIVO:</strong> Datos aislados en memoria — no se guardan en InfluxDB ni envían órdenes al ESP32.
                  {simNotice && <span className="ml-2 text-slate-200">({simNotice})</span>}
                </span>
              </div>
              {hasRealData && (
                <button
                  type="button"
                  onClick={() => setDataMode('real')}
                  className="rounded-lg border border-[#54e5b1]/40 bg-[#54e5b1]/15 px-3 py-1.5 font-semibold text-[#54e5b1] transition hover:bg-[#54e5b1]/25"
                >
                  Cambiar a REAL · ESP32
                </button>
              )}
            </div>
          )}

          {/* CONTENIDO */}
          {activeSection === 'historial' ? (
            <HistoryView
              realLog={realLog}
              simLog={simLog}
              onSeedSim24h={handleSeedSim24h}
              onClearSimLog={() => setSimLog([])}
              rangos={rangos}
              semanaActual={semanaActual}
              activeLot={activeLot}
              foodUnit={foodUnit}
              foodUnits={FOOD_UNITS}
              onChangeFoodUnit={handleChangeFoodUnit}
              waterMaxCm={waterTankHeightCm}
              waterMinAlertPct={waterMinAlertPct}
            />
          ) : activeSection === 'alarmas' ? (
            <AlarmsView
              isSim={isSim}
              alarms={currentAlarms}
              rules={alarmRules}
              preventedCount={currentPrevented}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((s) => !s)}
              onAcknowledge={handleAcknowledgeAlarm}
              onResolveDemo={handleResolveDemoAlarm}
              onTriggerDemoPack={handleTriggerDemoAlarms}
              onClearSimAlarms={handleClearSimAlarms}
              onUpdateRule={handleUpdateRule}
              onResetRules={handleResetRules}
              onSwitchToSim={() => {
                if (denyIfNeeded('usarSimulador', 'Tu rol no tiene acceso al modo SIMULADOR.')) return;
                setDataMode('simulador');
              }}
              activeLot={activeLot}
              semanaActual={semanaActual}
            />
          ) : activeSection === 'dispositivos' ? (
            <NodesView
              isSim={isSim}
              connection={connection}
              hasRealData={hasRealData}
              mqttUrl={mqttUrl}
              mqttTopic={mqttTopic}
              actuators={actuators}
              realNodeMeta={realNodeMeta}
              realPacketCount={realPacketCount}
              lastRealMsgTs={lastRealMsgTs}
              activeLot={activeLot}
              onBackToDashboard={() => setActiveSection('tablero')}
            />
          ) : activeSection === 'actuadores' ? (
            <ActuatorsView
              isSim={isSim}
              hasData={hasData}
              hasWater={hasWater}
              telemetry={telemetry}
              waterCm={waterCm}
              waterMaxCm={waterTankHeightCm}
              waterMinAlertPct={waterMinAlertPct}
              waterStopPct={waterStopPct}
              foodUnit={foodUnit}
              foodUnits={FOOD_UNITS}
              foodConfig={foodConfig}
              rangos={rangos}
              actuators={actuators}
              fanEval={fanEval}
              activeLot={activeLot}
              semanaActual={semanaActual}
              hasCriticalAlarm={activeUnacked.some((a) => a.severity === 'critica')}
              onToggleCalefactor={handleToggleCalefactor}
              onToggleHeatMode={handleToggleHeatMode}
              onToggleFan={handleToggleFan}
              onToggleFanMode={handleToggleFanMode}
              onToggleFanFault={handleToggleFanFault}
              onTriggerHeatSpike={handleTriggerHeatSpike}
              onResetFanTest={handleResetFanTest}
              onToggleBomba={handleToggleBomba}
              onToggleBombaMode={handleToggleBombaMode}
              onToggleTolva={handleToggleTolva}
              onToggleTolvaMode={handleToggleTolvaMode}
              onSetAllModes={handleSetAllActuatorsMode}
              onBackToDashboard={() => setActiveSection('tablero')}
              onOpenAlarms={() => setActiveSection('alarmas')}
            />
          ) : activeSection === 'simulador' && !can('usarSimulador') ? (
            <PermissionLockedCard
              role={activeUser?.rol}
              title={`Simulador bloqueado para ${activeUser?.rol}`}
              permKey="usarSimulador"
              onOpenConfig={() => setActiveSection('config')}
            />
          ) : activeSection === 'simulador' ? (
            <SimulatorView
              isSim={isSim}
              realLog={realLog}
              simLog={simLog}
              rangos={rangos}
              activeLot={activeLot}
              foodUnit={foodUnit}
              foodUnits={FOOD_UNITS}
              waterMaxCm={waterTankHeightCm}
              onSeedSim24h={handleSeedSim24h}
              onClearSimLog={() => setSimLog([])}
              onBackToDashboard={() => setActiveSection('tablero')}
              onOpenActuators={() => setActiveSection('actuadores')}
            />
          ) : activeSection === 'eventos' ? (
            <EventsView
              isSim={isSim}
              activeLot={activeLot}
              semanaActual={semanaActual}
              realLog={realLog}
              simLog={simLog}
              onBackToDashboard={() => setActiveSection('tablero')}
            />
          ) : activeSection === 'broker' ? (
            <BrokerView
              isSim={isSim}
              activeLot={activeLot}
              realLog={realLog}
              simLog={simLog}
              wsStatus={statusLabel}
              wsUrl={mqttUrl}
              onPublishTest={(topic, payload) => {
                if (mqttClientRef.current?.connected) {
                  mqttClientRef.current.publish(topic, payload);
                }
              }}
              onBackToDashboard={() => setActiveSection('tablero')}
            />
          ) : activeSection === 'lotes' ? (
            <LotsView
              lotes={lotes}
              activeLotId={activeLot?.id}
              rangosSemanales={liveWeeklyRanges}
              calcularDiasEdad={calcularDiasEdad}
              semanaDesdeDias={semanaDesdeDias}
              onSelectLot={handleSelectLot}
              onSaveLot={handleSaveLot}
              onDeleteLot={handleDeleteLot}
              onOpenEvents={(lotId) => {
                handleSelectLot(lotId);
                setActiveSection('eventos');
              }}
              onBackToDashboard={() => setActiveSection('tablero')}
            />
          ) : activeSection === 'sanitario' ? (
            <SanitaryView
              activeLot={activeLot}
              lotes={lotes}
              calcularDiasEdad={calcularDiasEdad}
              onSelectLot={handleSelectLot}
              onBackToDashboard={() => setActiveSection('tablero')}
            />
          ) : activeSection === 'reportes' && !can('exportarReportes') ? (
            <PermissionLockedCard
              role={activeUser?.rol}
              title={`Exportación bloqueada para ${activeUser?.rol}`}
              permKey="exportarReportes"
              onOpenConfig={() => setActiveSection('config')}
            />
          ) : activeSection === 'reportes' ? (
            <ReportsView
              lotes={lotes}
              activeLotId={activeLot?.id}
              isSim={isSim}
              realLog={realLog}
              simLog={simLog}
              realAlarms={realAlarms}
              simAlarms={simAlarms}
              rangosSemanales={liveWeeklyRanges}
              calcularDiasEdad={calcularDiasEdad}
              semanaDesdeDias={semanaDesdeDias}
              foodUnit={foodUnit}
              foodUnits={FOOD_UNITS}
              waterMaxCm={waterTankHeightCm}
              onSelectLot={handleSelectLot}
              onBackToDashboard={() => setActiveSection('tablero')}
            />
          ) : activeSection === 'config' ? (
            <SettingsView
              settings={appSettings}
              onUpdateSettings={setAppSettings}
              activeUser={activeUser}
              foodUnit={foodUnit}
              onChangeFoodUnit={handleChangeFoodUnit}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((s) => !s)}
              sidebarPinned={sidebarPinned}
              onTogglePinSidebar={() => setSidebarPinned((p) => !p)}
              connection={connection}
              onReconnectMqtt={() => mqttClientRef.current?.reconnect()}
              knownStorageKeys={[ALARM_RULES_STORAGE_KEY, REAL_ALARMS_STORAGE_KEY]}
              onBackToDashboard={() => setActiveSection('tablero')}
            />
          ) : activeSection !== 'tablero' && sectionInfo ? (
            <section className="py-10">
              <div className="rounded-2xl border border-white/[.08] bg-[#101b2d]/80 p-8">
                <p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#4ed7ff]">Módulo en preparación</p>
                <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">{sectionInfo.title}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">{sectionInfo.desc}</p>
                <button
                  type="button"
                  onClick={() => setActiveSection('tablero')}
                  className="mt-6 rounded-xl border border-[#54e5b1]/40 bg-[#54e5b1]/15 px-4 py-2 text-xs font-semibold text-[#54e5b1] transition hover:bg-[#54e5b1]/25"
                >
                  Volver al Tablero en vivo
                </button>
              </div>
            </section>
          ) : (
            <>
              <section className="py-7">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                  <div>
                    <div className={`mb-2.5 flex items-center gap-2 text-xs font-medium uppercase tracking-[.22em] ${isSim ? 'text-[#4ed7ff]' : 'text-[#54e5b1]'}`}>
                      <Radio size={13} />
                      {isSim ? 'Simulación aislada en vivo' : 'Telemetría real en vivo'}
                    </div>
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                      Panel de monitoreo
                    </h1>
                    <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-500">
                      {isSim
                        ? 'Pruebas en navegador separadas de tus sensores reales y de InfluxDB.'
                        : 'Lecturas ambientales de tu galpón recibidas en tiempo real por MQTT.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    {hasData && (
                      <span className="rounded-lg border border-white/[.07] bg-white/[.03] px-3 py-1.5 text-slate-300">
                        Prom. Temp: <strong className="font-display text-white">{averageTemp.toFixed(1)} °C</strong>
                      </span>
                    )}
                    <span className="hidden sm:inline">Actualizado {lastUpdate}</span>
                    <button
                      type="button"
                      onClick={handleSync}
                      className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-slate-300 transition hover:border-white/20 hover:text-white"
                    >
                      <RefreshCw size={13} />
                      {isSim ? 'Avanzar lectura' : 'Reconectar'}
                    </button>
                  </div>
                </div>
              </section>

              {activeLot && (
                <div className="mb-5">
                  <LotSummaryBar
                    lot={activeLot}
                    semanaActual={semanaActual}
                    onChangeSemana={setSemanaActual}
                    rangos={rangos}
                    onEditClick={() => openLotModalChecked('edit')}
                  />
                </div>
              )}

              {/* 6 TARJETAS (3x2) + COLUMNA VERTICAL DERECHA: NIVEL DE AGUA */}
              <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_258px] xl:items-stretch">
                <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {dynamicMetricDefinitions.map((metric) => (
                    <SensorCard
                      key={metric.key}
                      metric={metric}
                      value={telemetry[metric.key] ?? 0}
                      history={history}
                      rangoIdeal={rangos[metric.key]}
                      hasData={hasData}
                      isSim={isSim}
                      foodUnit={foodUnit}
                      onChangeFoodUnit={handleChangeFoodUnit}
                    />
                  ))}
                </div>

                <WaterTankCard
                  waterCm={waterCm}
                  maxCm={waterTankHeightCm}
                  minAlertPct={waterMinAlertPct}
                  hasData={hasWater}
                  isSim={isSim}
                />
              </section>

              <ActuatorsPanel
                isSim={isSim}
                hasData={hasData}
                hasWater={hasWater}
                telemetry={telemetry}
                waterCm={waterCm}
                waterMaxCm={waterTankHeightCm}
                waterMinAlertPct={waterMinAlertPct}
                waterStopPct={waterStopPct}
                foodUnit={foodUnit}
                foodUnits={FOOD_UNITS}
                foodConfig={foodConfig}
                rangos={rangos}
                actuators={actuators}
                fanEval={fanEval}
                onToggleCalefactor={handleToggleCalefactor}
                onToggleHeatMode={handleToggleHeatMode}
                onToggleFan={handleToggleFan}
                onToggleFanMode={handleToggleFanMode}
                onToggleFanFault={handleToggleFanFault}
                onTriggerHeatSpike={handleTriggerHeatSpike}
                onResetFanTest={handleResetFanTest}
                onToggleBomba={handleToggleBomba}
                onToggleBombaMode={handleToggleBombaMode}
                onToggleTolva={handleToggleTolva}
                onToggleTolvaMode={handleToggleTolvaMode}
              />
            </>
          )}
        </div>
      </main>

      {lotModal && (
        <LotModal
          mode={lotModal.mode}
          lotes={lotes}
          initialLot={lotModal.mode === 'edit' ? activeLot : null}
          onClose={() => setLotModal(null)}
          onSave={handleSaveLot}
          onDelete={handleDeleteLot}
        />
      )}
    </div>
  );
}

export default App;