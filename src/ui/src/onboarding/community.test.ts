import { describe, expect, it } from "vitest";
import { communityDone, communityLater, communityOfferDue, communityProgress, firstOfferAfter, laterPause } from "./community";
import { validOnboarding } from "./validate";

const start = Date.UTC(2026, 11, 10);

describe("community invitation", () => {
  it("waits a few days after the first start before it is offered", () => {
    const o = { community: { since: start } };
    expect(communityOfferDue(o, start, null)).toBe(false);
    expect(communityOfferDue(o, start + firstOfferAfter - 1, null)).toBe(false);
    expect(communityOfferDue(o, start + firstOfferAfter, null)).toBe(true);
  });
  it("is never offered before its start was recorded", () => {
    expect(communityOfferDue(undefined, start, null)).toBe(false);
    expect(communityOfferDue({ seenVersion: "0.22.1" }, start + 100 * firstOfferAfter, null)).toBe(false);
  });
  it("is never offered to a member, whatever the time", () => {
    expect(communityOfferDue({ community: { since: start } }, start + 2 * firstOfferAfter, true)).toBe(false);
  });
  it("still asks when Discord is connected but the account is not a member", () => {
    expect(communityOfferDue({ community: { since: start } }, start + firstOfferAfter, false)).toBe(true);
  });
  it("comes back once after the first Später, and the second Später ends it", () => {
    const shown = start + firstOfferAfter;
    const first = communityLater({ since: start }, shown);
    expect(first).toEqual({ since: start, later: shown + laterPause });
    expect(communityOfferDue({ community: first }, shown + laterPause - 1, null)).toBe(false);
    expect(communityOfferDue({ community: first }, shown + laterPause, null)).toBe(true);
    const second = communityLater(first, shown + laterPause);
    expect(second.done).toBe(true);
    expect(communityOfferDue({ community: second }, shown + 10 * laterPause, null)).toBe(false);
  });
  it("ends for good after joining, Bin schon dabei or Nein, danke", () => {
    expect(communityOfferDue({ community: communityDone({ since: start }) }, start + 10 * laterPause, null)).toBe(false);
  });
  it("records the start once and ends the offer as soon as membership is known", () => {
    expect(communityProgress(undefined, start, null)).toEqual({ since: start });
    expect(communityProgress({ since: start }, start + 1, false)).toBeNull();
    expect(communityProgress({ since: start }, start + 1, true)).toEqual({ since: start, done: true });
    expect(communityProgress(undefined, start, true)).toEqual({ done: true });
    expect(communityProgress({ done: true }, start, true)).toBeNull();
  });
  it("keeps the saved profile valid and rejects broken values", () => {
    expect(validOnboarding({ community: { since: start, later: start + laterPause, done: false } })).toBe(true);
    expect(validOnboarding({ community: {} })).toBe(true);
    expect(validOnboarding({ community: { since: "gestern" } })).toBe(false);
    expect(validOnboarding({ community: { later: -1 } })).toBe(false);
    expect(validOnboarding({ community: { done: "ja" } })).toBe(false);
    expect(validOnboarding({ community: [] })).toBe(false);
  });
});
