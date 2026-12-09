import {describe,it,expect} from "vitest";
import {applyRules,evaluate,readSource,sampleCustom,usesPing,validCustom,validTemplate,type Context} from "./custom";
import {comboFromEvent,validCombo} from "./hotkeys";
import {defaultProfile,newWidget,validateProfile} from "./profile";
import type {Snapshot} from "./types";

const snapshot={sensors:[{id:"cpu",name:"CPU",group:"CPU",kind:"Load",unit:"%",value:42}],oledActive:false,monitors:[],haStatus:"",
  network:{connected:true,downBytes:31_250_000,upBytes:0,pingInternet:12},codex:{status:"",sessions:[]},claude:{status:"",sessions:[]}} as unknown as Snapshot;
const ctx:Context={snapshot,notifications:[],pending:0,dnd:true,now:new Date(2026,11,8,14,5)};

describe("widget builder",()=>{
  it("asks for latency checks only when a block shows the ping",()=>{
    expect(usesPing({layout:"row",blocks:[{id:"a",type:"value",source:{kind:"network",field:"down"}}]})).toBe(false);
    expect(usesPing({layout:"row",blocks:[{id:"a",type:"value",source:{kind:"network",field:"ping"}}]})).toBe(true);
    expect(usesPing({layout:"row",blocks:[{id:"a",type:"value",source:{kind:"formula",expr:"a",vars:{a:{kind:"network",field:"ping"}}}}]})).toBe(true);
    expect(usesPing(sampleCustom())).toBe(true);
  });
  it("evaluates formulas without running code",()=>{
    expect(evaluate("(a + b) / 2",{a:40,b:60})).toBe(50);
    expect(evaluate("a * 2,5",{a:2})).toBe(5);
    expect(evaluate("a +",{a:2})).toBeNull();
    expect(evaluate("2,5 * a",{a:2})).toBe(5);
    expect(evaluate("alert(1)",{})).toBeNull();
    expect(evaluate("a / 0",{a:1})).toBeNull();
    expect(evaluate("constructor",{})).toBeNull();
  });
  it("reads live sources and applies rules",()=>{
    expect(readSource({kind:"sensor",id:"cpu"},ctx).value).toBe(42);
    expect(readSource({kind:"network",field:"down"},ctx).value).toBe(250);
    expect(readSource({kind:"deck",field:"dnd"},ctx).value).toBe(1);
    expect(readSource({kind:"formula",expr:"a + 8",vars:{a:{kind:"sensor",id:"cpu"}}},ctx).value).toBe(50);
    expect(applyRules([{op:">",value:"40",color:"#ff0000"}],{value:42,text:"42"}).color).toBe("#ff0000");
    expect(applyRules([{op:"<",value:"40",hide:true}],{value:42,text:"42"}).hide).toBe(false);
  });
  it("validates built widgets in the profile",()=>{
    expect(validCustom(sampleCustom())).toBe(true);
    expect(validCustom({layout:"row",blocks:[{id:"x",type:"button",action:{kind:"url",url:"javascript:alert(1)"}}]})).toBe(false);
    const p=defaultProfile();const w={...newWidget("custom"),x:0,y:0};
    p.layouts.standard[0].widgets=[w];p.settings.widgetTemplates=[{id:"t",name:"Mein",custom:sampleCustom()}];
    expect(validateProfile(p).layouts.standard[0].widgets[0].kind).toBe("custom");
    expect(validTemplate({id:"t",name:"",custom:sampleCustom()})).toBe(false);
  });
  it("turns key presses into hotkey combinations",()=>{
    const key=(code:string,key:string,mods:Partial<Record<"ctrlKey"|"altKey"|"shiftKey"|"metaKey",boolean>>={})=>comboFromEvent({code,key,ctrlKey:false,altKey:false,shiftKey:false,metaKey:false,...mods});
    expect(key("KeyM","m",{ctrlKey:true,altKey:true})).toBe("Ctrl+Alt+M");
    expect(key("KeyM","m")).toBeNull();
    expect(key("F13","F13")).toBe("F13");
    expect(key("ArrowRight","ArrowRight",{ctrlKey:true})).toBe("Ctrl+Right");
    expect(validCombo("Ctrl+Alt+M")).toBe(true);expect(validCombo("Ctrl+<script>")).toBe(false);
  });
});
