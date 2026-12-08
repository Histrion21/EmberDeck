/** PC actions the host can run (PowerService). Kept free of React so the profile validation can use it. */
export const powerActionIds = ["lock", "sleep", "displayoff", "hibernate", "logoff", "restart", "shutdown"] as const;
export type PowerAction = (typeof powerActionIds)[number];
export const isPowerAction = (v: unknown): v is PowerAction => typeof v === "string" && (powerActionIds as readonly string[]).includes(v);
