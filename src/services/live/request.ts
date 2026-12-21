import type {
  CommandEvent,
  Commands,
  Reply,
  SuccessReplies,
} from "./contracts.ts";

export type RequestSocket = {
  readonly connected: boolean;
  timeout(milliseconds: number): {
    emitWithAck(event: string, payload: object): Promise<Reply>;
  };
};

/** One attempt only: a timeout does not establish whether a mutation happened. */
export function createRequest(socket: RequestSocket) {
  function request<Event extends CommandEvent>(
    event: Event,
    payload: Commands[Event],
  ): Promise<SuccessReplies[Event]>;
  // Retain the original API for controllers with dynamic actions/credentials.
  function request(event: string, payload: object): Promise<Reply>;
  async function request(event: string, payload: object): Promise<Reply> {
    if (!socket.connected)
      throw new Error("Not connected yet. Please try again in a moment.");
    let reply: Reply;
    try {
      reply = await socket.timeout(6000).emitWithAck(event, payload);
    } catch {
      throw new Error("The server did not respond. Please try again.");
    }
    if (!reply.ok) throw new Error(reply.error || "Something went wrong.");
    return reply;
  }
  return request;
}
