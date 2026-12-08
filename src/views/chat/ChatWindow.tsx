import React, { useEffect, useRef, useState } from "react";
import { CBadge } from "@coreui/react";
import { ChatMessage } from "../../models/ChatMessage";
import { Conversation } from "../../models/Conversation";
import Loader from "../../components/common/Loader";
import GenericButton from "../../components/common/GenericButton";
import {
  formatMessageTime,
  participantInitials,
  participantName,
  PROFILE_LABELS,
} from "./chatFormat";

const MAX_LENGTH = 1000;

interface ChatWindowProps {
  conversation: Conversation | null;
  messages: ChatMessage[];
  currentUserId: number | null;
  loading: boolean;
  connected: boolean;
  onSend: (content: string) => Promise<boolean>;
}

// Historial de la conversación seleccionada y caja para escribir.
export default function ChatWindow({
  conversation,
  messages,
  currentUserId,
  loading,
  connected,
  onSend,
}: ChatWindowProps) {
  const [draft, setDraft] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    setDraft("");
  }, [conversation?.id]);

  if (!conversation) {
    return (
      <div className="h-100 d-flex align-items-center justify-content-center text-body-secondary">
        Selecciona una conversación o inicia una nueva.
      </div>
    );
  }

  const trimmed = draft.trim();
  const canSend = connected && !sending && trimmed.length > 0 && draft.length <= MAX_LENGTH;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSend) return;
    setSending(true);
    const sent = await onSend(trimmed);
    setSending(false);
    if (sent) setDraft("");
  };

  const { participant } = conversation;

  return (
    <div className="d-flex flex-column h-100">
      <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-2">
        <span
          className="jpa-chat-avatar rounded-circle d-flex align-items-center justify-content-center"
        >
          {participantInitials(participant)}
        </span>
        <div className="flex-grow-1">
          <div className="fw-semibold">{participantName(participant)}</div>
          <small className="text-body-secondary">{participant.email ?? ""}</small>
        </div>
        {participant.profiles.map((profile) => (
          <CBadge
            key={profile}
            className={profile === "PLAYER" ? "jpa-chat-badge-player" : "jpa-chat-badge-fan"}
          >
            {PROFILE_LABELS[profile]}
          </CBadge>
        ))}
      </div>

      <div className="jpa-chat-messages flex-grow-1 overflow-auto p-2" style={{ minHeight: 0 }}>
        {loading ? (
          <Loader text="Cargando mensajes..." />
        ) : messages.length === 0 ? (
          <div className="text-center text-body-secondary small mt-3">
            Aún no hay mensajes. ¡Escribe el primero!
          </div>
        ) : (
          messages.map((message) => {
            const mine = message.senderUserId === currentUserId;
            return (
              <div
                key={message.id}
                className={`d-flex mb-2 ${mine ? "justify-content-end" : "justify-content-start"}`}
              >
                <div className={`jpa-chat-bubble px-3 py-2 ${mine ? "mine" : "theirs"}`}>
                  <div>{message.content}</div>
                  <div
                    className={`text-end small ${mine ? "text-white-50" : "text-body-secondary"}`}
                  >
                    {formatMessageTime(message.sentAt)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form className="border-top pt-2 mt-2" onSubmit={handleSubmit}>
        <div className="d-flex gap-2">
          <textarea
            className="form-control"
            rows={2}
            placeholder={connected ? "Escribe un mensaje..." : "Conectando con el chat..."}
            value={draft}
            maxLength={MAX_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <GenericButton
            label={sending ? "Enviando..." : "Enviar"}
            type="submit"
            disabled={!canSend}
            className="btn-sports-primary"
          />
        </div>
        <small className="text-body-secondary">
          {draft.length}/{MAX_LENGTH} · Enter para enviar, Shift+Enter para nueva línea
        </small>
      </form>
    </div>
  );
}
