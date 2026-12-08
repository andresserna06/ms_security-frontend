import React, { useCallback, useEffect, useRef, useState } from "react";
import { CBadge, CCard, CCardBody, CCardHeader, CCol, CRow } from "@coreui/react";
import { ChatMessage } from "../../models/ChatMessage";
import { Conversation } from "../../models/Conversation";
import { IChatService } from "../../services/interfaces/IChatService";
import { serviceContainer } from "../../services/serviceContainer";
import authService from "../../services/authService";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";
import ConversationList from "./ConversationList";
import ChatWindow from "./ChatWindow";
import StartConversationForm from "./StartConversationForm";
import "./ChatPage.scss";

export interface ChatPageProps {
  chatService?: IChatService;
}

const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;

// HU-GH-01: chat privado entre hinchas y jugadores en tiempo real.
// Coordina el estado; la vista la pintan ConversationList, ChatWindow y StartConversationForm.
export default function ChatPage({ chatService = serviceContainer.chatService }: ChatPageProps) {
  const currentUserId = authService.getUserId();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState<boolean>(true);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);
  const [unreadIds, setUnreadIds] = useState<Set<number>>(new Set());

  const [connected, setConnected] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState<boolean>(false);

  // El manejador del socket se registra una vez; lee la conversación abierta desde aquí.
  const selectedIdRef = useRef<number | null>(null);
  useEffect(() => {
    selectedIdRef.current = selected?.id ?? null;
  }, [selected]);

  const loadConversations = useCallback(async () => {
    try {
      setConversations(await chatService.getConversations());
    } catch (err) {
      setError(errorMessage(err, "No se pudieron cargar las conversaciones."));
    } finally {
      setLoadingConversations(false);
    }
  }, [chatService]);

  // Mensaje nuevo (propio o recibido): actualiza la lista y, si está abierta, la conversación.
  const handleIncomingMessage = useCallback(
    (message: ChatMessage) => {
      if (message.conversationId === selectedIdRef.current) {
        setMessages((current) =>
          current.some((m) => m.id === message.id) ? current : [...current, message],
        );
      } else if (message.senderUserId !== currentUserId) {
        setUnreadIds((current) => new Set(current).add(message.conversationId));
      }

      setConversations((current) => {
        const existing = current.find((c) => c.id === message.conversationId);
        if (!existing) {
          // Alguien nos escribió por primera vez: se recarga la lista para traer sus datos.
          void loadConversations();
          return current;
        }
        const updated = new Conversation({
          ...existing,
          lastMessage: message,
          lastMessageAt: message.sentAt,
        });
        return [updated, ...current.filter((c) => c.id !== message.conversationId)];
      });
    },
    [currentUserId, loadConversations],
  );

  useEffect(() => {
    void loadConversations();
    chatService.connect({
      onMessage: handleIncomingMessage,
      onStatusChange: setConnected,
      onError: setError,
    });
    // Al salir de la página (o cerrar sesión) se cierra el socket.
    return () => chatService.disconnect();
  }, [chatService, loadConversations, handleIncomingMessage]);

  const openConversation = async (conversation: Conversation) => {
    setSelected(conversation);
    setUnreadIds((current) => {
      const next = new Set(current);
      next.delete(conversation.id);
      return next;
    });
    setMessages([]);
    setLoadingMessages(true);
    try {
      setMessages(await chatService.getMessages(conversation.id));
    } catch (err) {
      setError(errorMessage(err, "No se pudieron cargar los mensajes."));
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleStart = async (email: string): Promise<boolean> => {
    setStarting(true);
    setStartError(null);
    try {
      const conversation = await chatService.startConversation(email);
      setConversations((current) =>
        current.some((c) => c.id === conversation.id)
          ? current
          : [conversation, ...current],
      );
      await openConversation(conversation);
      return true;
    } catch (err) {
      setStartError(errorMessage(err, "No se pudo iniciar la conversación."));
      return false;
    } finally {
      setStarting(false);
    }
  };

  const handleSend = async (content: string): Promise<boolean> => {
    if (!selected) return false;
    const result = await chatService.sendMessage(selected.id, content);
    if (!result.ok) {
      setError(result.message);
      return false;
    }
    // El servidor también emite "message:new"; el id evita duplicarlo.
    handleIncomingMessage(result.message);
    return true;
  };

  return (
    <CCard className="jpa-chat mb-4">
      <CCardHeader className="jpa-chat-header d-flex justify-content-between align-items-center">
        <strong>Chat</strong>
        <CBadge
          color={connected ? undefined : "secondary"}
          className={connected ? "badge-sports" : undefined}
        >
          {connected ? "Conectado" : "Desconectado"}
        </CBadge>
      </CCardHeader>
      <CCardBody>
        {error ? <Alert message={error} onClose={() => setError(null)} /> : null}
        <CRow className="g-3" style={{ height: "70vh" }}>
          <CCol md={4} className="d-flex flex-column h-100 border-end">
            <div className="mb-3">
              <StartConversationForm
                submitting={starting}
                error={startError}
                onSubmit={handleStart}
              />
            </div>
            <div className="flex-grow-1" style={{ minHeight: 0 }}>
              {loadingConversations ? (
                <Loader text="Cargando conversaciones..." />
              ) : (
                <ConversationList
                  conversations={conversations}
                  selectedId={selected?.id ?? null}
                  currentUserId={currentUserId}
                  unreadIds={unreadIds}
                  onSelect={openConversation}
                />
              )}
            </div>
          </CCol>
          <CCol md={8} className="h-100">
            <ChatWindow
              conversation={selected}
              messages={messages}
              currentUserId={currentUserId}
              loading={loadingMessages}
              connected={connected}
              onSend={handleSend}
            />
          </CCol>
        </CRow>
      </CCardBody>
    </CCard>
  );
}
