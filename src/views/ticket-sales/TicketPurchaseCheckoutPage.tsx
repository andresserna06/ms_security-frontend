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
import { EpaycoCheckoutConfig, PaymentStatusResponse } from "../../models/Ticket";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";
import { EpaycoOpenError, isEpaycoGateway, openEpaycoCheckout } from "./epaycoCheckout";

const POLL_INTERVAL_MS = 4000;
const MAX_ATTEMPTS = 20;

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

function readStoredCheckout(): EpaycoCheckoutConfig | null {
  const raw = sessionStorage.getItem("pendingPaymentCheckout");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as EpaycoCheckoutConfig) : null;
  } catch {
    return null;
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
  const [openingCheckout, setOpeningCheckout] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [fan, setFan] = useState<Fan | null>(null);
  const [fanResolved, setFanResolved] = useState<boolean>(false);
  const [match, setMatch] = useState<Match | null>(null);
  const [teamsById, setTeamsById] = useState<Record<number, Team>>({});
  const [venue, setVenue] = useState<Venue | null>(null);
  const [zones, setZones] = useState<SeatingZone[]>([]);
  const [fanMethods, setFanMethods] = useState<FanPaymentMethod[]>([]);
  const [catalog, setCatalog] = useState<PaymentMethod[]>([]);

  const [selectedZoneId, setSelectedZoneId] = useState<string>("");
  const [selectedMethodId, setSelectedMethodId] = useState<string>("");

  const [paymentReference, setPaymentReference] = useState<string>(() => sessionStorage.getItem("pendingPaymentReference") || "");
  const [pendingGateway, setPendingGateway] = useState<string>(() => sessionStorage.getItem("pendingPaymentGateway") || "");
  const [pendingCheckout, setPendingCheckout] = useState<EpaycoCheckoutConfig | null>(() => readStoredCheckout());
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusResponse | null>(null);
  const [polling, setPolling] = useState<boolean>(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pollAttempts, setPollAttempts] = useState<number>(0);
  const [pollStopped, setPollStopped] = useState<boolean>(false);

  const attemptsRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);
  const purchaseInFlightRef = useRef(false);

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
    sessionStorage.removeItem("pendingPaymentCheckout");
    sessionStorage.removeItem("epaycoCheckoutError");
    purchaseInFlightRef.current = false;
    setPaymentReference("");
    setPendingGateway("");
    setPendingCheckout(null);
    setPaymentStatus(null);
    setPolling(false);
    setPollError(null);
    setPollAttempts(0);
    setPollStopped(false);
    attemptsRef.current = 0;
  };

  useEffect(() => {
    return () => {
      stoppedRef.current = true;
      clearTimer();
    };
  }, []);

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

      const [fanData, matchesData, catalogData] = await Promise.all([
        fanService.getByUserId(userId),
        matchService.getAll({ salesEnabled: true }),
        paymentMethodService.getAll(),
      ]);

      setFanResolved(true);
      setFan(fanData);
      setCatalog(Array.isArray(catalogData) ? catalogData : []);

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

      const teamIds = [found.homeTeamId, found.awayTeamId].filter(
        (id): id is number => typeof id === "number" && Number.isFinite(id),
      );
      if (teamIds.length > 0) {
        const teamResults = await Promise.allSettled(teamIds.map((id) => teamService.getById(id)));
        const map: Record<number, Team> = {};
        teamResults.forEach((r, i) => { if (r.status === "fulfilled" && r.value) map[teamIds[i]] = r.value; });
        setTeamsById(map);
      } else {
        setTeamsById({});
      }

      const promises: Promise<void>[] = [];
      if (found.venueId !== null && found.venueId !== undefined) {
        promises.push(
          venueService.getById(found.venueId).then((v) => { setVenue(v); }).catch(() => { setVenue(null); }),
        );
        promises.push(
          seatingZoneService.getByVenue(found.venueId, { active: true }).then((zonesData) => {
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
    return teamsById[id]?.name ?? "Equipo";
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
    !openingCheckout &&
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
      }
      setPolling(true);
      try {
        const data = await ticketService.getPaymentStatus(reference);
        setPaymentStatus(data);
        setPollError(null);
        const normalized = String(data.status ?? "").toUpperCase();

        const terminal = normalized === "PAID" || normalized === "REJECTED" || normalized === "FAILED";
        if (terminal) {
          clearTimer();
          setPollStopped(true);
          stoppedRef.current = true;
          return;
        }

        attemptsRef.current += 1;
        setPollAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setPollStopped(true);
          stoppedRef.current = true;
          return;
        }

        clearTimer();
        timerRef.current = window.setTimeout(() => {
          if (!stoppedRef.current) void fetchStatus(reference, false);
        }, POLL_INTERVAL_MS);
      } catch (err: any) {
        const message = err?.message || "No fue posible consultar el estado del pago.";
        setPollError(message);
        attemptsRef.current += 1;
        setPollAttempts(attemptsRef.current);
        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearTimer();
          setPollStopped(true);
          stoppedRef.current = true;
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
    void fetchStatus(paymentReference, false);
    return () => {
      stoppedRef.current = true;
      clearTimer();
    };
  }, [paymentReference, fetchStatus]);

  const openPendingCheckout = useCallback(async (checkout: EpaycoCheckoutConfig, reference?: string) => {
    setSubmitError(null);
    setOpeningCheckout(true);
    try {
      await openEpaycoCheckout(checkout, reference);
    } catch (openErr: any) {
      if (openErr instanceof EpaycoOpenError && openErr.kind === "SCRIPT_NOT_LOADED") {
        setSubmitError(
          "No se pudo cargar el checkout de ePayco. Verifica tu conexión y que no haya un bloqueador de anuncios o una política CSP impidiendo https://checkout.epayco.co/checkout.js. Puedes reintentar abrir el pago sin crear una nueva compra.",
        );
      } else {
        setSubmitError(
          openErr?.message || "No se pudo abrir el checkout de ePayco. Puedes reintentar abrir el pago sin crear una nueva compra.",
        );
      }
    } finally {
      setOpeningCheckout(false);
    }
  }, []);

  const handleRetryOpenCheckout = async () => {
    const checkout = pendingCheckout ?? readStoredCheckout();
    const reference = paymentReference || sessionStorage.getItem("pendingPaymentReference") || undefined;
    if (!checkout) {
      setSubmitError("No hay un checkout pendiente para reabrir. Si ya iniciaste la compra, consulta el estado del pago.");
      return;
    }
    await openPendingCheckout(checkout, reference);
  };

  const handleSubmit = async () => {
    if (purchaseInFlightRef.current || submitting || hasStartedPayment) {
      return;
    }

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

    purchaseInFlightRef.current = true;
    setSubmitting(true);
    try {
      const result = await ticketService.create(payload);
      const gateway = result.payment?.gateway ?? "";
      const checkout = result.payment?.raw?.checkout;
      const reference = String(checkout?.invoice ?? result.payment?.reference ?? "");

      if (!reference) {
        setSubmitError("La compra fue creada pero no se recibió una referencia de pago.");
        return;
      }

      sessionStorage.setItem("pendingPaymentReference", reference);
      sessionStorage.setItem("pendingPaymentGateway", String(gateway));
      sessionStorage.setItem("pendingTicketId", String(result.ticket?.id ?? ""));
      if (checkout && typeof checkout === "object") {
        sessionStorage.setItem("pendingPaymentCheckout", JSON.stringify(checkout));
        setPendingCheckout(checkout as EpaycoCheckoutConfig);
      }
      setPendingGateway(String(gateway));
      setPaymentReference(reference);

      if (isEpaycoGateway(gateway)) {
        if (!checkout || typeof checkout !== "object" || !checkout.key) {
          setSubmitError("La respuesta no trae la configuración de ePayco (payment.raw.checkout). Puedes volver a consultar el estado cuando el pago esté disponible.");
        } else {
          console.info("[ticket-purchase] POST /tickets response (before open)", {
            reference,
            ticketId: result.ticket?.id ?? null,
            gateway,
            hasCheckout: Boolean(checkout),
            checkoutKeyPresent: String((checkout as EpaycoCheckoutConfig).key ?? "").trim().length > 0,
            checkoutAmount: (checkout as EpaycoCheckoutConfig).amount ?? null,
            checkoutAmountIsNumber:
              typeof (checkout as EpaycoCheckoutConfig).amount === "number" &&
              Number.isFinite((checkout as EpaycoCheckoutConfig).amount as number),
            checkoutInvoice: (checkout as EpaycoCheckoutConfig).invoice ?? null,
            invoiceMatchesReference: String((checkout as EpaycoCheckoutConfig).invoice ?? "") === reference,
            checkoutResponse: (checkout as EpaycoCheckoutConfig).response ?? null,
            checkoutConfirmation: (checkout as EpaycoCheckoutConfig).confirmation ?? null,
          });
          await openPendingCheckout(checkout as EpaycoCheckoutConfig, reference);
        }
      }
    } catch (err: any) {
      setSubmitError(err?.message || "No fue posible iniciar la compra.");
    } finally {
      purchaseInFlightRef.current = false;
      setSubmitting(false);
    }
  };

  const paymentStatusValue = String(paymentStatus?.status ?? "PENDING").toUpperCase();
  const isPending = paymentStatusValue === "PENDING";
  const isPaid = paymentStatusValue === "PAID";
  const isRejected = paymentStatusValue === "REJECTED" || paymentStatusValue === "FAILED";
  const canRetryOpenCheckout = hasStartedPayment && isEpaycoGateway(pendingGateway) && !isPaid && Boolean(pendingCheckout ?? readStoredCheckout());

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
              {canRetryOpenCheckout ? (
                <button type="button" className="btn btn-sports-primary btn-sm" onClick={() => void handleRetryOpenCheckout()} disabled={openingCheckout || polling}>
                  {openingCheckout ? "Abriendo ePayco..." : "Reintentar abrir pago"}
                </button>
              ) : null}
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => void fetchStatus(paymentReference, true)} disabled={polling}>
                {polling ? "Consultando..." : "Volver a consultar"}
              </button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={resetPaymentState} disabled={polling || openingCheckout}>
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
                      <span>{venue?.name ?? (match.venueId ? "Escenario asignado" : "No asignado")}</span>
                    </div>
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
                        <input type="radio" name="seatingZone" className="form-check-input mt-1" checked={selectedZoneId === String(zone.id)} onChange={() => setSelectedZoneId(String(zone.id))} disabled={submitting || openingCheckout} />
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
                        <input type="radio" name="fanPaymentMethod" className="form-check-input mt-1" checked={selectedMethodId === String(method.id)} onChange={() => setSelectedMethodId(String(method.id))} disabled={submitting || openingCheckout} />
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
                  <div className="col-md-6"><div className="text-body-secondary">Aficionado</div><div className="fw-semibold">{fan ? (authService.getUserName()?.trim() || "Aficionado") : "No identificado"}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Partido</div><div className="fw-semibold">{teamName(match.homeTeamId)} vs {teamName(match.awayTeamId)}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Localidad</div><div className="fw-semibold">{selectedZone ? selectedZone.name : "Sin seleccionar"}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Método de pago</div><div className="fw-semibold">{selectedMethod ? `${selectedMethod.alias} (CARD ${maskReference(selectedMethod.reference)})` : "Sin seleccionar"}</div></div>
                  <div className="col-md-6"><div className="text-body-secondary">Total (referencial)</div><div className="fw-bold fs-6">{selectedZone ? formatMoney(selectedZone.price) : "-"}</div></div>
                </div>
                <div className="mt-3">
                  <Alert type="info" message="El pago con tarjeta se realiza de forma segura en ePayco. No ingreses datos de tarjeta aquí." />
                </div>
                <div className="d-flex gap-2 justify-content-end flex-wrap">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/ticket-purchase")} disabled={submitting || openingCheckout}>
                    Cancelar/Volver
                  </button>
                  <button
                    type="button"
                    className="btn btn-sports-primary"
                    onClick={() => {
                      if (hasStartedPayment) {
                        void handleRetryOpenCheckout();
                        return;
                      }
                      void handleSubmit();
                    }}
                    disabled={hasStartedPayment ? !canRetryOpenCheckout || openingCheckout || polling : !canSubmit}
                  >
                    {submitting
                      ? "Procesando..."
                      : openingCheckout
                        ? "Abriendo ePayco..."
                        : hasStartedPayment
                          ? (canRetryOpenCheckout ? "Reintentar abrir pago" : "Compra iniciada")
                          : "Realizar compra"}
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
