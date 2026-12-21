import type { Socket } from "socket.io-client";
import type { Notifications } from "./contracts.ts";

export type LiveSocket = Pick<
  Socket<Notifications>,
  "connected" | "connect" | "on" | "off"
>;

/** Subscribe to hearts sent by participants (delivered to the host only). */
export function subscribeHeart(
  socket: LiveSocket,
  handler: Notifications["room:heart"],
) {
  socket.on("room:heart", handler);
  return () => {
    socket.off("room:heart", handler);
  };
}
