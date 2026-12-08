import React, { useCallback, useEffect, useState } from "react";
import { CBadge } from "@coreui/react";
import { serviceContainer } from "../../services/serviceContainer";
import { Ticket } from "../../models/Ticket";
import { Match } from "../../models/Match";
import { Team } from "../../models/Team";
import { SeatingZone } from "../../models/SeatingZone";
import { Fan } from "../../models/Fan";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";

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

function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `$${Number(value).toLocaleString("es-CO")}`;
}

function statusColor(status?: string): string {
  switch (String(status ?? "").toUpperCase()) {
    case "PAID":
      return "success";
    case "PENDING":
      return "warning";
    case "REJECTED":
    case "FAILED":
    case "CANCELLED":
      return "danger";
    default:
      return "secondary";
  }
}

function statusLabel(status?: string): string {
  switch (String(status ?? "").toUpperCase()) {
    case "PAID":
      return "Pagado";
    case "PENDING":
      return "Pendiente";
    case "REJECTED":
      return "Rechazado";
    case "FAILED":
      return "Fallido";
    case "CANCELLED":
      return "Cancelado";
    default:
      return status || "-";
  }
}

export default function MyTicketsPage() {
  const { authService, fanService, ticketService, matchService, teamService, seatingZoneService } = serviceContainer;

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [fan, setFan] = useState<Fan | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [matchesById, setMatchesById] = useState<Record<number, Match>>({});
  const [teamsById, setTeamsById] = useState<Record<number, Team>>({});
  const [zonesByVenue, setZonesByVenue] = useState<Record<number, SeatingZone[]>>({});
  const [zonesById, setZonesById] = useState<Record<number, SeatingZone>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const userId = authService.getUserId();
      if (!userId) {
        setFan(null);
        setTickets([]);
        setError("No se pudo identificar el aficionado.");
        return;
      }
      const fanData = await fanService.getByUserId(userId);
      setFan(fanData);
      if (!fanData) {
        setTickets([]);
        setError("No se pudo identificar el aficionado.");
        return;
      }

      const ticketsData = await ticketService.getByFan(fanData.id);
      setTickets(ticketsData);

      const matchIds = Array.from(
        new Set(
          ticketsData
            .map((t) => t.matchId)
            .filter((id): id is number => typeof id === "number" && Number.isFinite(id)),
        ),
      );

      const matchResults = await Promise.allSettled(matchIds.map((id) => matchService.getById(id)));
      const matchMap: Record<number, Match> = {};
      matchResults.forEach((result, idx) => {
        if (result.status === "fulfilled" && result.value) {
          matchMap[matchIds[idx]] = result.value;
        }
      });
      setMatchesById(matchMap);

      const teamIds = Array.from(
        new Set(
          Object.values(matchMap)
            .flatMap((m) => [m.homeTeamId, m.awayTeamId])
            .filter((id): id is number => typeof id === "number" && Number.isFinite(id)),
        ),
      );
      const teamResults = await Promise.allSettled(teamIds.map((id) => teamService.getById(id)));
      const teamMap: Record<number, Team> = {};
      teamResults.forEach((r, i) => { if (r.status === "fulfilled" && r.value) teamMap[teamIds[i]] = r.value; });
      setTeamsById(teamMap);

      const venueIds = Array.from(
        new Set(
          Object.values(matchMap)
            .map((m) => m.venueId)
            .filter((id): id is number => typeof id === "number" && Number.isFinite(id)),
        ),
      );
      const zoneEntries = await Promise.allSettled(
        venueIds.map(async (venueId) => {
          const zones = await seatingZoneService.getByVenue(venueId, { all: true });
          return [venueId, zones] as const;
        }),
      );
      const map: Record<number, SeatingZone[]> = {};
      const byId: Record<number, SeatingZone> = {};
      zoneEntries.forEach((result) => {
        if (result.status === "fulfilled") {
          const [venueId, zones] = result.value;
          map[venueId] = zones;
          zones.forEach((z) => { byId[z.id] = z; });
        }
      });

      const missingZoneIds = Array.from(
        new Set(
          ticketsData
            .map((t) => t.seatingZoneId)
            .filter((id): id is number => typeof id === "number" && Number.isFinite(id) && !byId[id]),
        ),
      );
      if (missingZoneIds.length > 0) {
        const resolved = await Promise.allSettled(missingZoneIds.map((id) => seatingZoneService.getById(id)));
        resolved.forEach((result, idx) => {
          if (result.status === "fulfilled" && result.value) {
            byId[missingZoneIds[idx]] = result.value;
          }
        });
      }

      setZonesByVenue(map);
      setZonesById(byId);
    } catch (err: any) {
      setError(err?.message || "No fue posible cargar los boletos.");
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [authService, fanService, ticketService, matchService, teamService, seatingZoneService]);

  useEffect(() => {
    void load();
  }, [load]);

  const teamName = (id: number | null | undefined) => {
    if (id === null || id === undefined) return "Por definir";
    return teamsById[id]?.name ?? "Equipo";
  };

  const zoneName = (ticket: Ticket): string => {
    const byId = zonesById[ticket.seatingZoneId];
    if (byId?.name) return byId.name;
    const match = matchesById[ticket.matchId];
    const venueId = match?.venueId;
    if (venueId) {
      const zones = zonesByVenue[venueId] ?? [];
      const found = zones.find((z) => z.id === ticket.seatingZoneId);
      if (found?.name) return found.name;
    }
    return "Localidad";
  };

  const fanDisplayName = authService.getUserName()?.trim() || "Aficionado";

  if (loading) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando boletos..." />
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Mis boletos</h2>
          <p className="text-body-secondary mb-0 small">
            {fan ? fanDisplayName : "Consulta tus boletos comprados."}
          </p>
        </div>
        <button type="button" className="btn btn-outline-secondary" onClick={() => void load()}>
          Actualizar
        </button>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}

      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Boletos</span>
          <span className="badge rounded-pill badge-sports">{tickets.length} resultado(s)</span>
        </div>
        <div className="card-body">
          {tickets.length === 0 ? (
            <Alert type="info" message="No tienes boletos registrados." />
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Partido</th>
                    <th>Localidad</th>
                    <th>Estado</th>
                    <th>Precio</th>
                    <th>Fecha compra</th>
                    <th>Referencia</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket) => {
                    const match = matchesById[ticket.matchId];
                    return (
                      <tr key={ticket.id}>
                        <td>{ticket.id}</td>
                        <td>
                          {match
                            ? `${teamName(match.homeTeamId)} vs ${teamName(match.awayTeamId)}`
                            : "Partido"}
                        </td>
                        <td>{zoneName(ticket)}</td>
                        <td>
                          <CBadge color={statusColor(ticket.status)} shape="rounded-pill">
                            {statusLabel(ticket.status)}
                          </CBadge>
                        </td>
                        <td>{formatMoney(ticket.price)}</td>
                        <td>{formatDateTime(ticket.purchasedAt)}</td>
                        <td className="small text-break">{ticket.paymentReference ?? "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
