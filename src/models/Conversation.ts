import { ChatMessage } from "./ChatMessage";

export type ChatProfile = "FAN" | "PLAYER";

// El otro participante de la conversación (nunca el usuario actual).
// name, email y photo llegan en null si ms_security no respondió;
// photo también es null si el usuario no tiene foto de perfil.
export interface ConversationParticipant {
  userId: number;
  name: string | null;
  email: string | null;
  photo: string | null;
  profiles: ChatProfile[];
}

export class Conversation {
  id!: number;
  participant!: ConversationParticipant;
  lastMessage!: ChatMessage | null;
  createdAt!: string;
  lastMessageAt!: string | null;

  constructor(data?: Partial<Conversation>) {
    if (data) {
      Object.assign(this, data);
      this.lastMessage = data.lastMessage ? new ChatMessage(data.lastMessage) : null;
    }
  }
}

// Respuesta (ack) del servidor al enviar un mensaje por el socket.
export type SendMessageResult =
  | { ok: true; message: ChatMessage }
  | { ok: false; errorCase: string; message: string };
