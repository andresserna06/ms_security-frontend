import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { CBadge } from "@coreui/react";
import { serviceContainer } from "../../services/serviceContainer";
import { PaymentStatusResponse, Ticket } from "../../models/Ticket";
import { Match } from "../../models/Match";
import { Team } from "../../models/Team";
import { SeatingZone } from "../../models/SeatingZone";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";

const POLL_INTERVAL_MS = 4000;
const MAX_ATTEMPTS = 20;

function formatDateTime(value?: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("es-CO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMoney(value: number | null | undefined, currency?: string | null): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  const amount = Number(value).toLocaleString("es-CO");
  return currency ? `${amount} ${currency}` : `$${amount}`;
}

function statusColor(status?: string): string {
  switch (String(status ?? "").toUpperCase()) {
    case "PAID":
      return "success";
    case "PENDING":
      return "warning";
    case "REJECTED":
    case "FAILED":
      return "danger";
    default:
      return "secondary";
  }
}

function statusLabel(status?: string): string {
  switch (String(status ?? "").toUpperCase()) {
    case "PAID":
      return "Pago aprobado";
    case "PENDING":
      return "Pendiente";
    case "REJECTED":
      return "Pago rechazado";
    case "FAILED":
      return "Pago fallido";
    default:
      return status || "Desconocido";
  }
}

export default function TicketPurchaseResultPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { authService, ticketService, fanService, matchService, teamService, seatingZoneService, venueService } =
    serviceContainer;

  const state = (location.state ?? {}) as { reference?: string; ticketId?: number | null; gateway?: string; openError?: string | null };
  const reference =
    searchParams.get("reference") ||
    state.reference ||
    sessionStorage.getItem("pendingPaymentReference") ||
    ""; 
  const [openError] = useState<string | null>(state.openError ?? null);
  const [epaycoCreateError, setEpaycoCreateError] = useState<string | null>(
    sessionStorage.getItem("epaycoCheckoutError"),
  );

  useEffect(() => {
    const handler = () => setEpaycoCreateError(sessionStorage.getItem("epaycoCheckoutError"));
    window.addEventListener("epayco:create-transaction-rejected", handler as EventListener);
    return () => window.removeEventListener("epayco:create-transaction-rejected", handler as EventListener);
  }, []);

  const [statusData, setStatusData] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [polling, setPolling] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<number>(0);
  const [stopped, setStopped] = useState<boolean>(false);

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [zone, setZone] = useState<SeatingZone | null>(null);
  const [fanLabel, setFanLabel] = useState<string>("");

  const attemptsRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);

  const teamsById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const teamName = (id: number | null | undefined) => {
    if (id === null || id === undefined) return "Por definir";
    return teamsById.get(id)?.name ?? `Equipo #${id}`;
  };

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const loadTicketDetails = useCallback(
    async (status: PaymentStatusResponse) => {
      try {
        const userId = authService.getUserId();
        if (!userId) return;
        const fan = await fanService.getByUserId(userId);
        if (!fan) return;
        setFanLabel(`#${fan.id} (usuario ${fan.userId})`);

        const tickets = await ticketService.getByFan(fan.id);
        const found =
          tickets.find((t) => String(t.id) === String(status.ticketId)) ||
          tickets.find((t) => t.paymentReference === status.reference) ||
          null;
        setTicket(found);

        const matchId = found?.matchId;
        if (matchId) {
          const [matchesData, teamsData] = await Promise.all([
            matchService.getAll(),
            teamService.getAll(),
          ]);
          setTeams(teamsData);
          const foundMatch = matchesData.find((m) => m.id === matchId) ?? null;
          setMatch(foundMatch);

          if (foundMatch?.venueId && found?.seatingZoneId) {
            try {
              const zones = await seatingZoneService.getByVenue(foundMatch.venueId, { all: true });
              setZone(zones.find((z) => z.id === found.seatingZoneId) ?? null);
            } catch {
              // sin detalle de localidad
            }
          } else if (found?.seatingZoneId) {
            // sin venue, no consultamos
          }
        } else {
          const teamsData = await teamService.getAll();
          setTeams(teamsData);
        }
      } catch {
        // detalle opcional
      }
    },
    [authService, fanService, ticketService, matchService, teamService, seatingZoneService],
  );

  const fetchStatus = useCallback(
    async (manual = false) => {
      if (!reference) return;
      if (manual) {
        setError(null);
        setStopped(false);
        stoppedRef.current = false;
        attemptsRef.current = 0;
        setAttempts(0);
      }
      setPolling(true);
      try {
        const data = await ticketService.getPaymentStatus(reference);
        setStatusData(data);
        setError(null);

        const normalized = String(data.status ?? "").toUpperCase();
        const terminal = normalized === "PAID" || normalized === "REJECTED" || normalized === "FAILED";
        if (terminal) {
          clearTimer();
          setStopped(true);
          stoppedRef.current = true;
          if (normalized === "PAID") {
            void loadTicketDetails(data);
          }
          return;
        }

        attemptsRef.current += 1;
        setAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setStopped(true);
          stoppedRef.current = true;
          return;
        }

        clearTimer();
        timerRef.current = window.setTimeout(() => {
          if (!stoppedRef.current) void fetchStatus(false);
        }, POLL_INTERVAL_MS);
      } catch (err: any) {
        setError(err?.message || "No fue posible consultar el estado del pago.");
        attemptsRef.current += 1;
        setAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setStopped(true);
          stoppedRef.current = true;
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
    [reference, ticketService, loadTicketDetails],
  );

  useEffect(() => {
    if (!reference) {
      setLoading(false);
      setError("No se recibió una referencia de pago para consultar.");
      return;
    }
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
          <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/ticket-purchase")}>
            Comprar otra entrada
          </button>
          <button type="button" className="btn btn-outline-primary" onClick={() => navigate("/my-tickets")}>
            Mis boletos
          </button>
        </div>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {openError ? (
        <Alert type={openError.startsWith("(b)") ? "danger" : "warning"} message={openError} />
      ) : null}
      {epaycoCreateError && !openError?.startsWith("(b)") ? (
        <Alert type="danger" message={`(b) ePayco rechazo create/transaction (403): ${epaycoCreateError}`} />
      ) : null}

      <div className="card shadow-sm">
        <div className="card-body">
          {!reference ? (
            <Alert type="warning" message="No se encontró una referencia de pago. Vuelve a la compra e inténtalo de nuevo." />
          ) : loading && !statusData ? (
            <Loader text="Consultando estado del pago..." />
          ) : (
            <div className="d-flex flex-column gap-3">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="text-body-secondary">Estado:</span>
                <CBadge color={statusColor(statusData?.status)} shape="rounded-pill">
                  {statusLabel(statusData?.status)}
                </CBadge>
                {polling ? <span className="small text-body-secondary">Consultando...</span> : null}
              </div>

              <div className="row g-2 small">
                <div className="col-md-6">
                  <div className="text-body-secondary">Referencia</div>
                  <div className="fw-semibold text-break">{reference}</div>
                </div>
                <div className="col-md-6">
                  <div className="text-body-secondary">Boleto</div>
                  <div className="fw-semibold">{statusData?.ticketId ?? state.ticketId ?? "-"}</div>
                </div>
                <div className="col-md-6">
                  <div className="text-body-secondary">Monto</div>
                  <div className="fw-semibold">{formatMoney(statusData?.amount ?? null, statusData?.currency)}</div>
                </div>
                <div className="col-md-6">
                  <div className="text-body-secondary">Pasarela</div>
                  <div className="fw-semibold">{statusData?.gateway ?? state.gateway ?? "-"}</div>
                </div>
              </div>

              {isPending ? (
                <Alert
                  type="info"
                  message={
                    stopped && attempts >= MAX_ATTEMPTS
                      ? "La confirmación está tardando más de lo esperado. El pago puede seguir en proceso. Puedes volver a consultar en unos momentos."
                      : "Compra creada (PENDING). Esperando confirmación de ePayco. Esta pantalla se actualiza automáticamente."
                  }
                />
              ) : null}

              {isPaid ? (
                <Alert type="success" message="Pago aprobado. Tu boleto fue confirmado." />
              ) : null}

              {isRejected ? (
                <Alert
                  type="danger"
                  message={
                    normalized === "REJECTED"
                      ? "El pago fue rechazado. Puedes intentarlo de nuevo con otro método o reintentar la compra."
                      : "El pago falló. Puedes intentarlo de nuevo."
                  }
                />
              ) : null}

              {isPaid ? (
                <div className="border rounded p-3">
                  <div className="fw-semibold mb-2">Boleto</div>
                  <div className="row g-2 small">
                    <div className="col-md-6">
                      <div className="text-body-secondary">Partido</div>
                      <div className="fw-semibold">
                        {match ? `${teamName(match.homeTeamId)} vs ${teamName(match.awayTeamId)}` : (ticket ? `Partido #${ticket.matchId}` : "-")}
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="text-body-secondary">Localidad</div>
                      <div className="fw-semibold">{zone?.name ?? (ticket ? `Localidad #${ticket.seatingZoneId}` : "-")}</div>
                    </div>
                    <div className="col-md-6">
                      <div className="text-body-secondary">Aficionado</div>
                      <div className="fw-semibold">{fanLabel || (ticket ? `Aficionado #${ticket.fanId}` : "-")}</div>
                    </div>
                    <div className="col-md-6">
                      <div className="text-body-secondary">Referencia</div>
                      <div className="fw-semibold text-break">{reference}</div>
                    </div>
                    <div className="col-md-6">
                      <div className="text-body-secondary">Pagado en</div>
                      <div className="fw-semibold">{formatDateTime(statusData?.paidAt)}</div>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={() => void fetchStatus(true)}
                  disabled={polling}
                >
                  {polling ? "Consultando..." : "Volver a consultar"}
                </button>
                {isRejected ? (
                  <button type="button" className="btn btn-sports-primary" onClick={() => navigate("/ticket-purchase")}>
                    Intentar de nuevo
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
