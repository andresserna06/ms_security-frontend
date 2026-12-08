import React, { useEffect, useState } from "react";
import { ConversationParticipant } from "../../models/Conversation";
import { participantInitials, participantName } from "./chatFormat";

interface ChatAvatarProps {
  participant: ConversationParticipant;
}

// Foto de perfil del participante; si no tiene o no carga, sus iniciales en verde.
export default function ChatAvatar({ participant }: ChatAvatarProps) {
  const [photoFailed, setPhotoFailed] = useState<boolean>(false);

  useEffect(() => {
    setPhotoFailed(false);
  }, [participant.photo]);

  const showPhoto = Boolean(participant.photo) && !photoFailed;

  return showPhoto ? (
    <img
      src={participant.photo ?? undefined}
      alt={participantName(participant)}
      className="jpa-chat-avatar jpa-chat-avatar-photo rounded-circle flex-shrink-0"
      onError={() => setPhotoFailed(true)}
    />
  ) : (
    <span className="jpa-chat-avatar rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
      {participantInitials(participant)}
    </span>
  );
}
