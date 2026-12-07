import React, { useEffect, useMemo, useState } from "react";
import { Team } from "../../models/Team";
import GenericModal from "../../components/common/GenericModal";
import GenericButton from "../../components/common/GenericButton";
import Alert from "../../components/common/Alert";

export interface FanTeamFormModalProps {
  visible: boolean;
  fanLabel: string;
  teams: Team[];
  followedTeamIds: Set<number>;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (teamId: number) => Promise<void>;
}

export default function FanTeamFormModal({
  visible,
  fanLabel,
  teams,
  followedTeamIds,
  submitting,
  onClose,
  onSubmit,
}: FanTeamFormModalProps) {
  const [teamId, setTeamId] = useState<string>("");
  const [teamError, setTeamError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const availableTeams = useMemo(
    () => teams.filter((t) => t.active !== false && !followedTeamIds.has(t.id)),
    [teams, followedTeamIds],
  );

  const selectedTeam = useMemo(
    () => availableTeams.find((t) => String(t.id) === teamId) ?? null,
    [availableTeams, teamId],
  );

  useEffect(() => {
    if (visible) {
      setTeamId("");
      setTeamError(null);
      setServerError(null);
    }
  }, [visible]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsedId = Number(teamId);
    if (!teamId || !Number.isInteger(parsedId) || parsedId < 1) {
      setTeamError("Debes seleccionar un equipo activo.");
      return;
    }

    setTeamError(null);
    setServerError(null);
    try {
      await onSubmit(parsedId);
    } catch (err: any) {
      setServerError(
        err?.message || "No fue posible seguir el equipo seleccionado.",
      );
    }
  };

  return (
    <GenericModal
      visible={visible}
      title="Seguir nuevo equipo"
      onClose={submitting ? () => {} : onClose}
      backdrop="static"
    >
      <form onSubmit={handleSubmit} noValidate>
        <p className="text-body-secondary small mb-3">
          Aficionado: <strong>{fanLabel}</strong>
        </p>

        {serverError ? (
          <Alert
            type="danger"
            message={serverError}
            onClose={() => setServerError(null)}
          />
        ) : null}

        {availableTeams.length === 0 ? (
          <Alert
            type="warning"
            message="No hay más equipos activos disponibles para seguir."
          />
        ) : null}

        <div className="mb-3">
          <label htmlFor="fan-team-select" className="form-label">
            Equipo activo <span className="text-danger">*</span>
          </label>
          <select
            id="fan-team-select"
            className={`form-select ${teamError ? "is-invalid" : ""}`}
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            disabled={submitting || availableTeams.length === 0}
            required
          >
            <option value="">Selecciona un equipo...</option>
            {availableTeams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>

          {teamError ? (
            <div className="invalid-feedback">{teamError}</div>
          ) : selectedTeam?.city ? (
            <div className="form-text">
              Ciudad: <strong>{selectedTeam.city}</strong>
            </div>
          ) : null}
        </div>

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
            disabled={submitting || availableTeams.length === 0}
          >
            {submitting ? "Guardando..." : "Seguir equipo"}
          </button>
        </div>
      </form>
    </GenericModal>
  );
}
