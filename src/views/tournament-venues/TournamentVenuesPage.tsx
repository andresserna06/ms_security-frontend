import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CBadge } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import { cilPlus, cilReload } from "@coreui/icons";
import { Tournament } from "../../models/Tournament";
import { Venue } from "../../models/Venue";
import { TournamentVenue } from "../../models/TournamentVenue";
import { ITournamentVenueService } from "../../services/interfaces/ITournamentVenueService";
import { ITournamentService } from "../../services/interfaces/ITournamentService";
import { IVenueService } from "../../services/interfaces/IVenueService";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";
import ConfirmModal from "../../components/common/ConfirmModal";
import TournamentVenuesTable from "./TournamentVenuesTable";
import TournamentVenueFormModal from "./TournamentVenueFormModal";

export interface TournamentVenuesPageProps {
  tournamentVenueService?: ITournamentVenueService;
  tournamentService?: ITournamentService;
  venueService?: IVenueService;
}

type ActiveTab = "BY_TOURNAMENT" | "BY_VENUE";

export default function TournamentVenuesPage({
  tournamentVenueService = serviceContainer.tournamentVenueService,
  tournamentService = serviceContainer.tournamentService,
  venueService = serviceContainer.venueService,
}: TournamentVenuesPageProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("BY_TOURNAMENT");

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState<boolean>(true);

  const [selectedTournamentId, setSelectedTournamentId] = useState<
    number | null
  >(null);
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);

  const [items, setItems] = useState<TournamentVenue[] | null>(null);
  const [loadingItems, setLoadingItems] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [itemToRemove, setItemToRemove] = useState<TournamentVenue | null>(
    null,
  );
  const [removing, setRemoving] = useState<boolean>(false);

  const tournamentsById = useMemo(() => {
    const map = new Map<number, Tournament>();
    tournaments.forEach((t) => map.set(t.id, t));
    return map;
  }, [tournaments]);

  const venuesById = useMemo(() => {
    const map = new Map<number, Venue>();
    venues.forEach((v) => map.set(v.id, v));
    return map;
  }, [venues]);

  const selectedTournament = useMemo(
    () =>
      selectedTournamentId
        ? tournamentsById.get(selectedTournamentId) ?? null
        : null,
    [selectedTournamentId, tournamentsById],
  );

  const selectedVenue = useMemo(
    () => (selectedVenueId ? venuesById.get(selectedVenueId) ?? null : null),
    [selectedVenueId, venuesById],
  );

  const assignedTargetIds = useMemo(() => {
    const set = new Set<number>();
    (items ?? []).forEach((item) => {
      set.add(activeTab === "BY_TOURNAMENT" ? item.venueId : item.tournamentId);
    });
    return set;
  }, [items, activeTab]);

  const loadCatalogs = useCallback(async () => {
    setLoadingCatalogs(true);
    setError(null);
    try {
      const [allTournaments, allVenues] = await Promise.all([
        tournamentService.getAll(),
        venueService.getAll({ all: true }),
      ]);
      setTournaments(allTournaments);
      setVenues(allVenues);
      if (allTournaments.length > 0) {
        setSelectedTournamentId((prev) =>
          prev && allTournaments.some((t) => t.id === prev)
            ? prev
            : allTournaments[0].id,
        );
      }
      if (allVenues.length > 0) {
        setSelectedVenueId((prev) =>
          prev && allVenues.some((v) => v.id === prev) ? prev : allVenues[0].id,
        );
      }
    } catch (err: any) {
      setError(
        err?.message ||
          "No fue posible cargar los torneos y escenarios deportivos.",
      );
    } finally {
      setLoadingCatalogs(false);
    }
  }, [tournamentService, venueService]);

  const loadAssociations = useCallback(async () => {
    const targetId =
      activeTab === "BY_TOURNAMENT" ? selectedTournamentId : selectedVenueId;
    if (!targetId) {
      setItems([]);
      return;
    }

    setLoadingItems(true);
    setError(null);
    try {
      const data =
        activeTab === "BY_TOURNAMENT"
          ? await tournamentVenueService.getByTournament(targetId)
          : await tournamentVenueService.getByVenue(targetId);
      setItems(data);
    } catch (err: any) {
      setItems(null);
      setError(
        err?.message ||
          "No fue posible consultar los escenarios asociados al torneo.",
      );
    } finally {
      setLoadingItems(false);
    }
  }, [activeTab, selectedTournamentId, selectedVenueId, tournamentVenueService]);

  useEffect(() => {
    loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    if (!loadingCatalogs) {
      loadAssociations();
    }
  }, [loadingCatalogs, loadAssociations]);

  const handleAssign = async (targetId: number) => {
    const tournamentId =
      activeTab === "BY_TOURNAMENT" ? selectedTournamentId : targetId;
    const venueId = activeTab === "BY_TOURNAMENT" ? targetId : selectedVenueId;
    if (!tournamentId || !venueId) return;

    setSubmitting(true);
    try {
      await tournamentVenueService.assign(tournamentId, venueId);
      const tName = tournamentsById.get(tournamentId)?.name || `Torneo #${tournamentId}`;
      const vName = venuesById.get(venueId)?.name || `Escenario #${venueId}`;
      setSuccess(
        `Escenario "${vName}" asignado correctamente al torneo "${tName}".`,
      );
      setModalVisible(false);
      await loadAssociations();
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!itemToRemove) return;
    setRemoving(true);
    setError(null);
    setSuccess(null);
    try {
      const tName =
        itemToRemove.tournament?.name ||
        tournamentsById.get(itemToRemove.tournamentId)?.name ||
        `Torneo #${itemToRemove.tournamentId}`;
      const vName =
        itemToRemove.venue?.name ||
        venuesById.get(itemToRemove.venueId)?.name ||
        `Escenario #${itemToRemove.venueId}`;

      await tournamentVenueService.remove(
        itemToRemove.tournamentId,
        itemToRemove.venueId,
      );
      setItemToRemove(null);
      setSuccess(
        `Se retiró el escenario "${vName}" del torneo "${tName}".`,
      );
      await loadAssociations();
    } catch (err: any) {
      setItemToRemove(null);
      setError(
        err?.message ||
          "No fue posible retirar la asociación entre el torneo y el escenario.",
      );
    } finally {
      setRemoving(false);
    }
  };

  if (loadingCatalogs) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando torneos y escenarios..." />
      </div>
    );
  }

  const isSelectionInactive =
    activeTab === "BY_TOURNAMENT"
      ? selectedTournament?.active === false
      : selectedVenue?.active === false;

  const canAssign =
    (activeTab === "BY_TOURNAMENT"
      ? Boolean(selectedTournamentId)
      : Boolean(selectedVenueId)) && !isSelectionInactive;

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="mb-0 fw-bold">Escenarios por Torneo</h2>
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
          onClick={loadAssociations}
        >
          <CIcon icon={cilReload} size="sm" />
          <span>Actualizar</span>
        </button>
      </div>

      {error ? (
        <Alert type="danger" message={error} onClose={() => setError(null)} />
      ) : null}
      {success ? (
        <Alert
          type="success"
          message={success}
          onClose={() => setSuccess(null)}
        />
      ) : null}

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${
              activeTab === "BY_TOURNAMENT" ? "active fw-semibold" : ""
            }`}
            onClick={() => {
              setActiveTab("BY_TOURNAMENT");
              setError(null);
              setSuccess(null);
            }}
          >
            Por Torneo
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${
              activeTab === "BY_VENUE" ? "active fw-semibold" : ""
            }`}
            onClick={() => {
              setActiveTab("BY_VENUE");
              setError(null);
              setSuccess(null);
            }}
          >
            Por Escenario
          </button>
        </li>
      </ul>

      <div className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            {activeTab === "BY_TOURNAMENT" ? (
              <div className="col-md-7">
                <label
                  htmlFor="tv-tournament-select"
                  className="form-label fw-semibold"
                >
                  Seleccionar torneo
                </label>
                <select
                  id="tv-tournament-select"
                  className="form-select"
                  value={selectedTournamentId ?? ""}
                  onChange={(e) => {
                    setSuccess(null);
                    setSelectedTournamentId(
                      e.target.value ? Number(e.target.value) : null,
                    );
                  }}
                  disabled={tournaments.length === 0}
                >
                  {tournaments.length === 0 ? (
                    <option value="">No hay torneos registrados</option>
                  ) : null}
                  {tournaments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="col-md-7">
                <label
                  htmlFor="tv-venue-select"
                  className="form-label fw-semibold"
                >
                  Seleccionar escenario deportivo
                </label>
                <select
                  id="tv-venue-select"
                  className="form-select"
                  value={selectedVenueId ?? ""}
                  onChange={(e) => {
                    setSuccess(null);
                    setSelectedVenueId(
                      e.target.value ? Number(e.target.value) : null,
                    );
                  }}
                  disabled={venues.length === 0}
                >
                  {venues.length === 0 ? (
                    <option value="">No hay escenarios registrados</option>
                  ) : null}
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.city})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="col-md-5 d-flex justify-content-md-end align-items-center gap-2">
              {isSelectionInactive ? (
                <CBadge color="secondary" shape="rounded-pill">
                  Inactivo
                </CBadge>
              ) : null}
              <button
                type="button"
                className="btn btn-sports-primary d-inline-flex align-items-center gap-1"
                disabled={!canAssign}
                onClick={() => {
                  setSuccess(null);
                  setModalVisible(true);
                }}
              >
                <CIcon icon={cilPlus} size="sm" />
                <span>
                  {activeTab === "BY_TOURNAMENT"
                    ? "Asignar escenario"
                    : "Asociar torneo"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {isSelectionInactive ? (
        <Alert
          type="warning"
          message={
            activeTab === "BY_TOURNAMENT"
              ? "Este torneo está inactivo. Solo puedes asignar escenarios a torneos activos."
              : "Este escenario está inactivo. Solo puedes asociar torneos a escenarios activos."
          }
        />
      ) : null}

      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">
            {activeTab === "BY_TOURNAMENT"
              ? "Escenarios asignados al torneo"
              : "Torneos asociados al escenario"}
          </span>
          <span className="badge rounded-pill badge-sports">
            {items ? items.length : 0}
          </span>
        </div>
        <div className="card-body">
          <TournamentVenuesTable
            mode={activeTab}
            items={items}
            tournamentsById={tournamentsById}
            venuesById={venuesById}
            isLoading={loadingItems}
            errorMessage={error || undefined}
            onRemove={(item) => setItemToRemove(item)}
          />
        </div>
      </div>

      <TournamentVenueFormModal
        visible={modalVisible}
        mode={activeTab}
        fixedLabel={
          activeTab === "BY_TOURNAMENT"
            ? selectedTournament?.name ?? ""
            : selectedVenue
            ? `${selectedVenue.name} (${selectedVenue.city})`
            : ""
        }
        tournaments={tournaments}
        venues={venues}
        assignedIds={assignedTargetIds}
        submitting={submitting}
        onClose={() => setModalVisible(false)}
        onSubmit={handleAssign}
      />

      <ConfirmModal
        visible={Boolean(itemToRemove)}
        title="Retirar escenario del torneo"
        message={
          itemToRemove ? (
            <p className="mb-0">
              ¿Deseas retirar el escenario{" "}
              <strong>
                {itemToRemove.venue?.name ||
                  venuesById.get(itemToRemove.venueId)?.name ||
                  `Escenario #${itemToRemove.venueId}`}
              </strong>{" "}
              del torneo{" "}
              <strong>
                {itemToRemove.tournament?.name ||
                  tournamentsById.get(itemToRemove.tournamentId)?.name ||
                  `Torneo #${itemToRemove.tournamentId}`}
              </strong>
              ? Si existen partidos programados en este escenario para el torneo,
              el sistema impedirá retirarlo.
            </p>
          ) : null
        }
        confirmLabel="Retirar"
        isLoading={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => {
          if (!removing) setItemToRemove(null);
        }}
      />
    </div>
  );
}
