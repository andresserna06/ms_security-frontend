import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CBadge } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import { cilReload } from "@coreui/icons";
import type { Socket } from "socket.io-client";
import { Match, MatchStatus } from "../../models/Match";
import {
  MatchBoard,
  PositionsBatchPayload,
  PositionUpdate,
} from "../../models/MatchBoard";
import { Team } from "../../models/Team";
import { User } from "../../models/User";
import { IMatchResultService } from "../../services/interfaces/IMatchResultService";
import { IMatchTrackingService } from "../../services/interfaces/IMatchTrackingService";
import { ITeamService } from "../../services/interfaces/ITeamService";
import { IUserService } from "../../services/interfaces/IUserService";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";
import MatchFieldBoard from "./MatchFieldBoard";
import MatchTrackingLegend from "./MatchTrackingLegend";

export interface MatchTrackingPageProps {
  matchTrackingService?: IMatchTrackingService;
  matchResultService?: IMatchResultService;
  teamService?: ITeamService;
  userService?: IUserService;
}

const STATUS_META: Record<
  MatchStatus,
  { label: string; color: "info" | "primary" | "success" | "danger" | "secondary" }
> = {
  SCHEDULED: { label: "Programado", color: "info" },
  IN_PROGRESS: { label: "En curso", color: "primary" },
  FINISHED: { label: "Finalizado", color: "success" },
  CANCELLED: { label: "Cancelado", color: "danger" },
};

function applyPositionUpdates(
  prev: MatchBoard | null,
  updates: PositionUpdate[],
): MatchBoard | null {
  if (!prev || updates.length === 0) return prev;

  let nextBall = prev.ball;
  let nextPlayers = prev.players;
  let playersCloned = false;

  for (const update of updates) {
    if (Number(update.matchId) !== Number(prev.match.id)) continue;

    if (update.targetType === "BALL") {
      nextBall = nextBall
        ? {
            ...nextBall,
            id: update.ballId ?? nextBall.id,
            x: Number(update.x),
            y: Number(update.y),
            recordedAt: update.recordedAt,
          }
        : {
            id: update.ballId ?? 0,
            serialNumber: update.ballId ? `BALL-${update.ballId}` : "BALL",
            matchId: prev.match.id,
            x: Number(update.x),
            y: Number(update.y),
            recordedAt: update.recordedAt,
          };
    } else if (update.targetType === "PLAYER" && update.playerId !== null) {
      const idx = nextPlayers.findIndex(
        (p) => Number(p.id) === Number(update.playerId),
      );
      if (idx !== -1) {
        if (!playersCloned) {
          nextPlayers = [...nextPlayers];
          playersCloned = true;
        }
        nextPlayers[idx] = {
          ...nextPlayers[idx],
          x: Number(update.x),
          y: Number(update.y),
          recordedAt: update.recordedAt,
        };
      }
    }
  }

  return {
    ...prev,
    ball: nextBall,
    players: nextPlayers,
  };
}

function formatTime(iso?: string | null): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function MatchTrackingPage({
  matchTrackingService = serviceContainer.matchTrackingService,
  matchResultService = serviceContainer.matchResultService,
  teamService = serviceContainer.teamService,
  userService = serviceContainer.userService,
}: MatchTrackingPageProps) {
  const { matchId: routeMatchId } = useParams<{ matchId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialUrlMatchId = useMemo(() => {
    const raw = routeMatchId ?? searchParams.get("matchId");
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }, [routeMatchId, searchParams]);

  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState<boolean>(true);

  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(
    initialUrlMatchId,
  );
  const [board, setBoard] = useState<MatchBoard | null>(null);
  const [loadingBoard, setLoadingBoard] = useState<boolean>(false);

  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [lastUpdateAt, setLastUpdateAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const joinedMatchIdRef = useRef<number | null>(null);
  const selectedMatchIdRef = useRef<number | null>(initialUrlMatchId);

  useEffect(() => {
    if (initialUrlMatchId && initialUrlMatchId !== selectedMatchIdRef.current) {
      setSelectedMatchId(initialUrlMatchId);
    }
  }, [initialUrlMatchId]);

  useEffect(() => {
    selectedMatchIdRef.current = selectedMatchId;
  }, [selectedMatchId]);

  const teamsById = useMemo(() => {
    const map = new Map<number, Team>();
    teams.forEach((t) => map.set(Number(t.id), t));
    return map;
  }, [teams]);

  const usersById = useMemo(() => {
    const map = new Map<number, User>();
    users.forEach((u) => map.set(Number(u.id), u));
    return map;
  }, [users]);

  const getTeamName = useCallback(
    (teamId?: number | null): string => {
      if (!teamId) return "Por definir";
      return teamsById.get(Number(teamId))?.name || `Equipo #${teamId}`;
    },
    [teamsById],
  );

  const loadCatalogs = useCallback(async () => {
    setLoadingCatalogs(true);
    setError(null);
    try {
      const [allMatches, allTeams, selectorUsers] = await Promise.all([
        matchResultService.getAllMatches(),
        teamService.getAll().catch(() => [] as Team[]),
        userService.getUsersForSelector().catch(() => null),
      ]);
      const inProgressMatches = allMatches.filter(
        (m) => m.status === "IN_PROGRESS",
      );
      setMatches(inProgressMatches);
      setTeams(allTeams);
      if (selectorUsers) {
        setUsers(selectorUsers);
      }

      if (inProgressMatches.length > 0) {
        setSelectedMatchId((prev) => {
          if (
            initialUrlMatchId &&
            inProgressMatches.some((m) => m.id === initialUrlMatchId)
          ) {
            return initialUrlMatchId;
          }
          if (prev && inProgressMatches.some((m) => m.id === prev)) return prev;
          return inProgressMatches[0].id;
        });
      } else if (!initialUrlMatchId) {
        setSelectedMatchId(null);
      }
    } catch (err: any) {
      setError(err?.message || "No fue posible cargar la lista de partidos.");
    } finally {
      setLoadingCatalogs(false);
    }
  }, [matchResultService, teamService, userService, initialUrlMatchId]);

  const loadBoard = useCallback(
    async (matchId: number | null) => {
      if (!matchId) {
        setBoard(null);
        return;
      }
      setLoadingBoard(true);
      setError(null);
      try {
        const data = await matchTrackingService.getBoard(matchId);
        setBoard(data);
        setLastUpdateAt(data.ball?.recordedAt ?? null);
      } catch (err: any) {
        setBoard(null);
        setError(
          err?.message || "No fue posible cargar la pizarra del partido.",
        );
      } finally {
        setLoadingBoard(false);
      }
    },
    [matchTrackingService],
  );

  useEffect(() => {
    loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    loadBoard(selectedMatchId);
  }, [selectedMatchId, loadBoard]);

  // Socket.IO connection lifecycle (/tracking)
  useEffect(() => {
    const socket = matchTrackingService.createTrackingSocket();
    socketRef.current = socket;

    const handleConnect = () => {
      setSocketConnected(true);
      const currentId = selectedMatchIdRef.current;
      if (currentId) {
        socket.emit("match:join", { matchId: currentId });
        joinedMatchIdRef.current = currentId;
      }
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    const handleMatchState = (state: MatchBoard) => {
      if (
        state?.match &&
        Number(state.match.id) === Number(selectedMatchIdRef.current)
      ) {
        setBoard({
          match: state.match,
          ball: state.ball ?? null,
          players: Array.isArray(state.players) ? state.players : [],
        });
        setLastUpdateAt(new Date().toISOString());
      }
    };

    const handlePositionUpdated = (update: PositionUpdate) => {
      if (!update) return;
      setBoard((prev) => applyPositionUpdates(prev, [update]));
      setLastUpdateAt(update.recordedAt || new Date().toISOString());
    };

    const handlePositionsBatch = (payload: PositionsBatchPayload) => {
      if (!payload || !Array.isArray(payload.positions)) return;
      if (Number(payload.matchId) !== Number(selectedMatchIdRef.current)) return;
      setBoard((prev) => applyPositionUpdates(prev, payload.positions));
      const latest = payload.positions[payload.positions.length - 1];
      setLastUpdateAt(latest?.recordedAt || new Date().toISOString());
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleDisconnect);
    socket.on("match:state", handleMatchState);
    socket.on("position:updated", handlePositionUpdated);
    socket.on("positions:updated", handlePositionsBatch);

    return () => {
      if (joinedMatchIdRef.current) {
        socket.emit("match:leave", { matchId: joinedMatchIdRef.current });
        joinedMatchIdRef.current = null;
      }
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleDisconnect);
      socket.off("match:state", handleMatchState);
      socket.off("position:updated", handlePositionUpdated);
      socket.off("positions:updated", handlePositionsBatch);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [matchTrackingService]);

  // Switch rooms when selectedMatchId changes
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    const prevId = joinedMatchIdRef.current;
    if (prevId && prevId !== selectedMatchId) {
      socket.emit("match:leave", { matchId: prevId });
      joinedMatchIdRef.current = null;
    }

    if (selectedMatchId && joinedMatchIdRef.current !== selectedMatchId) {
      socket.emit("match:join", { matchId: selectedMatchId });
      joinedMatchIdRef.current = selectedMatchId;
    }
  }, [selectedMatchId, socketConnected]);

  if (loadingCatalogs) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando partidos disponibles..." />
      </div>
    );
  }

  const matchStatusMeta = board
    ? STATUS_META[board.match.status] ?? {
        label: board.match.status,
        color: "secondary" as const,
      }
    : null;

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="mb-0 fw-bold">Seguimiento Deportivo en Vivo</h2>
        </div>
        <div className="d-flex align-items-center gap-2">
          <CBadge
            color={socketConnected ? "success" : "secondary"}
            shape="rounded-pill"
            className="px-3 py-2"
          >
            {socketConnected ? "● Conectado en vivo" : "○ Desconectado"}
          </CBadge>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
            onClick={() => loadBoard(selectedMatchId)}
            disabled={!selectedMatchId || loadingBoard}
          >
            <CIcon icon={cilReload} size="sm" />
            <span>Recargar pizarra</span>
          </button>
        </div>
      </div>

      {error ? (
        <Alert type="danger" message={error} onClose={() => setError(null)} />
      ) : null}

      <div className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-8">
              <label
                htmlFor="tracking-match-select"
                className="form-label fw-semibold"
              >
                Seleccionar partido
              </label>
              <select
                id="tracking-match-select"
                className="form-select"
                value={selectedMatchId ?? ""}
                onChange={(e) => {
                  const nextId = e.target.value ? Number(e.target.value) : null;
                  setSelectedMatchId(nextId);
                  if (nextId) {
                    navigate(`/match-tracking/${nextId}`, { replace: true });
                  }
                }}
                disabled={matches.length === 0}
              >
                {matches.length === 0 ? (
                  <option value="">No hay partidos en curso actualmente</option>
                ) : null}
                {matches.map((m) => (
                  <option key={m.id} value={m.id}>
                    #{m.id} — {getTeamName(m.homeTeamId)} vs{" "}
                    {getTeamName(m.awayTeamId)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4 text-md-end small text-body-secondary">
              Última señal:{" "}
              <strong className="font-monospace">
                {formatTime(lastUpdateAt)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {loadingBoard ? (
        <Loader text="Cargando pizarra del partido..." />
      ) : !board ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-5 text-body-secondary">
            Selecciona un partido para visualizar su pizarra de seguimiento en
            tiempo real.
          </div>
        </div>
      ) : (
        <>
          {/* Live scoreboard header */}
          <div className="card shadow-sm mb-3">
            <div className="card-body py-3">
              <div className="row align-items-center text-center g-2">
                <div className="col-4 d-flex align-items-center justify-content-end gap-2">
                  <span className="fw-bold fs-5">
                    {board.match.homeTeam?.name || "Local"}
                  </span>
                  {board.match.homeTeam?.logo ? (
                    <img
                      src={board.match.homeTeam.logo}
                      alt={board.match.homeTeam.name}
                      className="rounded-circle border"
                      style={{ width: "36px", height: "36px", objectFit: "cover" }}
                    />
                  ) : null}
                </div>

                <div className="col-4">
                  <div className="fs-3 fw-bold">
                    {board.match.homeScore ?? 0} - {board.match.awayScore ?? 0}
                  </div>
                  <div className="d-flex flex-wrap justify-content-center gap-1 mt-1">
                    {matchStatusMeta ? (
                      <CBadge color={matchStatusMeta.color} shape="rounded-pill">
                        {matchStatusMeta.label}
                      </CBadge>
                    ) : null}
                    {board.match.sport?.name ? (
                      <CBadge color="dark" shape="rounded-pill">
                        {board.match.sport.name}
                      </CBadge>
                    ) : null}
                    {board.match.venue?.name ? (
                      <CBadge color="light" textColor="dark" shape="rounded-pill">
                        {board.match.venue.name}
                      </CBadge>
                    ) : null}
                  </div>
                </div>

                <div className="col-4 d-flex align-items-center justify-content-start gap-2">
                  {board.match.awayTeam?.logo ? (
                    <img
                      src={board.match.awayTeam.logo}
                      alt={board.match.awayTeam.name}
                      className="rounded-circle border"
                      style={{ width: "36px", height: "36px", objectFit: "cover" }}
                    />
                  ) : null}
                  <span className="fw-bold fs-5">
                    {board.match.awayTeam?.name || "Visitante"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-lg-8">
              <MatchFieldBoard
                match={board.match}
                ball={board.ball}
                players={board.players}
                usersById={usersById}
              />
            </div>
            <div className="col-lg-4">
              <MatchTrackingLegend
                match={board.match}
                ball={board.ball}
                players={board.players}
                usersById={usersById}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
