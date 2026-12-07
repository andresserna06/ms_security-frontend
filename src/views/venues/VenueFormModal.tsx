import React, { useEffect, useMemo, useState } from "react";
import { Venue, VenuePayload } from "../../models/Venue";
import GenericModal from "../../components/common/GenericModal";
import GenericButton from "../../components/common/GenericButton";
import FormInput from "../../components/common/FormInput";
import Alert from "../../components/common/Alert";

export interface VenueFormModalProps {
  visible: boolean;
  venueToEdit: Venue | null;
  defaultParentVenueId?: number | null;
  allVenues: Venue[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: VenuePayload) => Promise<void>;
}

export default function VenueFormModal({
  visible,
  venueToEdit,
  defaultParentVenueId = null,
  allVenues,
  submitting,
  onClose,
  onSubmit,
}: VenueFormModalProps) {
  const isEditMode = Boolean(venueToEdit);

  const [name, setName] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [capacity, setCapacity] = useState<string>("");
  const [parentVenueId, setParentVenueId] = useState<string>("");
  const [active, setActive] = useState<boolean>(true);

  const [nameError, setNameError] = useState<string | null>(null);
  const [cityError, setCityError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [capacityError, setCapacityError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const parentOptions = useMemo(() => {
    return allVenues.filter((v) => {
      if (venueToEdit && v.id === venueToEdit.id) return false;
      return v.active || String(v.id) === parentVenueId;
    });
  }, [allVenues, venueToEdit, parentVenueId]);

  useEffect(() => {
    if (!visible) return;

    if (venueToEdit) {
      setName(venueToEdit.name ?? "");
      setCity(venueToEdit.city ?? "");
      setAddress(venueToEdit.address ?? "");
      setCapacity(
        venueToEdit.capacity !== null && venueToEdit.capacity !== undefined
          ? String(venueToEdit.capacity)
          : "",
      );
      setParentVenueId(
        venueToEdit.parentVenueId ? String(venueToEdit.parentVenueId) : "",
      );
      setActive(venueToEdit.active !== false);
    } else {
      const parentVenue = defaultParentVenueId
        ? allVenues.find((v) => v.id === defaultParentVenueId)
        : null;
      setName("");
      setCity(parentVenue?.city ?? "");
      setAddress(parentVenue?.address ?? "");
      setCapacity("");
      setParentVenueId(defaultParentVenueId ? String(defaultParentVenueId) : "");
      setActive(true);
    }

    setNameError(null);
    setCityError(null);
    setAddressError(null);
    setCapacityError(null);
    setServerError(null);
  }, [visible, venueToEdit, defaultParentVenueId, allVenues]);

  const validate = (): boolean => {
    let valid = true;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError("El nombre del escenario es obligatorio.");
      valid = false;
    } else if (trimmedName.length > 120) {
      setNameError("El nombre no puede superar los 120 caracteres.");
      valid = false;
    } else {
      setNameError(null);
    }

    const trimmedCity = city.trim();
    if (!trimmedCity) {
      setCityError("La ciudad es obligatoria.");
      valid = false;
    } else if (trimmedCity.length > 100) {
      setCityError("La ciudad no puede superar los 100 caracteres.");
      valid = false;
    } else {
      setCityError(null);
    }

    const trimmedAddress = address.trim();
    if (trimmedAddress.length > 200) {
      setAddressError("La dirección no puede superar los 200 caracteres.");
      valid = false;
    } else {
      setAddressError(null);
    }

    if (capacity.trim() !== "") {
      const parsedCap = Number(capacity);
      if (!Number.isInteger(parsedCap) || parsedCap < 0) {
        setCapacityError("La capacidad debe ser un número entero mayor o igual a 0.");
        valid = false;
      } else {
        setCapacityError(null);
      }
    } else {
      setCapacityError(null);
    }

    return valid;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: VenuePayload = {
      name: name.trim(),
      city: city.trim(),
      active,
      parentVenueId: parentVenueId ? Number(parentVenueId) : null,
    };

    if (address.trim()) {
      payload.address = address.trim();
    }

    if (capacity.trim() !== "") {
      payload.capacity = Number(capacity);
    }

    setServerError(null);
    try {
      await onSubmit(payload);
    } catch (err: any) {
      setServerError(err?.message || "No fue posible guardar el escenario deportivo.");
    }
  };

  return (
    <GenericModal
      visible={visible}
      title={isEditMode ? "Editar escenario deportivo" : "Nuevo escenario deportivo"}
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

        <FormInput
          label="Nombre del escenario"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Estadio Metropolitano"
          required
          error={nameError}
        />

        <div className="row">
          <div className="col-md-7">
            <FormInput
              label="Ciudad"
              name="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ej. Barranquilla"
              required
              error={cityError}
            />
          </div>
          <div className="col-md-5">
            <FormInput
              label="Capacidad"
              name="capacity"
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Ej. 45000"
              error={capacityError}
            />
          </div>
        </div>

        <FormInput
          label="Dirección (opcional)"
          name="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Ej. Calle 46 #1-01"
          error={addressError}
        />

        <div className="mb-3">
          <label htmlFor="venue-parent-select" className="form-label">
            Escenario padre (opcional)
          </label>
          <select
            id="venue-parent-select"
            className="form-select"
            value={parentVenueId}
            onChange={(e) => setParentVenueId(e.target.value)}
            disabled={submitting}
          >
            <option value="">Ninguno (escenario principal)</option>
            {parentOptions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.city})
              </option>
            ))}
          </select>
          <div className="form-text">
            Úsalo si este espacio es una cancha, coliseo o subescenario dentro de
            un complejo deportivo mayor.
          </div>
        </div>

        {!isEditMode ? (
          <div className="form-check form-switch mb-3">
            <input
              id="venue-active-switch"
              className="form-check-input"
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              disabled={submitting}
            />
            <label htmlFor="venue-active-switch" className="form-check-label">
              Escenario activo
            </label>
          </div>
        ) : null}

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
            disabled={submitting}
          >
            {submitting
              ? "Guardando..."
              : isEditMode
              ? "Guardar cambios"
              : "Crear escenario"}
          </button>
        </div>
      </form>
    </GenericModal>
  );
}
