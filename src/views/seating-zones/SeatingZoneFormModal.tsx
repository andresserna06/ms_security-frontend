import React, { useEffect, useState } from "react";
import { SeatingZone, SeatingZonePayload } from "../../models/SeatingZone";
import { Venue } from "../../models/Venue";
import GenericModal from "../../components/common/GenericModal";
import GenericButton from "../../components/common/GenericButton";
import Alert from "../../components/common/Alert";

interface SeatingZoneFormModalProps {
  visible: boolean;
  zone: SeatingZone | null;
  venues: Venue[];
  defaultVenueId?: number | null;
  submitting: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (payload: SeatingZonePayload) => Promise<void>;
}

export default function SeatingZoneFormModal({
  visible,
  zone,
  venues,
  defaultVenueId,
  submitting,
  error,
  onClose,
  onSubmit,
}: SeatingZoneFormModalProps) {
  const [venueId, setVenueId] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [capacity, setCapacity] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [active, setActive] = useState<boolean>(true);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!visible) return;
    setVenueId(zone ? String(zone.venueId) : defaultVenueId ? String(defaultVenueId) : "");
    setName(zone?.name ?? "");
    setCapacity(zone?.capacity === null || zone?.capacity === undefined ? "" : String(zone.capacity));
    setPrice(zone?.price === undefined || zone?.price === null ? "" : String(zone.price));
    setActive(zone ? Boolean(zone.active) : true);
    setLocalErrors({});
  }, [visible, zone, defaultVenueId]);

  const validate = (): SeatingZonePayload | null => {
    const errors: Record<string, string> = {};
    const venueIdNum = Number(venueId);
    if (!venueId || !Number.isInteger(venueIdNum) || venueIdNum <= 0) {
      errors.venueId = "Debes seleccionar un escenario.";
    }
    if (!name.trim()) {
      errors.name = "El nombre es obligatorio.";
    }
    if (capacity.trim() !== "") {
      const cap = Number(capacity);
      if (!Number.isInteger(cap) || cap < 0) {
        errors.capacity = "La capacidad debe ser un entero mayor o igual a 0.";
      }
    }
    if (price.trim() === "") {
      errors.price = "El precio es obligatorio.";
    } else {
      const p = Number(price);
      if (!Number.isFinite(p) || p < 0) {
        errors.price = "El precio debe ser un número mayor o igual a 0.";
      }
    }
    setLocalErrors(errors);
    if (Object.keys(errors).length > 0) return null;

    return {
      venueId: venueIdNum,
      name: name.trim(),
      capacity: capacity.trim() === "" ? null : Number(capacity),
      price: Number(price),
      active,
    };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = validate();
    if (!payload) return;
    await onSubmit(payload);
  };

  return (
    <GenericModal
      visible={visible}
      title={zone ? "Editar localidad" : "Crear localidad"}
      onClose={submitting ? () => {} : onClose}
      backdrop={submitting ? "static" : true}
      footer={
        <>
          <GenericButton label="Cancelar" variant="secondary" onClick={onClose} disabled={submitting} />
          <button type="submit" form="seating-zone-form" className="btn btn-sports-primary" disabled={submitting}>
            {submitting ? "Guardando..." : "Guardar"}
          </button>
        </>
      }
    >
      <form id="seating-zone-form" onSubmit={handleSubmit} noValidate>
        {error ? <Alert type="danger" message={error} /> : null}

        <div className="mb-3">
          <label htmlFor="seating-zone-venue" className="form-label">
            Escenario <span className="text-danger">*</span>
          </label>
          <select
            id="seating-zone-venue"
            className={`form-select ${localErrors.venueId ? "is-invalid" : ""}`}
            value={venueId}
            onChange={(e) => setVenueId(e.target.value)}
            disabled={submitting}
          >
            <option value="">Seleccione un escenario</option>
            {venues.map((venue) => (
              <option key={venue.id} value={String(venue.id)}>
                {venue.name}
                {venue.city ? ` - ${venue.city}` : ""}
              </option>
            ))}
          </select>
          {localErrors.venueId ? <div className="invalid-feedback">{localErrors.venueId}</div> : null}
        </div>

        <div className="mb-3">
          <label htmlFor="seating-zone-name" className="form-label">
            Nombre <span className="text-danger">*</span>
          </label>
          <input
            id="seating-zone-name"
            type="text"
            className={`form-control ${localErrors.name ? "is-invalid" : ""}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
            placeholder="Ej. Norte, Sur, VIP"
            maxLength={100}
          />
          {localErrors.name ? <div className="invalid-feedback">{localErrors.name}</div> : null}
        </div>

        <div className="mb-3">
          <label htmlFor="seating-zone-capacity" className="form-label">
            Capacidad
          </label>
          <input
            id="seating-zone-capacity"
            type="number"
            min={0}
            step={1}
            className={`form-control ${localErrors.capacity ? "is-invalid" : ""}`}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            disabled={submitting}
            placeholder="Vacío = sin límite"
          />
          {localErrors.capacity ? <div className="invalid-feedback">{localErrors.capacity}</div> : null}
        </div>

        <div className="mb-3">
          <label htmlFor="seating-zone-price" className="form-label">
            Precio <span className="text-danger">*</span>
          </label>
          <input
            id="seating-zone-price"
            type="number"
            min={0}
            step="0.01"
            className={`form-control ${localErrors.price ? "is-invalid" : ""}`}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            disabled={submitting}
            placeholder="0.00"
          />
          {localErrors.price ? <div className="invalid-feedback">{localErrors.price}</div> : null}
        </div>

        <div className="form-check">
          <input
            id="seating-zone-active"
            type="checkbox"
            className="form-check-input"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            disabled={submitting}
          />
          <label htmlFor="seating-zone-active" className="form-check-label">
            Localidad activa
          </label>
        </div>
      </form>
    </GenericModal>
  );
}
