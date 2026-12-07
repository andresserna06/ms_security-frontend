import React from "react";
import { CBadge, CTooltip } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import { cilTrash } from "@coreui/icons";
import { TournamentVenue } from "../../models/TournamentVenue";
import { Tournament } from "../../models/Tournament";
import { Venue } from "../../models/Venue";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

export interface TournamentVenuesTableProps {
  mode: "BY_TOURNAMENT" | "BY_VENUE";
  items: TournamentVenue[] | null;
  tournamentsById: Map<number, Tournament>;
  venuesById: Map<number, Venue>;
  isLoading: boolean;
  errorMessage?: string;
  onRemove: (item: TournamentVenue) => void;
}

const TOURNAMENT_STATUS_LABELS: Record<
  string,
  { label: string; color: "info" | "primary" | "success" | "danger" | "secondary" }
> = {
  PLANNING: { label: "Planificación", color: "info" },
  IN_PROGRESS: { label: "En curso", color: "primary" },
  FINISHED: { label: "Finalizado", color: "success" },
  CANCELLED: { label: "Cancelado", color: "danger" },
};

export default function TournamentVenuesTable({
  mode,
  items,
  tournamentsById,
  venuesById,
  isLoading,
  errorMessage = "No fue posible obtener las asociaciones de escenarios y torneos.",
  onRemove,
}: TournamentVenuesTableProps) {
  const columnsByTournament: TableColumn<TournamentVenue>[] = [
    {
      header: "Escenario",
      render: (item) => {
        const venue = item.venue ?? venuesById.get(item.venueId);
        return (
          <div>
            <div className="fw-semibold">
              {venue?.name || `Escenario #${item.venueId}`}
            </div>
            {venue?.address ? (
              <div className="text-body-secondary small">{venue.address}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      header: "Ciudad",
      render: (item) => {
        const venue = item.venue ?? venuesById.get(item.venueId);
        return <span>{venue?.city || "—"}</span>;
      },
    },
    {
      header: "Capacidad",
      render: (item) => {
        const venue = item.venue ?? venuesById.get(item.venueId);
        return (
          <span>
            {venue?.capacity !== null && venue?.capacity !== undefined
              ? venue.capacity.toLocaleString("es-CO")
              : "—"}
          </span>
        );
      },
    },
    {
      header: "Estado",
      render: (item) => {
        const venue = item.venue ?? venuesById.get(item.venueId);
        const isActive = venue ? venue.active !== false : true;
        return (
          <CBadge
            color={isActive ? "success" : "secondary"}
            shape="rounded-pill"
          >
            {isActive ? "Activo" : "Inactivo"}
          </CBadge>
        );
      },
    },
    {
      header: "Acciones",
      render: (item) => (
        <CTooltip content="Retirar escenario del torneo">
          <button
            type="button"
            className="btn btn-sm btn-danger text-white btn-icon-action shadow-sm"
            aria-label="Retirar escenario del torneo"
            onClick={() => onRemove(item)}
          >
            <CIcon icon={cilTrash} size="sm" />
          </button>
        </CTooltip>
      ),
    },
  ];

  const columnsByVenue: TableColumn<TournamentVenue>[] = [
    {
      header: "Torneo",
      render: (item) => {
        const tournament =
          item.tournament ?? tournamentsById.get(item.tournamentId);
        return (
          <span className="fw-semibold">
            {tournament?.name || `Torneo #${item.tournamentId}`}
          </span>
        );
      },
    },
    {
      header: "Fecha de inicio",
      render: (item) => {
        const tournament =
          item.tournament ?? tournamentsById.get(item.tournamentId);
        return <span>{tournament?.startDate || "—"}</span>;
      },
    },
    {
      header: "Estado del torneo",
      render: (item) => {
        const tournament =
          item.tournament ?? tournamentsById.get(item.tournamentId);
        const statusKey = tournament?.status ?? "";
        const meta = TOURNAMENT_STATUS_LABELS[statusKey] ?? {
          label: statusKey || "—",
          color: "secondary" as const,
        };
        return (
          <CBadge color={meta.color} shape="rounded-pill">
            {meta.label}
          </CBadge>
        );
      },
    },
    {
      header: "Vigencia",
      render: (item) => {
        const tournament =
          item.tournament ?? tournamentsById.get(item.tournamentId);
        const isActive = tournament ? tournament.active !== false : true;
        return (
          <CBadge
            color={isActive ? "success" : "secondary"}
            shape="rounded-pill"
          >
            {isActive ? "Activo" : "Inactivo"}
          </CBadge>
        );
      },
    },
    {
      header: "Acciones",
      render: (item) => (
        <CTooltip content="Retirar asociación con este torneo">
          <button
            type="button"
            className="btn btn-sm btn-danger text-white btn-icon-action shadow-sm"
            aria-label="Retirar asociación"
            onClick={() => onRemove(item)}
          >
            <CIcon icon={cilTrash} size="sm" />
          </button>
        </CTooltip>
      ),
    },
  ];

  return (
    <GenericTable<TournamentVenue>
      data={items}
      columns={mode === "BY_TOURNAMENT" ? columnsByTournament : columnsByVenue}
      getKey={(item) => item.id}
      isLoading={isLoading}
      emptyMessage={
        mode === "BY_TOURNAMENT"
          ? "Este torneo aún no tiene escenarios deportivos asignados."
          : "Este escenario deportivo aún no está asociado a ningún torneo."
      }
      errorMessage={errorMessage}
    />
  );
}
