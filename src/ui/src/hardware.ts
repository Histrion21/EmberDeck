import type {Sensor} from "./types";

const cpuTemperature = (sensor: Sensor) => sensor.kind === "Temperature" && /^\/(intelcpu|amdcpu)\//.test(sensor.id) && !/distance|tjmax/i.test(sensor.name);
export function processorTemperature(sensors: Sensor[]) {
  const candidates=sensors.filter(s=>cpuTemperature(s)&&s.value!==null);
  return candidates.find(s=>/package|tctl|tdie/i.test(s.name)) ?? candidates.find(s=>/core max|core average/i.test(s.name)) ?? candidates[0];
}
export function graphicsTemperature(sensors: Sensor[],group: string) {
  const candidates=sensors.filter(s=>s.group===group&&s.kind==="Temperature"&&s.value!==null);
  return candidates.find(s=>/^gpu core$|gpu temperature/i.test(s.name)) ?? candidates.find(s=>/hot.?spot/i.test(s.name));
}
export function defaultSensorIds(sensors: Sensor[]) {
  const graphics=sensors.filter(s=>s.id.startsWith("/gpu-")&&s.kind==="Load"&&/gpu core|gpu total|d3d 3d/i.test(s.name));
  const discrete=graphics.find(s=>!s.id.startsWith("/gpu-intel")) ?? graphics[0];
  return ["windows/cpu/load", discrete?.id ?? "unavailable/gpu/load", "windows/ram/load"];
}
