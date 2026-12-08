import React from "react";
import { CBadge, CTooltip } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import {
  cilBasketball,
  cilCart,
  cilCheckCircle,
  cilCompass,
  cilMediaPlay,
  cilPencil,
  cilTrash,
} from "@coreui/icons";
import { Ball } from "../../models/Ball";
import { Match, MATCH_STATUS_COLORS, MATCH_STATUS_LABELS } from "../../models/Match";
import { Phase } from "../../models/Phase";
import { Team } from "../../models/Team";
import { Venue } from "../../models/Venue";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

interface MatchesTableProps {
  matches: Match[] | null;
  phasesById: Map<number, Phase>;
  teamsById: Map<number, Team>;
  ballsByMatchId?: Map<number, Ball>;
  venuesById: Map<number, Venue>;
  isLoading: boolean;
  errorMessage?: string;
  onStart: (match: Match) => void;
  onEdit: (match: Match) => void;
  onDelete: (match: Match) => void;
  onFinish: (match: Match) => void;
  onOpenBall?: (match: Match) => void;
  onViewBoard?: (match: Match) => void;
  onToggleSales: (match: Match) => void;
}

function formatDateTime(value: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function teamLabel(teamsById: Map<number, Team>, teamId: number | null): string {
  if (teamId === null || teamId === undefined) return "Por definir";
  return teamsById.get(teamId)?.name ?? "Equipo";
}

export default function MatchesTable({
  matches,
  phasesById,
  teamsById,
  ballsByMatchId,
  venuesById,
  isLoading,
  errorMessage = "No fue posible obtener los partidos.",
  onStart,
  onEdit,
  onDelete,
  onFinish,
  onOpenBall,
  onViewBoard,
  onToggleSales,
}: MatchesTableProps) {
  const columns: TableColumn<Match>[] = [
    {
      header: "Fecha",
      render: (match) => formatDateTime(match.scheduledAt),
    },
    {
      header: "Local",
      render: (match) => teamLabel(teamsById, match.homeTeamId),
    },
    {
      header: "Visitante",
      render: (match) => teamLabel(teamsById, match.awayTeamId),
    },
    {
      header: "Marcador",
      render: (match) =>
        match.homeScore !== null && match.awayScore !== null
          ? `${match.homeScore} - ${match.awayScore}`
          : "- : -",
    },
    {
      header: "Estado",
      render: (match) => (
        <CBadge color={MATCH_STATUS_COLORS[match.status]} shape="rounded-pill">
          {MATCH_STATUS_LABELS[match.status]}
        </CBadge>
      ),
    },
    {
      header: "Escenario",
      render: (match) => {
        if (match.venueId === null || match.venueId === undefined) return "Sin escenario";
        return venuesById.get(match.venueId)?.name ?? "Escenario";
      },
    },
    {
      header: "Venta",
      render: (match) => (
        <CBadge color={match.ticketSalesEnabled ? "success" : "secondary"} shape="rounded-pill">
          {match.ticketSalesEnabled ? "Habilitada" : "Deshabilitada"}
        </CBadge>
      ),
    },
    {
      header: "Fase",
      render: (match) => phasesById.get(match.phaseId)?.name ?? "Fase",
    },
    {
      header: "Acciones",
      render: (match) => {
        const assignedBall = ballsByMatchId?.get(match.id);
        const isEditableStatus =
          match.status === "SCHEDULED" || match.status === "IN_PROGRESS";

        return (
          <div className="d-flex align-items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {match.status === "IN_PROGRESS" ? (
              <>
                {onViewBoard ? (
                  <CTooltip content="Ver pizarra en vivo">
                    <button
                      type="button"
                      className="btn btn-sm btn-sports-primary btn-icon-action shadow-sm"
                      aria-label="Ver pizarra en vivo"
                      onClick={() => onViewBoard(match)}
                    >
                      <CIcon icon={cilCompass} size="sm" />
                    </button>
                  </CTooltip>
                ) : null}
                <CTooltip content="Finalizar partido">
                  <button
                    type="button"
                    className="btn btn-sm btn-sports-finish btn-icon-action shadow-sm"
                    aria-label="Finalizar partido"
                    onClick={() => onFinish(match)}
                  >
                    <CIcon icon={cilCheckCircle} size="sm" />
                  </button>
                </CTooltip>
              </>
            ) : null}

            {match.status === "SCHEDULED" ? (
              <>
                <CTooltip content="Iniciar partido">
                  <button
                    type="button"
                    className="btn btn-sm btn-sports-primary btn-icon-action shadow-sm"
                    aria-label="Iniciar partido"
                    onClick={() => onStart(match)}
                  >
                    <CIcon icon={cilMediaPlay} size="sm" />
                  </button>
                </CTooltip>
                <CTooltip content="Editar partido">
                  <button
                    type="button"
                    className="btn btn-sm btn-sports-edit btn-icon-action shadow-sm"
                    aria-label="Editar partido"
                    onClick={() => onEdit(match)}
                  >
                    <CIcon icon={cilPencil} size="sm" />
                  </button>
                </CTooltip>
                <CTooltip content="Eliminar partido">
                  <button
                    type="button"
                    className="btn btn-sm btn-danger text-white btn-icon-action shadow-sm"
                    aria-label="Eliminar partido"
                    onClick={() => onDelete(match)}
                  >
                    <CIcon icon={cilTrash} size="sm" />
                  </button>
                </CTooltip>
              </>
            ) : null}

            <CTooltip
              content={
                assignedBall
                  ? `Pelota asociada: ${assignedBall.serialNumber}`
                  : "Sin pelota asociada"
              }
            >
              <button
                type="button"
                className={`btn btn-sm btn-icon-action shadow-sm ${
                  assignedBall ? "btn-sports-edit" : "btn-sports-deactivate"
                }`}
                aria-label={
                  assignedBall
                    ? `Pelota asociada: ${assignedBall.serialNumber}`
                    : "Sin pelota asociada"
                }
                onClick={() => {
                  if (onOpenBall && isEditableStatus) {
                    onOpenBall(match);
                  }
                }}
                style={{
                  cursor: onOpenBall && isEditableStatus ? "pointer" : "default",
                }}
              >
                <CIcon icon={cilBasketball} size="sm" />
              </button>
            </CTooltip>

            <CTooltip
              content={
                match.ticketSalesEnabled
                  ? "Deshabilitar venta de entradas"
                  : "Habilitar venta de entradas"
              }
            >
              <button
                type="button"
                className={`btn btn-sm btn-icon-action shadow-sm ${
                  match.ticketSalesEnabled
                    ? "btn-sports-finish"
                    : "btn-sports-edit"
                }`}
                aria-label={
                  match.ticketSalesEnabled
                    ? "Deshabilitar venta"
                    : "Habilitar venta"
                }
                onClick={() => onToggleSales(match)}
              >
                <CIcon icon={cilCart} size="sm" />
              </button>
            </CTooltip>
          </div>
        );
      },
    },
  ];

  return (
    <GenericTable<Match>
      data={matches}
      columns={columns}
      getKey={(match) => match.id}
      isLoading={isLoading}
      emptyMessage="No hay partidos para el filtro seleccionado."
      errorMessage={errorMessage}
    />
  );
}
