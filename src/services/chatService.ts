import { io, Socket } from "socket.io-client";
import { ChatMessage } from "../models/ChatMessage";
import { Conversation, SendMessageResult } from "../models/Conversation";
import { ChatConnectionHandlers, IChatService } from "./interfaces/IChatService";
import { SPORTS_BASE_URL, sportsRequest } from "./sportsHttp";

const SEND_TIMEOUT_MS = 5000;

export class ChatService implements IChatService {
  private socket: Socket | null = null;

  async getConversations(): Promise<Conversation[]> {
    const data = await sportsRequest<Conversation[]>("/chat/conversations");
    return Array.isArray(data) ? data.map((c) => new Conversation(c)) : [];
  }

  async startConversation(email: string): Promise<Conversation> {
    const data = await sportsRequest<Conversation>("/chat/conversations", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    return new Conversation(data);
  }

  async getMessages(conversationId: number): Promise<ChatMessage[]> {
    const data = await sportsRequest<ChatMessage[]>(
      `/chat/conversations/${conversationId}/messages`,
    );
    return Array.isArray(data) ? data.map((m) => new ChatMessage(m)) : [];
  }

  // El token viaja en el handshake (auth.token) y el servidor lo valida al conectar.
  connect(handlers: ChatConnectionHandlers): void {
    this.disconnect();
    const token = localStorage.getItem("accessToken") ?? "";

    const socket = io(`${SPORTS_BASE_URL}/chat`, {
      auth: { token },
      transports: ["websocket"],
    });

    socket.on("connect", () => handlers.onStatusChange(true));
    socket.on("disconnect", () => handlers.onStatusChange(false));
    socket.on("connect_error", (error: Error) => {
      handlers.onStatusChange(false);
      handlers.onError(
        error.message && error.message !== "xhr poll error" && error.message !== "websocket error"
          ? `Chat: ${error.message}`
          : "No se pudo conectar con el chat en tiempo real. Verifica que ms_sports esté activo.",
      );
    });
    socket.on("message:new", (message: ChatMessage) =>
      handlers.onMessage(new ChatMessage(message)),
    );

    this.socket = socket;
  }

  sendMessage(conversationId: number, content: string): Promise<SendMessageResult> {
    const socket = this.socket;
    if (!socket || !socket.connected) {
      return Promise.resolve({
        ok: false,
        errorCase: "NOT_CONNECTED",
        message: "El chat no está conectado. Espera un momento e inténtalo de nuevo.",
      });
    }

    return new Promise((resolve) => {
      socket
        .timeout(SEND_TIMEOUT_MS)
        .emit(
          "message:send",
          { conversationId, content },
          (error: Error | null, ack: SendMessageResult) => {
            if (error) {
              resolve({
                ok: false,
                errorCase: "TIMEOUT",
                message: "El servidor no respondió. El mensaje no se envió.",
              });
              return;
            }
            resolve(
              ack.ok ? { ok: true, message: new ChatMessage(ack.message) } : ack,
            );
          },
        );
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }
}
