import { ChatMessage } from "../../models/ChatMessage";
import { Conversation, SendMessageResult } from "../../models/Conversation";

export interface ChatConnectionHandlers {
  onMessage: (message: ChatMessage) => void;
  onStatusChange: (connected: boolean) => void;
  onError: (message: string) => void;
}

export interface IChatService {
  getConversations(): Promise<Conversation[]>;
  // Devuelve la conversación existente si ya había una con ese correo.
  startConversation(email: string): Promise<Conversation>;
  getMessages(conversationId: number): Promise<ChatMessage[]>;

  // Tiempo real (Socket.IO, namespace /chat).
  connect(handlers: ChatConnectionHandlers): void;
  sendMessage(conversationId: number, content: string): Promise<SendMessageResult>;
  disconnect(): void;
}
