import React from "react";
import { CBadge } from "@coreui/react";
import { BoardBall, BoardMatch, BoardPlayer } from "../../models/MatchBoard";
import { User } from "../../models/User";

export interface MatchTrackingLegendProps {
  match: BoardMatch;
  ball: BoardBall | null;
  players: BoardPlayer[];
  usersById: Map<number, User>;
}

function formatCoords(x: number | null, y: number | null): string {
  if (
    x === null ||
    x === undefined ||
    y === null ||
    y === undefined ||
    Number.isNaN(Number(x)) ||
    Number.isNaN(Number(y))
  ) {
    return "Sin señal";
  }
  return `(${Number(x).toFixed(1)}, ${Number(y).toFixed(1)})`;
}

export default function MatchTrackingLegend({
  match,
  ball,
  players,
  usersById,
}: MatchTrackingLegendProps) {
  const homePlayers = players.filter((p) => p.teamSide === "HOME");
  const awayPlayers = players.filter((p) => p.teamSide === "AWAY");

  const renderPlayerRow = (player: BoardPlayer, badgeColor: string) => {
    const user = usersById.get(Number(player.userId));
    const displayName = user?.name || `Jugador #${player.id}`;
    const dorsal =
      player.jerseyNumber !== null && player.jerseyNumber !== undefined
        ? `#${player.jerseyNumber}`
        : `ID ${player.id}`;

    return (
      <div
        key={player.id}
        className="d-flex justify-content-between align-items-center py-1 border-bottom small"
      >
        <div className="d-flex align-items-center gap-2 text-truncate me-2">
          <span
            className="badge rounded-pill text-white"
            style={{ backgroundColor: badgeColor, minWidth: "34px" }}
          >
            {dorsal}
          </span>
          <div className="text-truncate">
            <div className="fw-semibold text-truncate">{displayName}</div>
            {player.position ? (
              <div className="text-body-secondary" style={{ fontSize: "0.72rem" }}>
                {player.position}
              </div>
            ) : null}
          </div>
        </div>
        <span className="text-body-secondary font-monospace flex-shrink-0" style={{ fontSize: "0.75rem" }}>
          {formatCoords(player.x, player.y)}
        </span>
      </div>
    );
  };

  return (
    <div className="d-flex flex-column gap-3">
      {/* Ball card */}
      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold small">Balón / Pelota</span>
          {ball ? (
            <CBadge color="warning" textColor="dark" shape="rounded-pill">
              {ball.serialNumber}
            </CBadge>
          ) : (
            <CBadge color="secondary" shape="rounded-pill">
              Sin asignar
            </CBadge>
          )}
        </div>
        <div className="card-body py-2 small">
          {ball ? (
            <div className="d-flex justify-content-between align-items-center">
              <span className="text-body-secondary">Posición actual (x, y)</span>
              <span className="fw-semibold font-monospace">
                {formatCoords(ball.x, ball.y)}
              </span>
            </div>
          ) : (
            <div className="text-body-secondary fst-italic">
              Este partido aún no tiene pelota registrada.
            </div>
          )}
        </div>
      </div>

      {/* Players card */}
      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold small">Jugadores en cancha</span>
          <span className="badge rounded-pill badge-sports">
            {players.length}
          </span>
        </div>
        <div className="card-body py-2" style={{ maxHeight: "420px", overflowY: "auto" }}>
          <div className="mb-3">
            <div className="d-flex align-items-center gap-2 mb-1">
              <span
                className="rounded-circle d-inline-block"
                style={{ width: "10px", height: "10px", backgroundColor: "#1d4ed8" }}
              />
              <span className="fw-bold small">
                {match.homeTeam?.name || "Equipo Local"} ({homePlayers.length})
              </span>
            </div>
            {homePlayers.length === 0 ? (
              <div className="text-body-secondary small fst-italic py-1">
                Sin jugadores participantes cargados.
              </div>
            ) : (
              homePlayers.map((p) => renderPlayerRow(p, "#1d4ed8"))
            )}
          </div>

          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span
                className="rounded-circle d-inline-block"
                style={{ width: "10px", height: "10px", backgroundColor: "#dc2626" }}
              />
              <span className="fw-bold small">
                {match.awayTeam?.name || "Equipo Visitante"} ({awayPlayers.length})
              </span>
            </div>
            {awayPlayers.length === 0 ? (
              <div className="text-body-secondary small fst-italic py-1">
                Sin jugadores participantes cargados.
              </div>
            ) : (
              awayPlayers.map((p) => renderPlayerRow(p, "#dc2626"))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
