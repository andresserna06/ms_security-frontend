import React from "react";
import { CBadge, CTooltip } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import {
  cilBan,
  cilCheckCircle,
  cilPencil,
  cilTrash,
} from "@coreui/icons";
import { Venue } from "../../models/Venue";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

export interface VenuesTableProps {
  venues: Venue[] | null;
  selectedVenueId: number | null;
  venuesById: Map<number, Venue>;
  isLoading: boolean;
  errorMessage?: string;
  onSelect: (venue: Venue) => void;
  onEdit: (venue: Venue) => void;
  onToggleStatus: (venue: Venue) => void;
  onDelete: (venue: Venue) => void;
}

export default function VenuesTable({
  venues,
  selectedVenueId,
  venuesById,
  isLoading,
  errorMessage = "No fue posible obtener los escenarios deportivos.",
  onSelect,
  onEdit,
  onToggleStatus,
  onDelete,
}: VenuesTableProps) {
  const columns: TableColumn<Venue>[] = [
    {
      header: "Escenario",
      render: (venue) => {
        const isSelected = selectedVenueId === venue.id;
        return (
          <div>
            <div className={isSelected ? "fw-bold text-primary" : "fw-semibold"}>
              {venue.name}
            </div>
            {venue.address ? (
              <div className="text-body-secondary small">{venue.address}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      header: "Ciudad",
      render: (venue) => <span>{venue.city}</span>,
    },
    {
      header: "Capacidad",
      render: (venue) => (
        <span>
          {venue.capacity !== null && venue.capacity !== undefined
            ? venue.capacity.toLocaleString("es-CO")
            : "—"}
        </span>
      ),
    },
    {
      header: "Escenario padre",
      render: (venue) => {
        const parentName =
          venue.parentVenue?.name ||
          (venue.parentVenueId
            ? venuesById.get(venue.parentVenueId)?.name ||
              `Escenario #${venue.parentVenueId}`
            : null);
        return parentName ? (
          <span className="small">{parentName}</span>
        ) : (
          <span className="text-body-secondary small">Principal</span>
        );
      },
    },
    {
      header: "Subescenarios",
      render: (venue) => (
        <span className="badge rounded-pill badge-sports">
          {venue.subVenuesCount ?? 0}
        </span>
      ),
    },
    {
      header: "Estado",
      render: (venue) => (
        <CBadge
          color={venue.active ? "success" : "secondary"}
          shape="rounded-pill"
        >
          {venue.active ? "Activo" : "Inactivo"}
        </CBadge>
      ),
    },
    {
      header: "Acciones",
      render: (venue) => (
        <div
          className="d-flex align-items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <CTooltip content="Editar escenario">
            <button
              type="button"
              className="btn btn-sm btn-sports-edit btn-icon-action shadow-sm"
              aria-label="Editar escenario"
              onClick={() => onEdit(venue)}
            >
              <CIcon icon={cilPencil} size="sm" />
            </button>
          </CTooltip>
          <CTooltip content={venue.active ? "Desactivar escenario" : "Activar escenario"}>
            <button
              type="button"
              className={`btn btn-sm btn-icon-action shadow-sm ${
                venue.active ? "btn-sports-deactivate" : "btn-sports-primary"
              }`}
              aria-label={venue.active ? "Desactivar escenario" : "Activar escenario"}
              onClick={() => onToggleStatus(venue)}
            >
              <CIcon icon={venue.active ? cilBan : cilCheckCircle} size="sm" />
            </button>
          </CTooltip>
          <CTooltip content="Eliminar escenario">
            <button
              type="button"
              className="btn btn-sm btn-danger text-white btn-icon-action shadow-sm"
              aria-label="Eliminar escenario"
              onClick={() => onDelete(venue)}
            >
              <CIcon icon={cilTrash} size="sm" />
            </button>
          </CTooltip>
        </div>
      ),
    },
  ];

  return (
    <GenericTable<Venue>
      data={venues}
      columns={columns}
      getKey={(venue) => venue.id}
      isLoading={isLoading}
      emptyMessage="No se encontraron escenarios deportivos con los filtros seleccionados."
      errorMessage={errorMessage}
      onRowClick={onSelect}
    />
  );
}
