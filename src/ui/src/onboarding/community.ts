// Invitation to the official EmberDeck Discord server. The link is always one tap away under Hilfe & Info; by itself
// the dashboard offers it once, a few days after the setup, and never to someone who is already a member. Membership
// is only known with the optional Discord connection (the host compares Discord's local server list with the
// community server; nothing is sent anywhere). Without it, "Bin schon dabei" ends the offer for good.
import type { CommunityOffer, Onboarding } from "../types";

const day = 86_400_000;
/** Time of use before the first offer. */
export const firstOfferAfter = 3 * day;
/** Pause after the first "Später"; the offer comes back once more, then never again. */
export const laterPause = 14 * day;

/** Whether the card may appear now. The caller keeps it away from the setup, the tour, updates and other cards. */
export function communityOfferDue(onboarding: Onboarding | undefined, now: number, member: boolean | null | undefined): boolean {
  const offer = onboarding?.community;
  if (!offer?.since || offer.done || member === true) return false;
  if (now - offer.since < firstOfferAfter) return false;
  return offer.later === undefined || now >= offer.later;
}

/** Bookkeeping outside the card: starts the waiting time once and ends the offer for a member. Null: nothing to save. */
export function communityProgress(offer: CommunityOffer | undefined, now: number, member: boolean | null | undefined): CommunityOffer | null {
  if (offer?.done) return null;
  if (member === true) return { ...offer, done: true };
  return offer?.since ? null : { ...offer, since: now };
}

/** "Später": one more offer after a pause; the second "Später" ends it. */
export function communityLater(offer: CommunityOffer | undefined, now: number): CommunityOffer {
  return offer?.later === undefined ? { ...offer, later: now + laterPause } : { ...offer, done: true };
}

/** "Zum Discord-Server", "Bin schon dabei" or "Nein, danke". */
export const communityDone = (offer: CommunityOffer | undefined): CommunityOffer => ({ ...offer, done: true });
