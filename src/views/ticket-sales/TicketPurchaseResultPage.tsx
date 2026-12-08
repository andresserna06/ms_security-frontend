import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CBadge } from "@coreui/react";
import { serviceContainer } from "../../services/serviceContainer";
import { PaymentStatusResponse } from "../../models/Ticket";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";

const POLL_INTERVAL_MS = 4000;
const MAX_ATTEMPTS = 20;

function dbg(event: string, data?: Record<string, unknown>) {
  console.info("[EPAYCO-DBG]", { ts: new Date().toISOString(), event, ...(data ?? {}) });
}

function formatMoney(value: number | null | undefined, currency?: string | null): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  const amount = Number(value).toLocaleString("es-CO");
  return currency ? `${amount} ${currency}` : `$${amount}`;
}

function statusColor(status?: string): string {
  switch (String(status ?? "").toUpperCase()) {
    case "PAID": return "success";
    case "PENDING": return "warning";
    case "REJECTED":
    case "FAILED": return "danger";
    default: return "secondary";
  }
}

function statusLabel(status?: string): string {
  switch (String(status ?? "").toUpperCase()) {
    case "PAID": return "Pago aprobado";
    case "PENDING": return "Pendiente";
    case "REJECTED": return "Pago rechazado";
    case "FAILED": return "Pago fallido";
    default: return status || "Desconocido";
  }
}

export default function TicketPurchaseResultPage() {
  const navigate = useNavigate();
  const { ticketService } = serviceContainer;

  const reference = sessionStorage.getItem("pendingPaymentReference") || "";
  const storedGateway = sessionStorage.getItem("pendingPaymentGateway") || "";
  const storedTicketIdRaw = sessionStorage.getItem("pendingTicketId") || "";
  const storedTicketId = storedTicketIdRaw ? Number(storedTicketIdRaw) : null;

  const [statusData, setStatusData] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [polling, setPolling] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<number>(0);
  const [stopped, setStopped] = useState<boolean>(false);

  const attemptsRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    dbg("result:mount", { reference: reference || null, hash: window.location.hash, href: window.location.href });
    const onHashChange = () => dbg("route:hashchange", { hash: window.location.hash, href: window.location.href, source: "result" });
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      const dataType = data && typeof data === "object" ? (data.type ?? data.event ?? data.action ?? "object") : typeof data;
      dbg("window:message", { origin: event.origin, dataType, sameOrigin: event.origin === window.location.origin, source: "result" });
    };
    const onError = (event: ErrorEvent) => {
      dbg("window:error", { message: event.message, filename: event.filename, lineno: event.lineno, colno: event.colno, error: event.error?.message ?? null, source: "result" });
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason: any = event.reason;
      dbg("window:unhandledrejection", { message: reason?.message ?? String(reason), source: "result" });
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("message", onMessage);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      dbg("result:unmount", { reference: reference || null, hash: window.location.hash });
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
      stoppedRef.current = true;
      clearTimer();
    };
  }, [reference]);

  const fetchStatus = useCallback(
    async (manual = false) => {
      if (!reference) return;
      if (manual) {
        setError(null);
        setStopped(false);
        stoppedRef.current = false;
        attemptsRef.current = 0;
        setAttempts(0);
        dbg("poll:manual-restart", { reference, source: "result" });
      }
      setPolling(true);
      try {
        dbg("poll:request", { reference, attempt: attemptsRef.current + 1, source: "result" });
        const data = await ticketService.getPaymentStatus(reference);
        setStatusData(data);
        setError(null);
        const normalized = String(data.status ?? "").toUpperCase();
        dbg("poll:tick", { reference, attempt: attemptsRef.current + 1, status: normalized, ticketId: data.ticketId ?? null, source: "result" });

        const terminal = normalized === "PAID" || normalized === "REJECTED" || normalized === "FAILED";
        if (terminal) {
          clearTimer();
          setStopped(true);
          stoppedRef.current = true;
          dbg("poll:terminal", { reference, status: normalized, source: "result" });
          return;
        }

        attemptsRef.current += 1;
        setAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setStopped(true);
          stoppedRef.current = true;
          dbg("poll:max-attempts", { reference, attempts: attemptsRef.current, status: normalized, source: "result" });
          return;
        }

        clearTimer();
        timerRef.current = window.setTimeout(() => {
          if (!stoppedRef.current) void fetchStatus(false);
        }, POLL_INTERVAL_MS);
      } catch (err: any) {
        const message = err?.message || "No fue posible consultar el estado del pago.";
        setError(message);
        dbg("poll:error", { reference, attempt: attemptsRef.current + 1, message, source: "result" });
        attemptsRef.current += 1;
        setAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setStopped(true);
          stoppedRef.current = true;
          dbg("poll:max-attempts-error", { reference, attempts: attemptsRef.current, source: "result" });
          return;
        }
        clearTimer();
        timerRef.current = window.setTimeout(() => {
          if (!stoppedRef.current) void fetchStatus(false);
        }, POLL_INTERVAL_MS);
      } finally {
        setPolling(false);
        setLoading(false);
      }
    },
    [reference, ticketService],
  );

  useEffect(() => {
    if (!reference) {
      setLoading(false);
      setError("No se encontró una referencia de pago guardada. Vuelve a la compra e inténtalo de nuevo.");
      dbg("result:no-reference", { hash: window.location.hash });
      return;
    }
    dbg("poll:start", { reference, source: "result" });
    void fetchStatus(false);
    return () => {
      stoppedRef.current = true;
      clearTimer();
    };
  }, [reference, fetchStatus]);

  const normalized = String(statusData?.status ?? "PENDING").toUpperCase();
  const isPending = normalized === "PENDING";
  const isPaid = normalized === "PAID";
  const isRejected = normalized === "REJECTED" || normalized === "FAILED";

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Resultado del pago</h2>
          <p className="text-body-secondary mb-0 small">Consulta el estado real del pago en el backend.</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/dashboard")}>Volver al dashboard</button>
          <button type="button" className="btn btn-outline-primary" onClick={() => navigate("/my-tickets")}>Mis boletos</button>
        </div>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}

      <div className="card shadow-sm">
        <div className="card-body">
          {!reference ? (
            <Alert type="warning" message="No se encontró una referencia de pago guardada. Vuelve a la compra e inténtalo de nuevo." />
          ) : loading && !statusData ? (
            <Loader text="Consultando estado del pago..." />
          ) : (
            <div className="d-flex flex-column gap-3">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="text-body-secondary">Estado:</span>
                <CBadge color={statusColor(statusData?.status)} shape="rounded-pill">{statusLabel(statusData?.status)}</CBadge>
                {polling ? <span className="small text-body-secondary">Consultando...</span> : null}
              </div>
              <div className="row g-2 small">
                <div className="col-md-6"><div className="text-body-secondary">Referencia</div><div className="fw-semibold text-break">{reference}</div></div>
                <div className="col-md-6"><div className="text-body-secondary">Boleto</div><div className="fw-semibold">{statusData?.ticketId ?? storedTicketId ?? "-"}</div></div>
                <div className="col-md-6"><div className="text-body-secondary">Monto</div><div className="fw-semibold">{formatMoney(statusData?.amount ?? null, statusData?.currency)}</div></div>
                <div className="col-md-6"><div className="text-body-secondary">Pasarela</div><div className="fw-semibold">{statusData?.gateway ?? storedGateway ?? "-"}</div></div>
              </div>

              {isPending ? <Alert type="info" message={stopped && attempts >= MAX_ATTEMPTS ? "La confirmación está tardando más de lo esperado. El pago puede seguir en proceso. Puedes volver a consultar en unos momentos." : "Compra creada (PENDING). Esperando confirmación de ePayco. Esta pantalla se actualiza automáticamente."} /> : null}
              {isPaid ? <Alert type="success" message="Pago aprobado. Tu boleto fue confirmado." /> : null}
              {isRejected ? <Alert type="danger" message={normalized === "REJECTED" ? "El pago fue rechazado. Puedes intentarlo de nuevo con otro método o reintentar la compra." : "El pago falló. Puedes intentarlo de nuevo."} /> : null}

              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="btn btn-outline-primary" onClick={() => void fetchStatus(true)} disabled={polling}>{polling ? "Consultando..." : "Volver a consultar"}</button>
                {isRejected ? <button type="button" className="btn btn-sports-primary" onClick={() => navigate("/ticket-purchase")}>Intentar de nuevo</button> : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
