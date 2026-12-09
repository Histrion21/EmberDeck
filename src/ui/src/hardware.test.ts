import {describe,it,expect} from "vitest";
import {processorTemperature,graphicsTemperature,defaultSensorIds} from "./hardware";
import type {Sensor} from "./types";
const sensor=(id:string,name:string,value:number|null,kind="Temperature",group="CPU"):Sensor=>({id,name,value,kind,group,unit:"°C"});
describe("hardware mapping",()=>{
  it("uses valid CPU temperature values without mistaking TjMax distance or GPU readings for CPU temperature",()=>{
    const readings=[sensor("/intelcpu/0/temperature/0","CPU Package",null),sensor("/intelcpu/0/temperature/1","Distance to TjMax",35),sensor("/gpu-amd/0/temperature/0","GPU Core",60),sensor("/intelcpu/0/temperature/2","Core Max",52)];
    expect(processorTemperature(readings)?.value).toBe(52);
    expect(processorTemperature(readings.slice(0,3))).toBeUndefined();
  });
  it("prefers package/Tdie readings and keeps GPU hotspot identity",()=>{
    expect(processorTemperature([sensor("/amdcpu/0/temperature/1","Core Max",50),sensor("/amdcpu/0/temperature/0","CPU (Tctl/Tdie)",54)])?.value).toBe(54);
    expect(graphicsTemperature([sensor("/gpu-amd/0/temperature/0","GPU Hot Spot",70,"Temperature","GPU")],"GPU")?.name).toBe("GPU Hot Spot");
  });
  it("discovers discrete GPUs across vendors and keeps a missing GPU explicitly unavailable",()=>{
    expect(defaultSensorIds([sensor("/gpu-intel/0/load/0","GPU Core",10,"Load"),sensor("/gpu-nvidia/0/load/0","GPU Core",30,"Load")])[1]).toBe("/gpu-nvidia/0/load/0");
    expect(defaultSensorIds([])[1]).toBe("unavailable/gpu/load");
  });
  it("prefers the graphics card over the integrated Radeon of a Ryzen processor",()=>{
    const memory=(id:string,value:number)=>({...sensor(id,"GPU Memory Total",value,"SmallData","GPU"),unit:"MB"});
    // LibreHardwareMonitor lists AMD adapters first: the iGPU must not win only because of its position.
    const ryzenWithNvidia=[sensor("/gpu-amd/0/load/0","GPU Core",5,"Load"),memory("/gpu-amd/0/smalldata/2",512),sensor("/gpu-nvidia/0/load/0","GPU Core",40,"Load"),memory("/gpu-nvidia/0/smalldata/2",12288)];
    expect(defaultSensorIds(ryzenWithNvidia)[1]).toBe("/gpu-nvidia/0/load/0");
    const ryzenWithRadeon=[sensor("/gpu-amd/0/load/0","GPU Core",5,"Load"),memory("/gpu-amd/0/smalldata/2",2048),sensor("/gpu-amd/1/load/0","GPU Core",60,"Load"),memory("/gpu-amd/1/smalldata/2",16384)];
    expect(defaultSensorIds(ryzenWithRadeon)[1]).toBe("/gpu-amd/1/load/0");
  });
});
