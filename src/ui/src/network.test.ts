import {describe,it,expect} from "vitest";
import {rate} from "./network";
// Rates arrive in bytes per second; the widget shows Mbit/s like the internet contract does.
const mbit=(value:number)=>value*1_000_000/8;
describe("network rate",()=>{
  it("always uses Mbit/s with readable precision",()=>{
    expect(rate(mbit(250))).toBe("250");
    expect(rate(mbit(42.36))).toBe("42");
    expect(rate(mbit(3.46))).toBe("3,5");
    expect(rate(mbit(0.04))).toBe("0,04");
    expect(rate(mbit(0.004))).toBe("<\u00a00,01");
    expect(rate(0)).toBe("0");
    expect(rate(null)).toBe("—");
  });
});
