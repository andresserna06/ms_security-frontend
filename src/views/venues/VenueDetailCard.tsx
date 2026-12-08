import React from "react";
import { CBadge, CSpinner } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import { cilPlus } from "@coreui/icons";
import { Venue } from "../../models/Venue";

export interface VenueDetailCardProps {
  venue: Venue | null;
  subVenues: Venue[];
  loading: boolean;
  venuesById: Map<number, Venue>;
  onSelectVenue: (venueId: number) => void;
  onCreateSubVenue: (parentVenue: Venue) => void;
}

export default function VenueDetailCard({
  venue,
  subVenues,
  loading,
  venuesById,
  onSelectVenue,
  onCreateSubVenue,
}: VenueDetailCardProps) {
  if (loading) {
    return (
      <div className="card shadow-sm">
        <div className="card-body text-center py-5">
          <CSpinner color="success" size="sm" />
          <div className="text-body-secondary small mt-2">
            Cargando detalle del escenario...
          </div>
        </div>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="card shadow-sm">
        <div className="card-body text-center py-5 text-body-secondary small">
          Selecciona un escenario deportivo de la tabla para ver su información y
          sus subescenarios.
        </div>
      </div>
    );
  }

  const parentName =
    venue.parentVenue?.name ||
    (venue.parentVenueId
      ? venuesById.get(venue.parentVenueId)?.name ||
        `Escenario #${venue.parentVenueId}`
      : null);

  return (
    <div className="card shadow-sm">
      <div className="card-header d-flex justify-content-between align-items-center gap-2">
        <span className="fw-semibold">Detalle del escenario</span>
        <CBadge
          color={venue.active ? "success" : "secondary"}
          shape="rounded-pill"
        >
          {venue.active ? "Activo" : "Inactivo"}
        </CBadge>
      </div>
      <div className="card-body">
        <h5 className="fw-bold mb-1">{venue.name}</h5>
        <div className="text-body-secondary small mb-3">{venue.city}</div>

        <dl className="row mb-3 small">
          <dt className="col-5 text-body-secondary">Dirección</dt>
          <dd className="col-7 mb-2">{venue.address || "No registrada"}</dd>

          <dt className="col-5 text-body-secondary">Capacidad</dt>
          <dd className="col-7 mb-2">
            {venue.capacity !== null && venue.capacity !== undefined
              ? `${venue.capacity.toLocaleString("es-CO")} personas`
              : "No definida"}
          </dd>

          <dt className="col-5 text-body-secondary">Escenario padre</dt>
          <dd className="col-7 mb-0">
            {venue.parentVenueId && parentName ? (
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none"
                onClick={() => onSelectVenue(venue.parentVenueId!)}
              >
                {parentName}
              </button>
            ) : (
              "Escenario principal"
            )}
          </dd>
        </dl>

        <hr className="my-3" />

        <div className="d-flex justify-content-between align-items-center mb-2">
          <div className="d-flex align-items-center gap-2">
            <span className="fw-semibold small">Subescenarios</span>
            <span className="badge rounded-pill badge-sports">
              {subVenues.length}
            </span>
          </div>
          {venue.active ? (
            <button
              type="button"
              className="btn btn-sm btn-sports-outline d-inline-flex align-items-center gap-1"
              onClick={() => onCreateSubVenue(venue)}
            >
              <CIcon icon={cilPlus} size="sm" />
              <span>Nuevo subescenario</span>
            </button>
          ) : null}
        </div>

        {subVenues.length === 0 ? (
          <div className="text-body-secondary small fst-italic py-2">
            Este escenario no tiene subescenarios registrados.
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {subVenues.map((sub) => (
              <button
                key={sub.id}
                type="button"
                className="list-group-item list-group-item-action px-2 py-2 d-flex justify-content-between align-items-center"
                onClick={() => onSelectVenue(sub.id)}
              >
                <div>
                  <div className="fw-semibold small">{sub.name}</div>
                  <div className="text-body-secondary" style={{ fontSize: "0.75rem" }}>
                    {sub.city}
                    {sub.capacity !== null && sub.capacity !== undefined
                      ? ` • Cap. ${sub.capacity.toLocaleString("es-CO")}`
                      : ""}
                  </div>
                </div>
                <CBadge
                  color={sub.active ? "success" : "secondary"}
                  shape="rounded-pill"
                >
                  {sub.active ? "Activo" : "Inactivo"}
                </CBadge>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
