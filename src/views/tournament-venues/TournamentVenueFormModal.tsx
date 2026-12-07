import React, { useEffect, useMemo, useState } from "react";
import { Tournament } from "../../models/Tournament";
import { Venue } from "../../models/Venue";
import GenericModal from "../../components/common/GenericModal";
import GenericButton from "../../components/common/GenericButton";
import Alert from "../../components/common/Alert";

export interface TournamentVenueFormModalProps {
  visible: boolean;
  mode: "BY_TOURNAMENT" | "BY_VENUE";
  fixedLabel: string;
  tournaments: Tournament[];
  venues: Venue[];
  assignedIds: Set<number>;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (targetId: number) => Promise<void>;
}

export default function TournamentVenueFormModal({
  visible,
  mode,
  fixedLabel,
  tournaments,
  venues,
  assignedIds,
  submitting,
  onClose,
  onSubmit,
}: TournamentVenueFormModalProps) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const availableVenues = useMemo(
    () => venues.filter((v) => v.active && !assignedIds.has(v.id)),
    [venues, assignedIds],
  );

  const availableTournaments = useMemo(
    () =>
      tournaments.filter(
        (t) => t.active !== false && !assignedIds.has(t.id),
      ),
    [tournaments, assignedIds],
  );

  const selectedVenue = useMemo(
    () => availableVenues.find((v) => String(v.id) === selectedId) ?? null,
    [availableVenues, selectedId],
  );

  const selectedTournament = useMemo(
    () =>
      availableTournaments.find((t) => String(t.id) === selectedId) ?? null,
    [availableTournaments, selectedId],
  );

  useEffect(() => {
    if (visible) {
      setSelectedId("");
      setFieldError(null);
      setServerError(null);
    }
  }, [visible]);

  const isByTournament = mode === "BY_TOURNAMENT";
  const hasOptions = isByTournament
    ? availableVenues.length > 0
    : availableTournaments.length > 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsedId = Number(selectedId);
    if (!selectedId || !Number.isInteger(parsedId) || parsedId < 1) {
      setFieldError(
        isByTournament
          ? "Debes seleccionar un escenario deportivo activo."
          : "Debes seleccionar un torneo activo.",
      );
      return;
    }

    setFieldError(null);
    setServerError(null);
    try {
      await onSubmit(parsedId);
    } catch (err: any) {
      setServerError(
        err?.message || "No fue posible registrar la asociación.",
      );
    }
  };

  return (
    <GenericModal
      visible={visible}
      title={
        isByTournament
          ? "Asignar escenario al torneo"
          : "Asociar torneo al escenario"
      }
      onClose={submitting ? () => {} : onClose}
      backdrop="static"
    >
      <form onSubmit={handleSubmit} noValidate>
        <p className="text-body-secondary small mb-3">
          {isByTournament ? "Torneo seleccionado: " : "Escenario seleccionado: "}
          <strong>{fixedLabel}</strong>
        </p>

        {serverError ? (
          <Alert
            type="danger"
            message={serverError}
            onClose={() => setServerError(null)}
          />
        ) : null}

        {!hasOptions ? (
          <Alert
            type="warning"
            message={
              isByTournament
                ? "No hay escenarios activos disponibles sin asignar para este torneo."
                : "No hay torneos activos disponibles sin asociar para este escenario."
            }
          />
        ) : null}

        <div className="mb-3">
          <label htmlFor="tv-target-select" className="form-label">
            {isByTournament ? "Escenario activo" : "Torneo activo"}{" "}
            <span className="text-danger">*</span>
          </label>
          <select
            id="tv-target-select"
            className={`form-select ${fieldError ? "is-invalid" : ""}`}
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={submitting || !hasOptions}
            required
          >
            <option value="">
              {isByTournament
                ? "Selecciona un escenario..."
                : "Selecciona un torneo..."}
            </option>
            {isByTournament
              ? availableVenues.map((venue) => (
                  <option key={venue.id} value={venue.id}>
                    {venue.name}
                  </option>
                ))
              : availableTournaments.map((tournament) => (
                  <option key={tournament.id} value={tournament.id}>
                    {tournament.name}
                  </option>
                ))}
          </select>

          {fieldError ? (
            <div className="invalid-feedback">{fieldError}</div>
          ) : isByTournament && selectedVenue ? (
            <div className="form-text">
              Ciudad: <strong>{selectedVenue.city}</strong>
              {selectedVenue.capacity !== null &&
              selectedVenue.capacity !== undefined ? (
                <>
                  {" "}
                  • Capacidad:{" "}
                  <strong>
                    {selectedVenue.capacity.toLocaleString("es-CO")}
                  </strong>
                </>
              ) : null}
            </div>
          ) : !isByTournament && selectedTournament ? (
            <div className="form-text">
              Inicio: <strong>{selectedTournament.startDate || "Sin definir"}</strong>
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
            disabled={submitting || !hasOptions}
          >
            {submitting
              ? "Asignando..."
              : isByTournament
              ? "Asignar escenario"
              : "Asociar torneo"}
          </button>
        </div>
      </form>
    </GenericModal>
  );
}
