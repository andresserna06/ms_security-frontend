import React, { useCallback, useEffect, useMemo, useState } from "react";
import CIcon from "@coreui/icons-react";
import { cilPlus, cilReload } from "@coreui/icons";
import { SeatingZone, SeatingZonePayload } from "../../models/SeatingZone";
import { Venue } from "../../models/Venue";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import ConfirmModal from "../../components/common/ConfirmModal";
import Loader from "../../components/common/Loader";
import SeatingZonesTable from "./SeatingZonesTable";
import SeatingZoneFormModal from "./SeatingZoneFormModal";

type StatusFilter = "ACTIVE" | "INACTIVE" | "ALL";

export default function SeatingZonesPage() {
  const { venueService, seatingZoneService } = serviceContainer;

  const [venues, setVenues] = useState<Venue[]>([]);
  const [zones, setZones] = useState<SeatingZone[] | null>(null);
  const [selectedVenueId, setSelectedVenueId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ACTIVE");

  const [loadingVenues, setLoadingVenues] = useState<boolean>(true);
  const [loadingZones, setLoadingZones] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState<boolean>(false);
  const [editingZone, setEditingZone] = useState<SeatingZone | null>(null);
  const [zoneToDelete, setZoneToDelete] = useState<SeatingZone | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<number | null>(null);

  const selectedVenue = useMemo(
    () => venues.find((v) => String(v.id) === selectedVenueId) ?? null,
    [venues, selectedVenueId],
  );

  const loadVenues = useCallback(async () => {
    setLoadingVenues(true);
    try {
      const data = await venueService.getAll();
      setVenues(data);
      setSelectedVenueId((current) => {
        if (current && data.some((v) => String(v.id) === current)) return current;
        return data.length > 0 ? String(data[0].id) : "";
      });
    } catch (err: any) {
      setError(err?.message || "No fue posible cargar los escenarios.");
      setVenues([]);
    } finally {
      setLoadingVenues(false);
    }
  }, [venueService]);

  const loadZones = useCallback(async () => {
    if (!selectedVenueId) {
      setZones([]);
      return;
    }
    setLoadingZones(true);
    setError(null);
    try {
      const venueId = Number(selectedVenueId);
      const filters =
        statusFilter === "ALL"
          ? { all: true }
          : { active: statusFilter === "ACTIVE" };
      const data = await seatingZoneService.getByVenue(venueId, filters);
      setZones(data);
      setSelectedZoneId((current) => {
        if (current && data.some((z) => z.id === current)) return current;
        return data.length > 0 ? data[0].id : null;
      });
    } catch (err: any) {
      setZones(null);
      setError(err?.message || "No fue posible obtener las localidades.");
    } finally {
      setLoadingZones(false);
    }
  }, [seatingZoneService, selectedVenueId, statusFilter]);

  useEffect(() => {
    void loadVenues();
  }, [loadVenues]);

  useEffect(() => {
    void loadZones();
  }, [loadZones]);

  const openCreate = () => {
    setEditingZone(null);
    setFormError(null);
    setSuccess(null);
    setShowForm(true);
  };

  const openEdit = (zone: SeatingZone) => {
    setEditingZone(zone);
    setFormError(null);
    setSuccess(null);
    setShowForm(true);
  };

  const handleSubmit = async (payload: SeatingZonePayload) => {
    setSubmitting(true);
    setFormError(null);
    setSuccess(null);
    try {
      if (editingZone) {
        await seatingZoneService.update(editingZone.id, payload);
        setSuccess("Localidad actualizada correctamente.");
      } else {
        await seatingZoneService.create(payload);
        setSuccess("Localidad creada correctamente.");
      }
      setShowForm(false);
      setEditingZone(null);
      setSelectedVenueId(String(payload.venueId));
      await loadZones();
    } catch (err: any) {
      setFormError(err?.message || "No fue posible guardar la localidad.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (zone: SeatingZone) => {
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      if (zone.active) {
        await seatingZoneService.deactivate(zone.id);
        setSuccess(`Localidad "${zone.name}" desactivada correctamente.`);
      } else {
        await seatingZoneService.activate(zone.id);
        setSuccess(`Localidad "${zone.name}" activada correctamente.`);
      }
      await loadZones();
    } catch (err: any) {
      setError(err?.message || "No fue posible cambiar el estado de la localidad.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!zoneToDelete) return;
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await seatingZoneService.remove(zoneToDelete.id);
      setSuccess(`Localidad "${zoneToDelete.name}" eliminada correctamente.`);
      setZoneToDelete(null);
      await loadZones();
    } catch (err: any) {
      setError(err?.message || "No fue posible eliminar la localidad.");
      setZoneToDelete(null);
    } finally {
      setActionLoading(false);
    }
  };

  const activeCount = (zones ?? []).filter((z) => z.active).length;
  const inactiveCount = (zones ?? []).filter((z) => !z.active).length;

  if (loadingVenues) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando escenarios..." />
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Localidades por Escenario</h2>
        </div>
        <button
          type="button"
          className="btn btn-sports-primary d-inline-flex align-items-center gap-2"
          onClick={openCreate}
          disabled={venues.length === 0}
        >
          <CIcon icon={cilPlus} size="sm" />
          <span>Nueva localidad</span>
        </button>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess(null)} /> : null}

      <div className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-5">
              <label htmlFor="seating-zones-venue" className="form-label small mb-1">
                Escenario
              </label>
              <select
                id="seating-zones-venue"
                className="form-select"
                value={selectedVenueId}
                onChange={(e) => {
                  setSelectedVenueId(e.target.value);
                  setSuccess(null);
                }}
                disabled={venues.length === 0}
              >
                {venues.length === 0 ? <option value="">No hay escenarios registrados</option> : null}
                {venues.map((venue) => (
                  <option key={venue.id} value={String(venue.id)}>
                    {venue.name}
                    {venue.city ? ` - ${venue.city}` : ""}
                    {venue.active === false ? " [Inactivo]" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="seating-zones-status" className="form-label small mb-1">
                Estado
              </label>
              <select
                id="seating-zones-status"
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              >
                <option value="ACTIVE">Solo activas</option>
                <option value="INACTIVE">Solo inactivas</option>
                <option value="ALL">Todas</option>
              </select>
            </div>
            <div className="col-md-2">
              <div className="text-body-secondary small mb-1">Activas / Inactivas</div>
              <div className="fw-semibold">
                <span className="text-success">{activeCount}</span>
                <span className="text-body-secondary"> / </span>
                <span className="text-secondary">{inactiveCount}</span>
              </div>
            </div>
            <div className="col-md-2 d-grid">
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-2"
                onClick={() => void loadZones()}
                disabled={!selectedVenueId || loadingZones}
                aria-label="Actualizar"
                title="Actualizar"
              >
                <CIcon icon={cilReload} size="sm" />
                <span>Actualizar</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            <span className="fw-semibold">
              {selectedVenue ? `Localidades de ${selectedVenue.name}` : "Localidades"}
            </span>
            {loadingZones ? (
              <div className="spinner-border spinner-border-sm text-success" role="status" aria-label="Cargando" />
            ) : null}
          </div>
          <span className="badge rounded-pill badge-sports">{(zones ?? []).length} resultado(s)</span>
        </div>
        <div className="card-body">
          <SeatingZonesTable
            zones={zones}
            isLoading={loadingZones}
            errorMessage={error || undefined}
            selectedZoneId={selectedZoneId}
            onSelect={(zone) => setSelectedZoneId(zone.id)}
            onEdit={openEdit}
            onToggleStatus={handleToggleStatus}
            onDelete={(zone) => setZoneToDelete(zone)}
          />
          <div className="mt-3">
            <Alert
              type="info"
              message="No se puede eliminar una localidad con boletos asociados. En ese caso, desactívala."
            />
          </div>
        </div>
      </div>

      <SeatingZoneFormModal
        visible={showForm}
        zone={editingZone}
        venues={venues}
        defaultVenueId={selectedVenueId ? Number(selectedVenueId) : null}
        submitting={submitting}
        error={formError}
        onClose={() => {
          if (!submitting) {
            setShowForm(false);
            setEditingZone(null);
            setFormError(null);
          }
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmModal
        visible={Boolean(zoneToDelete)}
        title="Eliminar localidad"
        message={
          zoneToDelete ? (
            <p className="mb-0">
              ¿Deseas eliminar la localidad <strong>{zoneToDelete.name}</strong>? Esta acción no se puede deshacer.
            </p>
          ) : null
        }
        confirmLabel="Eliminar"
        isLoading={actionLoading}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!actionLoading) setZoneToDelete(null);
        }}
      />
    </div>
  );
}
