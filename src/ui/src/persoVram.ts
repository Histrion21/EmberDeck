// Perso: video memory row for the default "Matériel" widget (CPU / GPU / RAM / VRAM). Pure, test-safe.
import type {Sensor} from "./types";
import {say} from "./persoWidgetSpecs";

export const persoVramId = "perso/vram";

/** Used and total dedicated video memory (MB) of the adapter that owns `gpuId` ("/gpu-nvidia/0/load/0"). */
export function videoMemory(sensors: Sensor[], gpuId: string) {
  const adapter = /^\/gpu-[^/]+\/[^/]+\//.exec(gpuId)?.[0];
  if (!adapter) return undefined;
  const mb = (s?: Sensor) => s?.value == null ? undefined : s.unit === "GB" ? s.value * 1024 : s.value;
  const find = (name: RegExp) => mb(sensors.find(s => s.id.startsWith(adapter) && name.test(s.name)));
  const used = find(/^gpu memory used$/i) ?? find(/^d3d dedicated memory used$/i);
  const total = find(/^gpu memory total$/i) ?? find(/^d3d dedicated memory total$/i);
  return used != null && total ? {used, total} : undefined;
}

/** The VRAM row added after the default sensors, as a load in % (the widget draws its bar). */
export function persoVramSensor(sensors: Sensor[], gpuId: string): Sensor | undefined {
  const memory = videoMemory(sensors, gpuId);
  if (!memory) return undefined;
  return {id: persoVramId, name: say("VRAM", "VRAM", "VRAM"), group: "", kind: "Load", unit: "%", value: 100 * memory.used / memory.total};
}
