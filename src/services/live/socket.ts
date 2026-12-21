import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import type { Command, Notifications } from "./contracts.ts";
import { createRequest } from "./request.ts";
import { subscribeHeart } from "./subscriptions.ts";

// The only socket creation site. Facade, recovery and hearts share its lifetime.
export const socket: Socket<Notifications> = io({ autoConnect: false });
export const request = createRequest(socket);
/** Strict event-specific entry point for new callers; no payload normalization. */
export const command: Command = request;
export function onHeart(handler: Notifications["room:heart"]) {
  return subscribeHeart(socket, handler);
}
