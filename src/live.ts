// Compatibility facade: all consumers share the service-owned socket and hook.
export { onHeart, request } from "./services/live/socket.ts";
export { useLive } from "./services/live/useLive.ts";
export type { Answer, AuthoredQuestion } from "./services/live/contracts.ts";
