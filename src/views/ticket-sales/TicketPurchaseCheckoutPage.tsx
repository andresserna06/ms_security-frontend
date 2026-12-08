import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CBadge } from "@coreui/react";
import { Match, MATCH_STATUS_COLORS, MATCH_STATUS_LABELS } from "../../models/Match";
import { Team } from "../../models/Team";
import { Venue } from "../../models/Venue";
import { SeatingZone } from "../../models/SeatingZone";
import { Fan } from "../../models/Fan";
import { FanPaymentMethod } from "../../models/FanPaymentMethod";
import { PaymentMethod, PaymentMethodType } from "../../models/PaymentMethod";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";
import { EpaycoOpenError, getEpaycoScriptStatus, isEpaycoGateway, openEpaycoCheckout } from "./epaycoCheckout";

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

  const teamsById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const catalogById = useMemo(() => new Map(catalog.map((m) => [m.id, m.type])), [catalog]);

  const numericMatchId = Number(matchId);
  const selectedZone = useMemo(
    () => zones.find((z) => String(z.id) === selectedZoneId) ?? null,
    [zones, selectedZoneId],
  );
  const cardMethods = useMemo(
    () =>
      fanMethods.filter((m) => {
        if (!m.active) return false;
        const type = m.paymentMethod?.type ?? catalogById.get(m.paymentMethodId);
        return type === PaymentMethodType.CARD;
      }),
    [fanMethods, catalogById],
  );
  const selectedMethod = useMemo(
    () => cardMethods.find((m) => String(m.id) === selectedMethodId) ?? null,
    [cardMethods, selectedMethodId],
  );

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
  }, [
    authService,
    fanService,
    matchService,
    teamService,
    venueService,
    seatingZoneService,
    fanPaymentMethodService,
    paymentMethodService,
    numericMatchId,
  ]);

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
  const canSubmit =
    !submitting &&
    !fanMissing &&
    Boolean(fan) &&
    matchValidForSale &&
    Boolean(selectedZone) &&
    Boolean(selectedMethod);

  const handleSubmit = async () => {
    setSubmitError(null);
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

      let openError: string | null = null;
      if (String(gateway ?? "").toUpperCase() === "EPAYCO") {
        if (!checkout || typeof checkout !== "object" || !checkout.key) {
          openError = `La respuesta no trae payment.raw.checkout (gateway=${gateway || "n/a"}, reference=${reference || "n/a"}).`;
          console.error("[ePayco checkout] checkout inválido en respuesta", {
            origin: window.location.origin,
            gateway,
            reference,
            hasCheckout: Boolean(checkout),
            hasKey: Boolean((checkout as any)?.key),
          });
        } else {
          const scriptStatus = getEpaycoScriptStatus();
          console.info("[ePayco checkout] intento de apertura", {
            origin: window.location.origin,
            reference,
            scriptStatus,
          });
          try {
            openEpaycoCheckout(checkout);
          } catch (openErr: any) {
            if (openErr instanceof EpaycoOpenError) {
              if (openErr.kind === "SCRIPT_NOT_LOADED") {
                openError = `(a) Script no cargado: ${openErr.message}`;
              } else if (openErr.kind === "CHECKOUT_REJECTED") {
                openError = `(b) ePayco rechazo create/transaction (403): ${openErr.message}`;
              } else {
                openError = `(c) Error al abrir checkout: ${openErr.message || "No se pudo abrir el checkout de ePayco."}`;
              }
            } else {
              openError = `(c) Error al abrir checkout: ${openErr?.message || "No se pudo abrir el checkout de ePayco."}`;
            }
            console.error("[ePayco checkout] apertura fallida", {
              origin: window.location.origin,
              kind: openErr?.kind ?? "UNKNOWN",
              reference,
              message: openErr?.message ?? String(openErr),
            });
          }
        }
      }

      navigate(`/ticket-purchase/result?reference=${encodeURIComponent(reference)}`, {
        state: {
          gateway,
          reference,
          ticketId: result.ticket?.id ?? null,
          openError,
        },
      });
    } catch (err: any) {
      setSubmitError(err?.message || "No fue posible iniciar la compra.");
    } finally {
      setSubmitting(false);
    }
  };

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
      {fanMissing ? (
        <Alert type="danger" message="No se pudo identificar el aficionado." />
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
                      {teamName(match.homeTeamId)} <span className="text-body-secondary">vs</span>{" "}
                      {teamName(match.awayTeamId)}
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
                    {match.ticketSalesEnabled ? (
                      <CBadge color="success" shape="rounded-pill">Venta habilitada</CBadge>
                    ) : (
                      <CBadge color="secondary" shape="rounded-pill">Venta no habilitada</CBadge>
                    )}
                  </div>
                </div>
                {!matchValidForSale ? (
                  <div className="mt-3">
                    <Alert
                      type="warning"
                      message="Este partido no está disponible para compra (debe estar programado, con venta habilitada y escenario asignado)."
                    />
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
                        <input
                          type="radio"
                          name="seatingZone"
                          className="form-check-input mt-1"
                          checked={selectedZoneId === String(zone.id)}
                          onChange={() => setSelectedZoneId(String(zone.id))}
                          disabled={submitting}
                        />
                        <div className="flex-grow-1">
                          <div className="d-flex justify-content-between gap-2 flex-wrap">
                            <span className="fw-semibold">{zone.name}</span>
                            <span className="fw-semibold">{formatMoney(zone.price)}</span>
                          </div>
                          <div className="small text-body-secondary">
                            Capacidad: {zone.capacity ?? "No definida"}
                          </div>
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
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => navigate("/fan-payment-methods")}
                      >
                        Registrar método de pago
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {cardMethods.map((method) => (
                      <label key={method.id} className="border rounded p-3 d-flex gap-3 align-items-start" style={{ cursor: "pointer" }}>
                        <input
                          type="radio"
                          name="fanPaymentMethod"
                          className="form-check-input mt-1"
                          checked={selectedMethodId === String(method.id)}
                          onChange={() => setSelectedMethodId(String(method.id))}
                          disabled={submitting}
                        />
                        <div>
                          <div className="fw-semibold">{method.alias}</div>
                          <div className="small text-body-secondary">
                            CARD · {maskReference(method.reference)}
                          </div>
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
                  <div className="col-md-6">
                    <div className="text-body-secondary">Aficionado</div>
                    <div className="fw-semibold">
                      {fan ? `#${fan.id} (usuario ${fan.userId})` : "No identificado"}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="text-body-secondary">Partido</div>
                    <div className="fw-semibold">{teamName(match.homeTeamId)} vs {teamName(match.awayTeamId)}</div>
                  </div>
                  <div className="col-md-6">
                    <div className="text-body-secondary">Localidad</div>
                    <div className="fw-semibold">{selectedZone ? selectedZone.name : "Sin seleccionar"}</div>
                  </div>
                  <div className="col-md-6">
                    <div className="text-body-secondary">Método de pago</div>
                    <div className="fw-semibold">
                      {selectedMethod ? `${selectedMethod.alias} (CARD ${maskReference(selectedMethod.reference)})` : "Sin seleccionar"}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="text-body-secondary">Total (referencial)</div>
                    <div className="fw-bold fs-6">{selectedZone ? formatMoney(selectedZone.price) : "-"}</div>
                  </div>
                </div>
                <div className="mt-3">
                  <Alert type="info" message="El pago con tarjeta se realiza de forma segura en ePayco. No ingreses datos de tarjeta aquí." />
                </div>
                <div className="d-flex gap-2 justify-content-end flex-wrap">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/ticket-purchase")} disabled={submitting}>
                    Cancelar/Volver
                  </button>
                  <button type="button" className="btn btn-sports-primary" onClick={() => void handleSubmit()} disabled={!canSubmit}>
                    {submitting ? "Procesando..." : "Realizar compra"}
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
