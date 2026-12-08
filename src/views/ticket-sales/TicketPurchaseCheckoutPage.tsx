import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CBadge } from "@coreui/react";
import { Match, MATCH_STATUS_COLORS, MATCH_STATUS_LABELS } from "../../models/Match";
import { Team } from "../../models/Team";
import { Venue } from "../../models/Venue";
import { SeatingZone } from "../../models/SeatingZone";
import { Fan } from "../../models/Fan";
import { FanPaymentMethod } from "../../models/FanPaymentMethod";
import { PaymentMethod, PaymentMethodType } from "../../models/PaymentMethod";
import { PaymentStatusResponse } from "../../models/Ticket";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";
import { EpaycoOpenError, isEpaycoGateway, openEpaycoCheckout } from "./epaycoCheckout";

const POLL_INTERVAL_MS = 4000;
const MAX_ATTEMPTS = 20;

function dbg(event: string, data?: Record<string, unknown>) {
  console.info("[EPAYCO-DBG]", { ts: new Date().toISOString(), event, ...(data ?? {}) });
}

function formatDateTime(value: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("es-CO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `$${Number(value).toLocaleString("es-CO")}`;
}

function maskReference(reference: string): string {
  if (!reference) return "-";
  return `**** ${reference.slice(-4)}`;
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

export default function TicketPurchaseCheckoutPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const {
    authService,
    matchService,
    teamService,
    venueService,
    seatingZoneService,
    fanService,
    fanPaymentMethodService,
    paymentMethodService,
    ticketService,
  } = serviceContainer;

  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [fan, setFan] = useState<Fan | null>(null);
  const [fanResolved, setFanResolved] = useState<boolean>(false);
  const [match, setMatch] = useState<Match | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [zones, setZones] = useState<SeatingZone[]>([]);
  const [fanMethods, setFanMethods] = useState<FanPaymentMethod[]>([]);
  const [catalog, setCatalog] = useState<PaymentMethod[]>([]);

  const [selectedZoneId, setSelectedZoneId] = useState<string>("");
  const [selectedMethodId, setSelectedMethodId] = useState<string>("");

  const [paymentReference, setPaymentReference] = useState<string>("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusResponse | null>(null);
  const [polling, setPolling] = useState<boolean>(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pollAttempts, setPollAttempts] = useState<number>(0);
  const [pollStopped, setPollStopped] = useState<boolean>(false);

  const attemptsRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);

  const teamsById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const catalogById = useMemo(() => new Map(catalog.map((m) => [m.id, m.type])), [catalog]);

  const numericMatchId = Number(matchId);
  const selectedZone = useMemo(() => zones.find((z) => String(z.id) === selectedZoneId) ?? null, [zones, selectedZoneId]);
  const cardMethods = useMemo(
    () =>
      fanMethods.filter((m) => {
        if (!m.active) return false;
        const type = m.paymentMethod?.type ?? catalogById.get(m.paymentMethodId);
        return type === PaymentMethodType.CARD;
      }),
    [fanMethods, catalogById],
  );
  const selectedMethod = useMemo(() => cardMethods.find((m) => String(m.id) === selectedMethodId) ?? null, [cardMethods, selectedMethodId]);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const resetPaymentState = () => {
    stoppedRef.current = true;
    clearTimer();
    sessionStorage.removeItem("pendingPaymentReference");
    sessionStorage.removeItem("pendingPaymentGateway");
    sessionStorage.removeItem("pendingTicketId");
    sessionStorage.removeItem("epaycoCheckoutError");
    setPaymentReference("");
    setPaymentStatus(null);
    setPolling(false);
    setPollError(null);
    setPollAttempts(0);
    setPollStopped(false);
    attemptsRef.current = 0;
    dbg("purchase:reset", { matchId: numericMatchId });
  };

  useEffect(() => {
    dbg("purchase:mount", { matchId: numericMatchId, origin: window.location.origin, href: window.location.href });
    const onHashChange = () => {
      dbg("route:hashchange", { hash: window.location.hash, href: window.location.href });
    };
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      const dataType = data && typeof data === "object" ? (data.type ?? data.event ?? data.action ?? "object") : typeof data;
      dbg("window:message", { origin: event.origin, dataType, sameOrigin: event.origin === window.location.origin });
    };
    const onError = (event: ErrorEvent) => {
      dbg("window:error", {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error?.message ?? null,
      });
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason: any = event.reason;
      dbg("window:unhandledrejection", { message: reason?.message ?? String(reason) });
    };

    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("message", onMessage);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      dbg("purchase:unmount", { matchId: numericMatchId, hash: window.location.hash });
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
      stoppedRef.current = true;
      clearTimer();
    };
  }, [numericMatchId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSubmitError(null);
    try {
      const userId = authService.getUserId();
      if (!userId) {
        setFan(null);
        setFanResolved(true);
        setError("No se pudo identificar el aficionado.");
        setLoading(false);
        return;
      }

      const [fanData, matchesData, teamsData, catalogData] = await Promise.all([
        fanService.getByUserId(userId),
        matchService.getAll({ salesEnabled: true }),
        teamService.getAll(),
        paymentMethodService.getAll(),
      ]);

      setFanResolved(true);
      setFan(fanData);
      setTeams(teamsData);
      setCatalog(catalogData);

      let found = matchesData.find((m) => m.id === numericMatchId) ?? null;
      if (!found) {
        const all = await matchService.getAll();
        found = all.find((m) => m.id === numericMatchId) ?? null;
      }
      setMatch(found);

      if (!found) {
        setError("No se encontró el partido seleccionado.");
        setLoading(false);
        return;
      }

      const promises: Promise<void>[] = [];
      if (found.venueId !== null && found.venueId !== undefined) {
        promises.push(
          Promise.all([
            venueService.getById(found.venueId),
            seatingZoneService.getByVenue(found.venueId, { active: true }),
          ]).then(([venueData, zonesData]) => {
            setVenue(venueData);
            setZones(zonesData);
          }),
        );
      } else {
        setVenue(null);
        setZones([]);
      }

      if (fanData) {
        promises.push(
          fanPaymentMethodService.getByFan(fanData.id).then((methods) => {
            setFanMethods(methods);
          }),
        );
      } else {
        setFanMethods([]);
      }

      await Promise.all(promises);
    } catch (err: any) {
      setError(err?.message || "No fue posible cargar la información de compra.");
    } finally {
      setLoading(false);
    }
  }, [authService, fanService, matchService, teamService, venueService, seatingZoneService, fanPaymentMethodService, paymentMethodService, numericMatchId]);

  useEffect(() => {
    void load();
  }, [load]);

  const teamName = (id: number | null | undefined) => {
    if (id === null || id === undefined) return "Por definir";
    return teamsById.get(id)?.name ?? `Equipo #${id}`;
  };

  const matchValidForSale =
    Boolean(match) &&
    match?.status === "SCHEDULED" &&
    match?.ticketSalesEnabled === true &&
    match?.venueId !== null &&
    match?.venueId !== undefined;

  const fanMissing = fanResolved && !fan;
  const hasStartedPayment = Boolean(paymentReference);
  const canSubmit =
    !submitting &&
    !hasStartedPayment &&
    !fanMissing &&
    Boolean(fan) &&
    matchValidForSale &&
    Boolean(selectedZone) &&
    Boolean(selectedMethod);

  const fetchStatus = useCallback(
    async (reference: string, manual = false) => {
      if (!reference) return;
      if (manual) {
        setPollError(null);
        setPollStopped(false);
        stoppedRef.current = false;
        attemptsRef.current = 0;
        setPollAttempts(0);
        dbg("poll:manual-restart", { reference });
      }
      setPolling(true);
      try {
        dbg("poll:request", { reference, attempt: attemptsRef.current + 1 });
        const data = await ticketService.getPaymentStatus(reference);
        setPaymentStatus(data);
        setPollError(null);
        const normalized = String(data.status ?? "").toUpperCase();
        dbg("poll:tick", { reference, attempt: attemptsRef.current + 1, status: normalized, ticketId: data.ticketId ?? null });

        const terminal = normalized === "PAID" || normalized === "REJECTED" || normalized === "FAILED";
        if (terminal) {
          clearTimer();
          setPollStopped(true);
          stoppedRef.current = true;
          dbg("poll:terminal", { reference, status: normalized });
          return;
        }

        attemptsRef.current += 1;
        setPollAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setPollStopped(true);
          stoppedRef.current = true;
          dbg("poll:max-attempts", { reference, attempts: attemptsRef.current, status: normalized });
          return;
        }

        clearTimer();
        timerRef.current = window.setTimeout(() => {
          if (!stoppedRef.current) void fetchStatus(reference, false);
        }, POLL_INTERVAL_MS);
      } catch (err: any) {
        const message = err?.message || "No fue posible consultar el estado del pago.";
        setPollError(message);
        dbg("poll:error", { reference, attempt: attemptsRef.current + 1, message });
        attemptsRef.current += 1;
        setPollAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setPollStopped(true);
          stoppedRef.current = true;
          dbg("poll:max-attempts-error", { reference, attempts: attemptsRef.current });
          return;
        }
        clearTimer();
        timerRef.current = window.setTimeout(() => {
          if (!stoppedRef.current) void fetchStatus(reference, false);
        }, POLL_INTERVAL_MS);
      } finally {
        setPolling(false);
      }
    },
    [ticketService],
  );

  useEffect(() => {
    if (!paymentReference) return;
    stoppedRef.current = false;
    attemptsRef.current = 0;
    setPollAttempts(0);
    setPollStopped(false);
    dbg("poll:start", { reference: paymentReference });
    void fetchStatus(paymentReference, false);
    return () => {
      stoppedRef.current = true;
      clearTimer();
    };
  }, [paymentReference, fetchStatus]);

  const handleSubmit = async () => {
    setSubmitError(null);
    setPollError(null);
    if (!fan) {
      setSubmitError("No se pudo identificar el aficionado.");
      return;
    }
    if (!match || !matchValidForSale) {
      setSubmitError("El partido no está disponible para venta.");
      return;
    }
    if (!selectedZone) {
      setSubmitError("Debes seleccionar una localidad.");
      return;
    }
    if (!selectedMethod) {
      setSubmitError("Debes seleccionar un método de pago CARD activo.");
      return;
    }

    const payload = {
      fanId: fan.id,
      matchId: match.id,
      seatingZoneId: selectedZone.id,
      fanPaymentMethodId: selectedMethod.id,
    };

    setSubmitting(true);
    dbg("purchase:before-post", { endpoint: "/tickets", payload });
    try {
      const result = await ticketService.create(payload);
      const gateway = result.payment?.gateway ?? "";
      const checkout = result.payment?.raw?.checkout;
      const reference = String(checkout?.invoice ?? result.payment?.reference ?? "");
      dbg("purchase:after-post", {
        reference,
        gateway,
        hasCheckout: Boolean(checkout),
        ticketId: result.ticket?.id ?? null,
        paymentStatus: result.payment?.status ?? null,
      });

      if (!reference) {
        setSubmitError("La compra fue creada pero no se recibió una referencia de pago.");
        return;
      }

      sessionStorage.setItem("pendingPaymentReference", reference);
      sessionStorage.setItem("pendingPaymentGateway", String(gateway));
      sessionStorage.setItem("pendingTicketId", String(result.ticket?.id ?? ""));
      setPaymentReference(reference);

      if (String(gateway ?? "").toUpperCase() === "EPAYCO") {
        if (!checkout || typeof checkout !== "object" || !checkout.key) {
          const msg = `La respuesta no trae payment.raw.checkout (gateway=${gateway || "n/a"}, reference=${reference || "n/a"}).`;
          setSubmitError(msg);
          dbg("checkout:invalid-response", { gateway, reference, hasCheckout: Boolean(checkout), hasKey: Boolean((checkout as any)?.key) });
        } else {
          try {
            openEpaycoCheckout(checkout);
          } catch (openErr: any) {
            if (openErr instanceof EpaycoOpenError) {
              if (openErr.kind === "SCRIPT_NOT_LOADED") {
                setSubmitError(`(a) Script no cargado: ${openErr.message}`);
              } else if (openErr.kind === "CHECKOUT_REJECTED") {
                setSubmitError(`(b) ePayco rechazo create/transaction (403): ${openErr.message}`);
              } else {
                setSubmitError(`(c) Error al abrir checkout: ${openErr.message || "No se pudo abrir el checkout de ePayco."}`);
              }
            } else {
              setSubmitError(`(c) Error al abrir checkout: ${openErr?.message || "No se pudo abrir el checkout de ePayco."}`);
            }
            dbg("checkout:open-error", {
              kind: openErr?.kind ?? "UNKNOWN",
              reference,
              message: openErr?.message ?? String(openErr),
            });
          }
        }
      } else {
        dbg("checkout:skipped-non-epayco", { gateway, reference });
      }
    } catch (err: any) {
      const message = err?.message || "No fue posible iniciar la compra.";
      setSubmitError(message);
      dbg("purchase:post-error", { message });
    } finally {
      setSubmitting(false);
      dbg("purchase:submit-finished", { reference: sessionStorage.getItem("pendingPaymentReference") || null });
    }
  };

  const paymentStatusValue = String(paymentStatus?.status ?? "PENDING").toUpperCase();
  const isPending = paymentStatusValue === "PENDING";
  const isPaid = paymentStatusValue === "PAID";
  const isRejected = paymentStatusValue === "REJECTED" || paymentStatusValue === "FAILED";

  if (loading) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando información de compra..." />
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Comprar entrada</h2>
          <p className="text-body-secondary mb-0 small">Confirma los datos antes de realizar el pago.</p>
        </div>
        <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/ticket-purchase")}>
          Volver
        </button>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {submitError ? <Alert type="danger" message={submitError} onClose={() => setSubmitError(null)} /> : null}
      {pollError ? <Alert type="danger" message={pollError} onClose={() => setPollError(null)} /> : null}
      {fanMissing ? <Alert type="danger" message="No se pudo identificar el aficionado." /> : null}

      {paymentReference ? (
        <div className="card shadow-sm mb-3">
          <div className="card-header fw-semibold">Estado del pago</div>
          <div className="card-body d-flex flex-column gap-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="text-body-secondary">Estado:</span>
              <CBadge color={statusColor(paymentStatusValue)} shape="rounded-pill">
                {statusLabel(paymentStatusValue)}
              </CBadge>
              {polling ? <span className="small text-body-secondary">Consultando...</span> : null}
            </div>
            <div className="small"><span className="text-body-secondary">Referencia: </span><span className="fw-semibold text-break">{paymentReference}</span></div>
            {isPending ? (
              <Alert
                type="info"
                message={
                  pollStopped && pollAttempts >= MAX_ATTEMPTS
                    ? "La confirmación está tardando más de lo esperado. El pago puede seguir en proceso. Puedes volver a consultar en unos momentos."
                    : "Compra creada (PENDING). Completa el pago en la ventana de ePayco. Esta pantalla consulta el estado automáticamente."
                }
              />
            ) : null}
            {isPaid ? <Alert type="success" message="Pago aprobado. Tu boleto fue confirmado." /> : null}
            {isRejected ? <Alert type="danger" message={paymentStatusValue === "REJECTED" ? "El pago fue rechazado. Puedes intentarlo de nuevo." : "El pago falló. Puedes intentarlo de nuevo."} /> : null}
            <div className="d-flex gap-2 flex-wrap">
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => void fetchStatus(paymentReference, true)} disabled={polling}>
                {polling ? "Consultando..." : "Volver a consultar"}
              </button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={resetPaymentState} disabled={polling}>
                Nueva compra
              </button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => navigate("/my-tickets")}>
                Ver mis boletos
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {match ? (
        <div className="row g-3">
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-header fw-semibold">Resumen del partido</div>
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                  <div>
                    <div className="fw-bold fs-5">
                      {teamName(match.homeTeamId)} <span className="text-body-secondary">vs</span> {teamName(match.awayTeamId)}
                    </div>
                    <div className="text-body-secondary">{formatDateTime(match.scheduledAt)}</div>
                    <div className="mt-1">
                      <span className="text-body-secondary">Escenario: </span>
                      <span>{venue?.name ?? (match.venueId ? `Escenario #${match.venueId}` : "No asignado")}</span>
                    </div>
                    <div className="small text-body-secondary mt-1">Partido #{match.id}</div>
                  </div>
                  <div className="d-flex gap-2 flex-wrap">
                    <CBadge color={MATCH_STATUS_COLORS[match.status]} shape="rounded-pill">
                      {MATCH_STATUS_LABELS[match.status]}
                    </CBadge>
                    {match.ticketSalesEnabled ? <CBadge color="success" shape="rounded-pill">Venta habilitada</CBadge> : <CBadge color="secondary" shape="rounded-pill">Venta no habilitada</CBadge>}
                  </div>
                </div>
                {!matchValidForSale ? (
                  <div className="mt-3">
                    <Alert type="warning" message="Este partido no está disponible para compra (debe estar programado, con venta habilitada y escenario asignado)." />
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-header fw-semibold">Localidad</div>
              <div className="card-body">
                {zones.length === 0 ? (
                  <Alert type="info" message="No hay localidades activas disponibles para este escenario." />
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {zones.map((zone) => (
                      <label key={zone.id} className="border rounded p-3 d-flex gap-3 align-items-start" style={{ cursor: "pointer" }}>
                        <input type="radio" name="seatingZone" className="form-check-input mt-1" checked={selectedZoneId === String(zone.id)} onChange={() => setSelectedZoneId(String(zone.id))} disabled={submitting || hasStartedPayment} />
                        <div className="flex-grow-1">
                          <div className="d-flex justify-content-between gap-2 flex-wrap">
                            <span className="fw-semibold">{zone.name}</span>
                            <span className="fw-semibold">{formatMoney(zone.price)}</span>
                          </div>
                          <div className="small text-body-secondary">Capacidad: {zone.capacity ?? "No definida"}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-header fw-semibold">Método de pago (tarjeta guardada)</div>
              <div className="card-body">
                {cardMethods.length === 0 ? (
                  <div className="d-flex flex-column gap-2">
                    <Alert type="warning" message="No tienes métodos de pago CARD activos. Registra uno para continuar." />
                    <div>
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => navigate("/fan-payment-methods")}>
                        Registrar método de pago
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {cardMethods.map((method) => (
                      <label key={method.id} className="border rounded p-3 d-flex gap-3 align-items-start" style={{ cursor: "pointer" }}>
                        <input type="radio" name="fanPaymentMethod" className="form-check-input mt-1" checked={selectedMethodId === String(method.id)} onChange={() => setSelectedMethodId(String(method.id))} disabled={submitting || hasStartedPayment} />
                        <div>
                          <div className="fw-semibold">{method.alias}</div>
                          <div className="small text-body-secondary">CARD · {maskReference(method.reference)}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-header fw-semibold">Resumen de compra</div>
              <div className="card-body">
                <div className="row g-2 small">
                  <div className="col-md-6"><div className="text-body-secondary">Aficionado</div><div className="fw-semibold">{fan ? `#${fan.id} (usuario ${fan.userId})` : "No identificado"}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Partido</div><div className="fw-semibold">{teamName(match.homeTeamId)} vs {teamName(match.awayTeamId)}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Localidad</div><div className="fw-semibold">{selectedZone ? selectedZone.name : "Sin seleccionar"}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Método de pago</div><div className="fw-semibold">{selectedMethod ? `${selectedMethod.alias} (CARD ${maskReference(selectedMethod.reference)})` : "Sin seleccionar"}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Total (referencial)</div><div className="fw-bold fs-6">{selectedZone ? formatMoney(selectedZone.price) : "-"}</div></div>
                </div>
                <div className="mt-3">
                  <Alert type="info" message="El pago con tarjeta se realiza de forma segura en ePayco. No ingreses datos de tarjeta aquí." />
                </div>
                <div className="d-flex gap-2 justify-content-end flex-wrap">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/ticket-purchase")} disabled={submitting}>
                    Cancelar/Volver
                  </button>
                  <button type="button" className="btn btn-sports-primary" onClick={() => void handleSubmit()} disabled={!canSubmit}>
                    {submitting ? "Procesando..." : hasStartedPayment ? "Compra iniciada" : "Realizar compra"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
