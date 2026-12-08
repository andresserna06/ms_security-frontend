import React, { useMemo, useState } from "react";
import { CBadge } from "@coreui/react";
import { Conversation } from "../../models/Conversation";
import {
  formatMessageTime,
  participantInitials,
  participantName,
  PROFILE_LABELS,
} from "./chatFormat";

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: number | null;
  currentUserId: number | null;
  unreadIds: Set<number>;
  onSelect: (conversation: Conversation) => void;
}

// Lista de conversaciones del usuario con buscador por nombre o correo.
export default function ConversationList({
  conversations,
  selectedId,
  currentUserId,
  unreadIds,
  onSelect,
}: ConversationListProps) {
  const [search, setSearch] = useState<string>("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((c) =>
      [c.participant.name, c.participant.email]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [conversations, search]);

  return (
    <div className="d-flex flex-column h-100">
      <input
        type="search"
        className="form-control mb-2"
        placeholder="Buscar conversación..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="jpa-chat-list list-group flex-grow-1 overflow-auto">
        {filtered.length === 0 ? (
          <div className="text-body-secondary small p-2">
            {conversations.length === 0
              ? "Aún no tienes conversaciones. Inicia una con el correo de otro hincha o jugador."
              : "No hay conversaciones que coincidan con la búsqueda."}
          </div>
        ) : (
          filtered.map((conversation) => {
            const { participant, lastMessage } = conversation;
            const active = conversation.id === selectedId;
            const preview = lastMessage
              ? `${lastMessage.senderUserId === currentUserId ? "Tú: " : ""}${lastMessage.content}`
              : "Sin mensajes todavía";
            return (
              <button
                key={conversation.id}
                type="button"
                className={`list-group-item list-group-item-action d-flex gap-2 align-items-center ${
                  active ? "active" : ""
                }`}
                onClick={() => onSelect(conversation)}
              >
                <span
                  className="jpa-chat-avatar rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                >
                  {participantInitials(participant)}
                </span>
                <span className="flex-grow-1 text-start" style={{ minWidth: 0 }}>
                  <span className="d-flex justify-content-between">
                    <strong className="text-truncate">{participantName(participant)}</strong>
                    <small className={active ? "" : "text-body-secondary"}>
                      {lastMessage ? formatMessageTime(lastMessage.sentAt) : ""}
                    </small>
                  </span>
                  <span className="d-flex justify-content-between align-items-center gap-1">
                    <small
                      className={`text-truncate d-block ${active ? "" : "text-body-secondary"}`}
                    >
                      {preview}
                    </small>
                    {unreadIds.has(conversation.id) ? (
                      <CBadge color="danger" shape="rounded-pill">
                        nuevo
                      </CBadge>
                    ) : null}
                  </span>
                  <span className="d-flex gap-1 mt-1">
                    {participant.profiles.map((profile) => (
                      <CBadge
                        key={profile}
                        className={`fw-normal ${
                          profile === "PLAYER" ? "jpa-chat-badge-player" : "jpa-chat-badge-fan"
                        }`}
                      >
                        {PROFILE_LABELS[profile]}
                      </CBadge>
                    ))}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
