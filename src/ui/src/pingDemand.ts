// Latency checks (a ping to the router and to 1.1.1.1) only while something on screen shows a ping: the network
// widget, the gaming view's ping tile or a built widget with a ping value. The host stops by itself 15 s after the
// last renewal, so a closed or reloaded interface never leaves the ping running.
import { useEffect } from "react";
import { call, nativeAvailable } from "./bridge";

const RENEW_MS = 5000;
// Swiping or re-rendering unmounts and mounts a widget within a moment: keep the ping (and its values) meanwhile.
const RELEASE_DELAY_MS = 1500;

let users = 0;
let renewTimer: ReturnType<typeof setInterval> | undefined;
let releaseTimer: ReturnType<typeof setTimeout> | undefined;

const send = (enabled: boolean) => void call("network.ping", { enabled }).catch(() => undefined);

function acquire() {
  users++;
  if (releaseTimer !== undefined) { clearTimeout(releaseTimer); releaseTimer = undefined; }
  if (renewTimer !== undefined || !nativeAvailable()) return;
  send(true);
  renewTimer = setInterval(() => send(true), RENEW_MS);
}

function release() {
  users = Math.max(0, users - 1);
  if (users > 0 || renewTimer === undefined) return;
  releaseTimer = setTimeout(() => {
    releaseTimer = undefined;
    if (users > 0 || renewTimer === undefined) return;
    clearInterval(renewTimer); renewTimer = undefined;
    send(false);
  }, RELEASE_DELAY_MS);
}

/** Keeps the host's latency check running while the calling component shows a ping and `active` is true. */
export function usePingDemand(active = true) {
  useEffect(() => {
    if (!active) return;
    acquire();
    return release;
  }, [active]);
}
