import React, { useCallback, useEffect, useMemo, useState } from "react";
import CIcon from "@coreui/icons-react";
import { cilPlus, cilReload } from "@coreui/icons";
import { ListVenuesFilters, Venue, VenuePayload } from "../../models/Venue";
import { IVenueService } from "../../services/interfaces/IVenueService";
import { serviceContainer } from "../../services/serviceContainer";
import { SportsApiError } from "../../services/sportsHttp";
import Alert from "../../components/common/Alert";
import ConfirmModal from "../../components/common/ConfirmModal";
import VenuesTable from "./VenuesTable";
import VenueDetailCard from "./VenueDetailCard";
import VenueFormModal from "./VenueFormModal";

export interface VenuesPageProps {
  venueService?: IVenueService;
}

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export default function VenuesPage({
  venueService = serviceContainer.venueService,
}: VenuesPageProps) {
  const [venues, setVenues] = useState<Venue[] | null>(null);
  const [allVenuesIndex, setAllVenuesIndex] = useState<Venue[]>([]);
  const [loadingList, setLoadingList] = useState<boolean>(true);

  const [nameFilter, setNameFilter] = useState<string>("");
  const [cityFilter, setCityFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);
  const [selectedVenueDetail, setSelectedVenueDetail] = useState<Venue | null>(
    null,
  );
  const [subVenues, setSubVenues] = useState<Venue[]>([]);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formModalVisible, setFormModalVisible] = useState<boolean>(false);
  const [venueToEdit, setVenueToEdit] = useState<Venue | null>(null);
  const [defaultParentVenueId, setDefaultParentVenueId] = useState<
    number | null
  >(null);
  const [submittingForm, setSubmittingForm] = useState<boolean>(false);

  const [venueToDelete, setVenueToDelete] = useState<Venue | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const venuesById = useMemo(() => {
    const map = new Map<number, Venue>();
    allVenuesIndex.forEach((v) => map.set(v.id, v));
    (venues ?? []).forEach((v) => map.set(v.id, v));
    return map;
  }, [allVenuesIndex, venues]);

  const fetchAllVenuesIndex = useCallback(async () => {
    try {
      const list = await venueService.getAll({ all: true });
      setAllVenuesIndex(list);
    } catch {
      // Mantiene índice previo si falla.
    }
  }, [venueService]);

  const fetchVenues = useCallback(
    async (showSpinner = true) => {
      if (showSpinner) setLoadingList(true);
      setError(null);
      try {
        const filters: ListVenuesFilters = {};
        if (statusFilter === "ALL") {
          filters.all = true;
        } else {
          filters.active = statusFilter === "ACTIVE";
        }
        if (nameFilter.trim()) filters.name = nameFilter.trim();
        if (cityFilter.trim()) filters.city = cityFilter.trim();

        const list = await venueService.getAll(filters);
        setVenues(list);
        setSelectedVenueId((prev) => {
          if (prev && list.some((v) => v.id === prev)) return prev;
          return list.length > 0 ? list[0].id : null;
        });
      } catch (err: any) {
        setVenues(null);
        setError(
          err?.message || "No fue posible obtener los escenarios deportivos.",
        );
      } finally {
        if (showSpinner) setLoadingList(false);
      }
    },
    [venueService, statusFilter, nameFilter, cityFilter],
  );

  const fetchVenueDetail = useCallback(
    async (venueId: number | null) => {
      if (!venueId) {
        setSelectedVenueDetail(null);
        setSubVenues([]);
        return;
      }
      setLoadingDetail(true);
      try {
        const [detail, subs] = await Promise.all([
          venueService.getById(venueId),
          venueService.getSubVenues(venueId, { all: true }),
        ]);
        setSelectedVenueDetail(detail);
        setSubVenues(subs);
      } catch (err: any) {
        setError(
          err?.message ||
            "No fue posible consultar el detalle del escenario deportivo.",
        );
      } finally {
        setLoadingDetail(false);
      }
    },
    [venueService],
  );

  useEffect(() => {
    fetchAllVenuesIndex();
  }, [fetchAllVenuesIndex]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVenues(true);
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchVenues]);

  useEffect(() => {
    fetchVenueDetail(selectedVenueId);
  }, [selectedVenueId, fetchVenueDetail]);

  const handleOpenCreate = (parentId: number | null = null) => {
    setVenueToEdit(null);
    setDefaultParentVenueId(parentId);
    setFormModalVisible(true);
    setSuccess(null);
  };

  const handleOpenEdit = (venue: Venue) => {
    setVenueToEdit(venue);
    setDefaultParentVenueId(null);
    setFormModalVisible(true);
    setSuccess(null);
  };

  const handleFormSubmit = async (payload: VenuePayload) => {
    setSubmittingForm(true);
    try {
      if (venueToEdit) {
        const updated = await venueService.update(venueToEdit.id, payload);
        setSuccess(`Escenario "${updated.name}" actualizado correctamente.`);
        setSelectedVenueId(updated.id);
      } else {
        const created = await venueService.create(payload);
        setSuccess(`Escenario "${created.name}" registrado correctamente.`);
        setSelectedVenueId(created.id);
      }
      setFormModalVisible(false);
      setVenueToEdit(null);
      setDefaultParentVenueId(null);
      await Promise.all([fetchVenues(false), fetchAllVenuesIndex()]);
      if (venueToEdit) {
        await fetchVenueDetail(venueToEdit.id);
      }
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleToggleStatus = async (venue: Venue) => {
    setError(null);
    setSuccess(null);
    try {
      if (venue.active) {
        await venueService.deactivate(venue.id);
        setSuccess(`Escenario "${venue.name}" desactivado correctamente.`);
      } else {
        await venueService.activate(venue.id);
        setSuccess(`Escenario "${venue.name}" activado correctamente.`);
      }
      await Promise.all([fetchVenues(false), fetchAllVenuesIndex()]);
      if (selectedVenueId === venue.id) {
        await fetchVenueDetail(venue.id);
      }
    } catch (err: any) {
      setError(
        err?.message || "No fue posible cambiar el estado del escenario.",
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!venueToDelete) return;
    setDeleting(true);
    setError(null);
    setSuccess(null);
    try {
      const deletedName = venueToDelete.name;
      const deletedId = venueToDelete.id;
      await venueService.remove(deletedId);
      setVenueToDelete(null);
      setSuccess(`Escenario "${deletedName}" eliminado correctamente.`);
      if (selectedVenueId === deletedId) {
        setSelectedVenueId(null);
      }
      await Promise.all([fetchVenues(false), fetchAllVenuesIndex()]);
    } catch (err: any) {
      setVenueToDelete(null);
      if (err instanceof SportsApiError && err.status === 409) {
        setError(
          `${err.message} Puedes desactivar el escenario para conservar su historial.`,
        );
      } else {
        setError(err?.message || "No fue posible eliminar el escenario.");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="mb-0 fw-bold">Escenarios Deportivos</h2>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
            onClick={() => {
              fetchVenues(true);
              fetchAllVenuesIndex();
            }}
          >
            <CIcon icon={cilReload} size="sm" />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn-sports-primary d-inline-flex align-items-center gap-1"
            onClick={() => handleOpenCreate(null)}
          >
            <CIcon icon={cilPlus} size="sm" />
            <span>Nuevo escenario</span>
          </button>
        </div>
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

      <div className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-4">
              <label htmlFor="venues-name-filter" className="form-label small fw-semibold">
                Buscar por nombre
              </label>
              <input
                id="venues-name-filter"
                type="text"
                className="form-control"
                placeholder="Ej. Estadio, Coliseo..."
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
              />
            </div>
            <div className="col-md-4">
              <label htmlFor="venues-city-filter" className="form-label small fw-semibold">
                Filtrar por ciudad
              </label>
              <input
                id="venues-city-filter"
                type="text"
                className="form-control"
                placeholder="Ej. Manizales, Medellín..."
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              />
            </div>
            <div className="col-md-4">
              <label htmlFor="venues-status-filter" className="form-label small fw-semibold">
                Estado
              </label>
              <select
                id="venues-status-filter"
                className="form-select"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
              >
                <option value="ALL">Todos</option>
                <option value="ACTIVE">Solo activos</option>
                <option value="INACTIVE">Solo inactivos</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span className="fw-semibold">Listado de escenarios</span>
              <span className="badge rounded-pill badge-sports">
                {venues ? venues.length : 0} escenario(s)
              </span>
            </div>
            <div className="card-body">
              <VenuesTable
                venues={venues}
                selectedVenueId={selectedVenueId}
                venuesById={venuesById}
                isLoading={loadingList}
                errorMessage={error || undefined}
                onSelect={(venue) => setSelectedVenueId(venue.id)}
                onEdit={handleOpenEdit}
                onToggleStatus={handleToggleStatus}
                onDelete={(venue) => setVenueToDelete(venue)}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <VenueDetailCard
            venue={selectedVenueDetail}
            subVenues={subVenues}
            loading={loadingDetail}
            venuesById={venuesById}
            onSelectVenue={(id) => setSelectedVenueId(id)}
            onCreateSubVenue={(parent) => handleOpenCreate(parent.id)}
          />
        </div>
      </div>

      <VenueFormModal
        visible={formModalVisible}
        venueToEdit={venueToEdit}
        defaultParentVenueId={defaultParentVenueId}
        allVenues={allVenuesIndex}
        submitting={submittingForm}
        onClose={() => {
          setFormModalVisible(false);
          setVenueToEdit(null);
          setDefaultParentVenueId(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <ConfirmModal
        visible={Boolean(venueToDelete)}
        title="Eliminar escenario deportivo"
        message={
          venueToDelete ? (
            <p className="mb-0">
              ¿Deseas eliminar el escenario{" "}
              <strong>{venueToDelete.name}</strong> ({venueToDelete.city})? Esta
              acción no se puede deshacer.
            </p>
          ) : null
        }
        confirmLabel="Eliminar"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setVenueToDelete(null);
        }}
      />
    </div>
  );
}
