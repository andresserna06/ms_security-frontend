// Mensaje de una conversación del chat (HU-GH-01).
export class ChatMessage {
  id!: number;
  conversationId!: number;
  senderUserId!: number;
  content!: string;
  sentAt!: string;

  constructor(data?: Partial<ChatMessage>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}
