import React, { useEffect, useMemo, useState } from "react";
import { Ball } from "../../models/Ball";
import { Match, MATCH_STATUS_LABELS } from "../../models/Match";
import { Team } from "../../models/Team";
import GenericModal from "../../components/common/GenericModal";
import GenericButton from "../../components/common/GenericButton";
import FormInput from "../../components/common/FormInput";
import Alert from "../../components/common/Alert";

export interface MatchBallModalProps {
  visible: boolean;
  matches: Match[];
  teamsById: Map<number, Team>;
  ballsByMatchId: Map<number, Ball>;
  defaultMatchId?: number | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (matchId: number, serialNumber: string) => Promise<void>;
}

export default function MatchBallModal({
  visible,
  matches,
  teamsById,
  ballsByMatchId,
  defaultMatchId = null,
  submitting,
  onClose,
  onSubmit,
}: MatchBallModalProps) {
  const assignableMatches = useMemo(
    () =>
      matches.filter(
        (m) => m.status === "SCHEDULED" || m.status === "IN_PROGRESS",
      ),
    [matches],
  );

  const [matchId, setMatchId] = useState<string>("");
  const [serialNumber, setSerialNumber] = useState<string>("");
  const [matchError, setMatchError] = useState<string | null>(null);
  const [serialError, setSerialError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const existingBall = useMemo(() => {
    const parsed = Number(matchId);
    return parsed > 0 ? ballsByMatchId.get(parsed) ?? null : null;
  }, [matchId, ballsByMatchId]);

  useEffect(() => {
    if (visible) {
      const initialId =
        defaultMatchId &&
        assignableMatches.some((m) => m.id === defaultMatchId)
          ? String(defaultMatchId)
          : assignableMatches[0]
          ? String(assignableMatches[0].id)
          : "";
      setMatchId(initialId);
      const initialBall = initialId
        ? ballsByMatchId.get(Number(initialId)) ?? null
        : null;
      setSerialNumber(initialBall?.serialNumber ?? "");
      setMatchError(null);
      setSerialError(null);
      setServerError(null);
    }
  }, [visible, defaultMatchId, assignableMatches, ballsByMatchId]);

  const handleMatchChange = (nextMatchId: string) => {
    setMatchId(nextMatchId);
    const existing = nextMatchId
      ? ballsByMatchId.get(Number(nextMatchId)) ?? null
      : null;
    setSerialNumber(existing?.serialNumber ?? "");
    setMatchError(null);
    setServerError(null);
  };

  const getMatchLabel = (match: Match): string => {
    const home =
      match.homeTeamId !== null && match.homeTeamId !== undefined
        ? teamsById.get(match.homeTeamId)?.name ?? `Equipo #${match.homeTeamId}`
        : "Por definir";
    const away =
      match.awayTeamId !== null && match.awayTeamId !== undefined
        ? teamsById.get(match.awayTeamId)?.name ?? `Equipo #${match.awayTeamId}`
        : "Por definir";
    const ball = ballsByMatchId.get(match.id);
    const statusLabel = MATCH_STATUS_LABELS[match.status] ?? match.status;
    return `#${match.id} — ${home} vs ${away} [${statusLabel}]${
      ball ? ` • Pelota: ${ball.serialNumber}` : ""
    }`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    let valid = true;

    const parsedMatchId = Number(matchId);
    if (!matchId || !Number.isInteger(parsedMatchId) || parsedMatchId < 1) {
      setMatchError("Debes seleccionar un partido.");
      valid = false;
    } else {
      setMatchError(null);
    }

    const trimmed = serialNumber.trim();
    if (!trimmed) {
      setSerialError("El número de serie de la pelota es obligatorio.");
      valid = false;
    } else if (trimmed.length > 60) {
      setSerialError("El número de serie no puede superar los 60 caracteres.");
      valid = false;
    } else {
      setSerialError(null);
    }

    if (!valid) return;

    setServerError(null);
    try {
      await onSubmit(parsedMatchId, trimmed);
    } catch (err: any) {
      setServerError(
        err?.message || "No fue posible asignar la pelota al partido.",
      );
    }
  };

  return (
    <GenericModal
      visible={visible}
      title={existingBall ? "Editar pelota del partido" : "Crear / asignar pelota"}
      onClose={submitting ? () => {} : onClose}
      backdrop="static"
    >
      <form onSubmit={handleSubmit} noValidate>
        {serverError ? (
          <Alert
            type="danger"
            message={serverError}
            onClose={() => setServerError(null)}
          />
        ) : null}

        {assignableMatches.length === 0 ? (
          <Alert
            type="warning"
            message="No hay partidos programados o en juego disponibles para asignar una pelota."
          />
        ) : null}

        <div className="mb-3">
          <label htmlFor="ball-match-select" className="form-label">
            Partido <span className="text-danger">*</span>
          </label>
          <select
            id="ball-match-select"
            className={`form-select ${matchError ? "is-invalid" : ""}`}
            value={matchId}
            onChange={(e) => handleMatchChange(e.target.value)}
            disabled={submitting || assignableMatches.length === 0}
            required
          >
            <option value="">Selecciona un partido...</option>
            {assignableMatches.map((m) => (
              <option key={m.id} value={m.id}>
                {getMatchLabel(m)}
              </option>
            ))}
          </select>
          {matchError ? <div className="invalid-feedback">{matchError}</div> : null}
        </div>

        <FormInput
          label="Número de serie"
          name="serialNumber"
          value={serialNumber}
          onChange={(e) => setSerialNumber(e.target.value)}
          placeholder="Ej. BALL-001"
          required
          error={serialError}
        />

        <div className="d-flex justify-content-end gap-2 mt-4">
          <GenericButton
            label="Cancelar"
            variant="secondary"
            onClick={onClose}
            disabled={submitting}
          />
          <button
            type="submit"
            className="btn btn-sports-primary"
            disabled={submitting || assignableMatches.length === 0}
          >
            {submitting
              ? "Guardando..."
              : existingBall
              ? "Actualizar pelota"
              : "Asignar pelota"}
          </button>
        </div>
      </form>
    </GenericModal>
  );
}
