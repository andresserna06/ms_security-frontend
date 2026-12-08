import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CBadge } from "@coreui/react";
import { Match, MATCH_STATUS_COLORS, MATCH_STATUS_LABELS } from "../../models/Match";
import { Team } from "../../models/Team";
import { Venue } from "../../models/Venue";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";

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

export default function TicketPurchasePage() {
  const navigate = useNavigate();
  const { matchService, teamService, venueService } = serviceContainer;

  const [matches, setMatches] = useState<Match[] | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const teamsById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const venuesById = useMemo(() => new Map(venues.map((v) => [v.id, v])), [venues]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [matchesData, teamsData, venuesData] = await Promise.all([
        matchService.getAll({ salesEnabled: true }),
        teamService.getAll(),
        venueService.getAll(),
      ]);
      setMatches(matchesData);
      setTeams(teamsData);
      setVenues(venuesData);
    } catch (err: any) {
      setMatches(null);
      setError(err?.message || "No fue posible cargar los partidos disponibles.");
    } finally {
      setLoading(false);
    }
  }, [matchService, teamService, venueService]);

  useEffect(() => {
    void load();
  }, [load]);

  const teamName = (id: number | null | undefined) => {
    if (id === null || id === undefined) return "Por definir";
    return teamsById.get(id)?.name ?? `Equipo #${id}`;
  };
  const venueName = (id: number | null | undefined) => {
    if (id === null || id === undefined) return "Escenario por definir";
    return venuesById.get(id)?.name ?? `Escenario #${id}`;
  };

  if (loading) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando partidos con venta habilitada..." />
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Comprar entrada</h2>
          <p className="text-body-secondary mb-0 small">Selecciona un partido con venta habilitada para continuar.</p>
        </div>
        <button type="button" className="btn btn-outline-secondary" onClick={() => void load()}>
          Actualizar
        </button>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}

      {!matches || matches.length === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body">
            <Alert type="info" message="No hay partidos con venta de entradas habilitada en este momento." />
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {matches.map((match) => {
            const canBuy =
              match.status === "SCHEDULED" &&
              Boolean(match.ticketSalesEnabled) &&
              match.venueId !== null &&
              match.venueId !== undefined;
            return (
              <div className="col-12 col-lg-6" key={match.id}>
                <div className="card shadow-sm h-100">
                  <div className="card-body d-flex flex-column gap-2">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div className="fw-bold fs-6">
                          {teamName(match.homeTeamId)} <span className="text-body-secondary">vs</span>{" "}
                          {teamName(match.awayTeamId)}
                        </div>
                        <div className="text-body-secondary small">{formatDateTime(match.scheduledAt)}</div>
                      </div>
                      <div className="d-flex gap-2 flex-wrap justify-content-end">
                        <CBadge color={MATCH_STATUS_COLORS[match.status]} shape="rounded-pill">
                          {MATCH_STATUS_LABELS[match.status]}
                        </CBadge>
                        {match.ticketSalesEnabled ? (
                          <CBadge color="success" shape="rounded-pill">Venta habilitada</CBadge>
                        ) : null}
                      </div>
                    </div>

                    <div className="small">
                      <span className="text-body-secondary">Escenario: </span>
                      <span>{venueName(match.venueId)}</span>
                    </div>
                    <div className="small text-body-secondary">Partido #{match.id}</div>

                    <div className="mt-auto pt-2">
                      <button
                        type="button"
                        className="btn btn-sports-primary"
                        disabled={!canBuy}
                        onClick={() => navigate(`/ticket-purchase/${match.id}`)}
                      >
                        Comprar entrada
                      </button>
                      {!canBuy ? (
                        <div className="small text-body-secondary mt-2">
                          {!match.venueId
                            ? "Este partido no tiene escenario asignado."
                            : match.status !== "SCHEDULED"
                              ? "Solo se pueden comprar entradas para partidos programados."
                              : "La venta no está habilitada para este partido."}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
