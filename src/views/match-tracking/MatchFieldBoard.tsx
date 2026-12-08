import React from "react";
import { CTooltip } from "@coreui/react";
import { BoardBall, BoardMatch, BoardPlayer } from "../../models/MatchBoard";
import { User } from "../../models/User";

export interface MatchFieldBoardProps {
  match: BoardMatch;
  ball: BoardBall | null;
  players: BoardPlayer[];
  usersById: Map<number, User>;
}

type FieldTheme = "FOOTBALL" | "BASKETBALL" | "VOLLEYBALL" | "TENNIS" | "GENERIC";

function resolveFieldTheme(sportName?: string | null): FieldTheme {
  if (!sportName) return "GENERIC";
  const normalized = sportName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (
    normalized.includes("futbol") ||
    normalized.includes("soccer") ||
    normalized.includes("futsal") ||
    normalized.includes("football")
  ) {
    return "FOOTBALL";
  }
  if (normalized.includes("baloncesto") || normalized.includes("basket")) {
    return "BASKETBALL";
  }
  if (normalized.includes("volei") || normalized.includes("volley")) {
    return "VOLLEYBALL";
  }
  if (normalized.includes("tenis") || normalized.includes("tennis")) {
    return "TENNIS";
  }
  return "GENERIC";
}

function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 50;
  return Math.max(0, Math.min(100, value));
}

function hasValidCoords(
  x: number | null | undefined,
  y: number | null | undefined,
): boolean {
  return (
    x !== null &&
    x !== undefined &&
    y !== null &&
    y !== undefined &&
    !Number.isNaN(Number(x)) &&
    !Number.isNaN(Number(y))
  );
}

function FieldSvg({ theme }: { theme: FieldTheme }) {
  if (theme === "BASKETBALL") {
    return (
      <svg
        viewBox="0 0 100 60"
        preserveAspectRatio="none"
        className="w-100 h-100 d-block"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="100" height="60" fill="#d69c5b" />
        <rect x="2" y="2" width="96" height="56" fill="none" stroke="#ffffff" strokeWidth="0.6" />
        <line x1="50" y1="2" x2="50" y2="58" stroke="#ffffff" strokeWidth="0.6" />
        <circle cx="50" cy="30" r="8" fill="#c07d3e" fillOpacity="0.4" stroke="#ffffff" strokeWidth="0.6" />
        {/* Left key & 3-pt arc */}
        <rect x="2" y="19" width="18" height="22" fill="#b86d2c" fillOpacity="0.45" stroke="#ffffff" strokeWidth="0.6" />
        <circle cx="20" cy="30" r="6" fill="none" stroke="#ffffff" strokeWidth="0.5" />
        <path d="M 2 7 L 12 7 A 23 23 0 0 1 12 53 L 2 53" fill="none" stroke="#ffffff" strokeWidth="0.6" />
        <circle cx="6.5" cy="30" r="1.2" fill="none" stroke="#ffffff" strokeWidth="0.6" />
        {/* Right key & 3-pt arc */}
        <rect x="80" y="19" width="18" height="22" fill="#b86d2c" fillOpacity="0.45" stroke="#ffffff" strokeWidth="0.6" />
        <circle cx="80" cy="30" r="6" fill="none" stroke="#ffffff" strokeWidth="0.5" />
        <path d="M 98 7 L 88 7 A 23 23 0 0 0 88 53 L 98 53" fill="none" stroke="#ffffff" strokeWidth="0.6" />
        <circle cx="93.5" cy="30" r="1.2" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      </svg>
    );
  }

  if (theme === "VOLLEYBALL") {
    return (
      <svg
        viewBox="0 0 100 60"
        preserveAspectRatio="none"
        className="w-100 h-100 d-block"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="100" height="60" fill="#2c6e91" />
        <rect x="5" y="6" width="90" height="48" fill="#e09f5a" stroke="#ffffff" strokeWidth="0.7" />
        <line x1="50" y1="4" x2="50" y2="56" stroke="#ffffff" strokeWidth="1" strokeDasharray="1.5 1" />
        <line x1="35" y1="6" x2="35" y2="54" stroke="#ffffff" strokeWidth="0.5" />
        <line x1="65" y1="6" x2="65" y2="54" stroke="#ffffff" strokeWidth="0.5" />
      </svg>
    );
  }

  if (theme === "TENNIS") {
    return (
      <svg
        viewBox="0 0 100 60"
        preserveAspectRatio="none"
        className="w-100 h-100 d-block"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="100" height="60" fill="#2b5f8a" />
        <rect x="6" y="6" width="88" height="48" fill="#3a7ca5" stroke="#ffffff" strokeWidth="0.6" />
        <line x1="6" y1="12" x2="94" y2="12" stroke="#ffffff" strokeWidth="0.5" />
        <line x1="6" y1="48" x2="94" y2="48" stroke="#ffffff" strokeWidth="0.5" />
        <line x1="28" y1="12" x2="28" y2="48" stroke="#ffffff" strokeWidth="0.5" />
        <line x1="72" y1="12" x2="72" y2="48" stroke="#ffffff" strokeWidth="0.5" />
        <line x1="28" y1="30" x2="72" y2="30" stroke="#ffffff" strokeWidth="0.5" />
        <line x1="50" y1="4" x2="50" y2="56" stroke="#ffffff" strokeWidth="0.9" strokeDasharray="1.2 1" />
      </svg>
    );
  }

  // FOOTBALL & GENERIC adaptable green pitch
  return (
    <svg
      viewBox="0 0 100 60"
      preserveAspectRatio="none"
      className="w-100 h-100 d-block"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="100" height="60" fill="#2e7d32" />
      {[0, 20, 40, 60, 80].map((stripeX) => (
        <rect
          key={stripeX}
          x={stripeX}
          y="0"
          width="10"
          height="60"
          fill="#358a39"
        />
      ))}
      {/* Outer touchlines */}
      <rect x="2" y="2" width="96" height="56" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      {/* Halfway line & center circle */}
      <line x1="50" y1="2" x2="50" y2="58" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="50" cy="30" r="8.5" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="50" cy="30" r="0.8" fill="#ffffff" />
      {/* Left penalty & goal area */}
      <rect x="2" y="13" width="15" height="34" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      <rect x="2" y="21" width="5.5" height="18" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="12" cy="30" r="0.6" fill="#ffffff" />
      <path d="M 17 22 A 8.5 8.5 0 0 1 17 38" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      <rect x="0.4" y="24.5" width="1.6" height="11" fill="none" stroke="#ffffff" strokeWidth="0.5" />
      {/* Right penalty & goal area */}
      <rect x="83" y="13" width="15" height="34" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      <rect x="92.5" y="21" width="5.5" height="18" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="88" cy="30" r="0.6" fill="#ffffff" />
      <path d="M 83 22 A 8.5 8.5 0 0 0 83 38" fill="none" stroke="#ffffff" strokeWidth="0.6" />
      <rect x="98" y="24.5" width="1.6" height="11" fill="none" stroke="#ffffff" strokeWidth="0.5" />
    </svg>
  );
}

export default function MatchFieldBoard({
  match,
  ball,
  players,
  usersById,
}: MatchFieldBoardProps) {
  const theme = resolveFieldTheme(match.sport?.name);
  const positionedPlayers = players.filter((p) => hasValidCoords(p.x, p.y));
  const ballHasCoords = Boolean(ball && hasValidCoords(ball.x, ball.y));

  return (
    <div className="card shadow-sm">
      <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span className="fw-semibold">
          {match.sport?.name || "Campo de juego"}
        </span>
        <div className="d-flex flex-wrap align-items-center gap-3 small">
          <span className="d-inline-flex align-items-center gap-1">
            <span
              className="rounded-circle d-inline-block"
              style={{ width: "12px", height: "12px", backgroundColor: "#1d4ed8" }}
            />
            <span>{match.homeTeam?.name || "Local"}</span>
          </span>
          <span className="d-inline-flex align-items-center gap-1">
            <span
              className="rounded-circle d-inline-block"
              style={{ width: "12px", height: "12px", backgroundColor: "#dc2626" }}
            />
            <span>{match.awayTeam?.name || "Visitante"}</span>
          </span>
          <span className="d-inline-flex align-items-center gap-1">
            <span
              className="rounded-circle d-inline-block border border-dark"
              style={{ width: "12px", height: "12px", backgroundColor: "#facc15" }}
            />
            <span>Pelota</span>
          </span>
        </div>
      </div>

      <div className="card-body p-2 p-md-3">
        <div
          className="position-relative w-100 rounded overflow-hidden border shadow-sm"
          style={{ aspectRatio: "16 / 10", userSelect: "none" }}
        >
          <FieldSvg theme={theme} />

          {/* Players layer */}
          {positionedPlayers.map((player) => {
            const isHome = player.teamSide === "HOME";
            const user = usersById.get(Number(player.userId));
            const displayName = user?.name || `Jugador #${player.id}`;
            const label =
              player.jerseyNumber !== null && player.jerseyNumber !== undefined
                ? String(player.jerseyNumber)
                : String(player.id);
            const teamName = isHome
              ? match.homeTeam?.name || "Local"
              : match.awayTeam?.name || "Visitante";
            const x = clampPercent(Number(player.x));
            const y = clampPercent(Number(player.y));

            const tooltipText = `${displayName}${
              player.jerseyNumber !== null && player.jerseyNumber !== undefined
                ? ` (#${player.jerseyNumber})`
                : ""
            } • ${player.position || "Sin posición"} • ${teamName} (${x.toFixed(
              1,
            )}%, ${y.toFixed(1)}%)`;

            return (
              <CTooltip key={player.id} content={tooltipText}>
                <div
                  className="position-absolute d-flex align-items-center justify-content-center rounded-circle fw-bold text-white"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: "30px",
                    height: "30px",
                    fontSize: "0.75rem",
                    backgroundColor: isHome ? "#1d4ed8" : "#dc2626",
                    border: "2px solid #ffffff",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.45)",
                    transform: "translate(-50%, -50%)",
                    transition: "left 0.35s linear, top 0.35s linear",
                    zIndex: 10,
                    cursor: "pointer",
                  }}
                >
                  {label}
                </div>
              </CTooltip>
            );
          })}

          {/* Ball layer */}
          {ballHasCoords && ball ? (
            <CTooltip
              content={`Pelota ${ball.serialNumber} (${clampPercent(
                Number(ball.x),
              ).toFixed(1)}%, ${clampPercent(Number(ball.y)).toFixed(1)}%)`}
            >
              <div
                className="position-absolute d-flex align-items-center justify-content-center rounded-circle"
                style={{
                  left: `${clampPercent(Number(ball.x))}%`,
                  top: `${clampPercent(Number(ball.y))}%`,
                  width: "20px",
                  height: "20px",
                  background:
                    "radial-gradient(circle at 35% 35%, #ffffff 0%, #fde047 55%, #ca8a04 100%)",
                  border: "2px solid #111827",
                  boxShadow: "0 0 0 3px rgba(250, 204, 21, 0.45), 0 2px 6px rgba(0,0,0,0.6)",
                  transform: "translate(-50%, -50%)",
                  transition: "left 0.3s linear, top 0.3s linear",
                  zIndex: 20,
                  cursor: "pointer",
                }}
                aria-label={`Pelota ${ball.serialNumber}`}
              />
            </CTooltip>
          ) : null}

          {positionedPlayers.length === 0 && !ballHasCoords ? (
            <div
              className="position-absolute top-50 start-50 translate-middle px-3 py-2 rounded-pill text-white small fw-semibold text-center"
              style={{
                backgroundColor: "rgba(15, 23, 42, 0.72)",
                zIndex: 15,
              }}
            >
              Esperando coordenadas en tiempo real del partido...
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
