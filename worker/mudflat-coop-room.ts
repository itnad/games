// 해루질럿 같이 하기(시험판)의 방 중계. 방 코드 하나가 Durable Object 하나다.
// 게임을 계산하지 않는다: 들어온 사람에게 자리 번호를 주고, 한 사람이 보낸 메시지를 나머지에게 그대로 전달한다.
// 저장하는 것이 없으므로 모두 나가면 방은 사라진다.
import {
  MUDFLAT_COOP_MAX_FRAME_LENGTH,
  MUDFLAT_COOP_MAX_PLAYERS,
  encodeMudflatCoopFrame,
  nextMudflatCoopSeat,
  normalizeMudflatCoopName,
} from "../app/mudflat-coop.js";

type Seat = { id: number; name: string };
type RoomSocket = {
  send(message: string): void;
  close(code?: number, reason?: string): void;
  serializeAttachment(value: Seat): void;
  deserializeAttachment(): Seat | null;
};
type RoomState = {
  acceptWebSocket(socket: RoomSocket): void;
  getWebSockets(): RoomSocket[];
};
declare const WebSocketPair: new () => { 0: unknown; 1: RoomSocket };

export class MudflatCoopRoom {
  private readonly state: RoomState;

  constructor(state: RoomState) {
    this.state = state;
  }

  private seats(except?: RoomSocket) {
    const seats: Array<{ socket: RoomSocket; seat: Seat }> = [];
    for (const socket of this.state.getWebSockets()) {
      if (socket === except) continue;
      const seat = socket.deserializeAttachment();
      if (seat) seats.push({ socket, seat });
    }
    return seats;
  }

  private broadcast(message: string, except?: RoomSocket) {
    for (const { socket } of this.seats(except)) {
      try { socket.send(message); } catch { /* 이미 끊긴 연결은 close 처리에서 정리된다. */ }
    }
  }

  async fetch(request: Request) {
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("expected websocket", { status: 426 });
    const name = normalizeMudflatCoopName(new URL(request.url).searchParams.get("name"));
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    const current = this.seats();
    const id = nextMudflatCoopSeat(current.map((item) => item.seat.id), MUDFLAT_COOP_MAX_PLAYERS);
    this.state.acceptWebSocket(server);
    if (!id) {
      // 자리가 없으면 연결은 받아서 이유를 알려 주고 닫는다(브라우저는 거절된 연결의 이유를 읽을 수 없다).
      server.send(encodeMudflatCoopFrame(0, JSON.stringify({ t: "full" })));
      server.close(4001, "room full");
    } else {
      server.serializeAttachment({ id, name });
      server.send(encodeMudflatCoopFrame(0, JSON.stringify({ t: "hello", id, peers: current.map((item) => item.seat) })));
      this.broadcast(encodeMudflatCoopFrame(0, JSON.stringify({ t: "join", id, name })), server);
    }
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  webSocketMessage(socket: RoomSocket, message: string | ArrayBuffer) {
    const seat = socket.deserializeAttachment();
    if (!seat || typeof message !== "string" || message.length > MUDFLAT_COOP_MAX_FRAME_LENGTH) return;
    this.broadcast(encodeMudflatCoopFrame(seat.id, message), socket);
  }

  private leave(socket: RoomSocket) {
    const seat = socket.deserializeAttachment();
    if (seat) this.broadcast(encodeMudflatCoopFrame(0, JSON.stringify({ t: "leave", id: seat.id })), socket);
  }

  webSocketClose(socket: RoomSocket, code: number) {
    this.leave(socket);
    try { socket.close(code === 1005 || code === 1006 ? 1000 : code, "closed"); } catch { /* 이미 닫혔다. */ }
  }

  webSocketError(socket: RoomSocket) {
    this.leave(socket);
  }
}
