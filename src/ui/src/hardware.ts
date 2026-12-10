import type {Sensor} from "./types";

const cpuTemperature = (sensor: Sensor) => sensor.kind === "Temperature" && /^\/(intelcpu|amdcpu)\//.test(sensor.id) && !/distance|tjmax/i.test(sensor.name);
export function processorTemperature(sensors: Sensor[]) {
  // Perso: 0 °C means the sensor is not readable (no PawnIO driver / sensor service), not a real temperature.
  const candidates=sensors.filter(s=>cpuTemperature(s)&&s.value!==null&&s.value>0);
  return candidates.find(s=>/package|tctl|tdie/i.test(s.name)) ?? candidates.find(s=>/core max|core average/i.test(s.name)) ?? candidates[0];
}
export function graphicsTemperature(sensors: Sensor[],group: string) {
  const candidates=sensors.filter(s=>s.group===group&&s.kind==="Temperature"&&s.value!==null);
  return candidates.find(s=>/^gpu core$|gpu temperature/i.test(s.name)) ?? candidates.find(s=>/hot.?spot/i.test(s.name));
}
// "/gpu-amd/1/load/0" → "/gpu-amd/1/": one graphics adapter.
const adapterOf = (id: string) => /^\/gpu-[^/]+\/[^/]+\//.exec(id)?.[0] ?? id;
// Dedicated video memory of an adapter in MB (LibreHardwareMonitor: "GPU Memory Total", "D3D Dedicated Memory Total").
function dedicatedMemory(sensors: Sensor[], adapter: string) {
  const total = sensors.find(s => s.id.startsWith(adapter) && /^(gpu memory total|d3d dedicated memory total)$/i.test(s.name) && s.value !== null);
  return total?.value == null ? 0 : total.unit === "GB" ? total.value * 1024 : total.value;
}
/** The graphics card that renders games: the adapter with the most dedicated video memory. An integrated Radeon or
 *  Intel GPU next to a graphics card has little or none; without memory values a non-Intel adapter is preferred. */
export function defaultSensorIds(sensors: Sensor[]) {
  const graphics=sensors.filter(s=>s.id.startsWith("/gpu-")&&s.kind==="Load"&&/gpu core|gpu total|d3d 3d/i.test(s.name));
  const rank=(s: Sensor)=>dedicatedMemory(sensors,adapterOf(s.id))*2+(s.id.startsWith("/gpu-intel")?0:1);
  const discrete=graphics.reduce<Sensor|undefined>((best,s)=>!best||rank(s)>rank(best)?s:best,undefined);
  return ["windows/cpu/load", discrete?.id ?? "unavailable/gpu/load", "windows/ram/load"];
}
