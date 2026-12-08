import { ChatProfile, ConversationParticipant } from "../../models/Conversation";

// Utilidades de presentación compartidas por los componentes del chat.

export function participantName(participant: ConversationParticipant): string {
  return participant.name?.trim() || participant.email || `Usuario #${participant.userId}`;
}

export function participantInitials(participant: ConversationParticipant): string {
  const words = participantName(participant).split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export const PROFILE_LABELS: Record<ChatProfile, string> = {
  FAN: "Hincha",
  PLAYER: "Jugador",
};

export function formatMessageTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  return sameDay
    ? date.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("es-CO", { day: "2-digit", month: "short" });
}
