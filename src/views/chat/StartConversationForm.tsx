import React, { useState } from "react";
import FormInput from "../../components/common/FormInput";
import GenericButton from "../../components/common/GenericButton";

interface StartConversationFormProps {
  submitting: boolean;
  error: string | null;
  onSubmit: (email: string) => Promise<boolean>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Inicia (o retoma) una conversación con otro usuario a partir de su correo.
export default function StartConversationForm({
  submitting,
  error,
  onSubmit,
}: StartConversationFormProps) {
  const [email, setEmail] = useState<string>("");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();
    if (!value) {
      setLocalError("El correo del destinatario es obligatorio");
      return;
    }
    if (!EMAIL_PATTERN.test(value)) {
      setLocalError("El correo del destinatario no es válido");
      return;
    }
    setLocalError(null);
    if (await onSubmit(value)) {
      setEmail("");
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormInput
        label="Nueva conversación"
        name="chat-recipient-email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="correo@ejemplo.com"
        error={localError ?? error}
        className="mb-2"
      />
      <GenericButton
        label={submitting ? "Buscando..." : "Iniciar chat"}
        type="submit"
        disabled={submitting}
        className="w-100 btn-sports-primary"
      />
    </form>
  );
}
