import { describe, expect, it } from "vitest";
import { parseHex } from "./color";
import { classify, themableCss } from "./themableColors";

describe("themable stylesheet colours", () => {
  it("classifies greys, colours and shadows", () => {
    expect(classify(parseHex("#2a252b")!)).toBe("neutral");
    expect(classify(parseHex("#ffffff14")!)).toBe("neutral");
    expect(classify(parseHex("#ef6a5e")!)).toBe("color");
    expect(classify(parseHex("#0000001f")!)).toBe("shade");
    expect(classify(parseHex("#000")!)).toBe("shade");
  });
  it("wraps literals and leaves everything else alone", () => {
    const out = themableCss(".a { color: #fff5ee; white-space: nowrap; box-shadow: 0 1px 0 white, 0 2px #0003; }");
    expect(out).toContain("oklch(from #fff5ee");
    expect(out).toContain("white-space: nowrap");
    expect(out).toContain("oklch(from #ffffff");
    expect(out).toContain("oklch(from #0003 calc(l + var(--tc-hl, 0))");
  });
  it("converts rgb() literals and keeps comments, urls, masks and marked declarations", () => {
    const css = `/* #fff */ .a { background: url(x.svg#abc); mask-image: linear-gradient(black, transparent); color: rgba(255, 255, 255, 0.5); }
.b { color: #fff /* keep-color */; border-color: #000; }`;
    const out = themableCss(css);
    expect(out).toContain("/* #fff */");
    expect(out).toContain("url(x.svg#abc)");
    expect(out).toContain("linear-gradient(black, transparent)");
    expect(out).toContain("oklch(from #ffffff80");
    expect(out).toContain("color: #fff /* keep-color */;");
    expect(out).toContain("border-color: oklch(from #000");
  });
});
