import React from "react";
import { CBadge } from "@coreui/react";
import { SeatingZone } from "../../models/SeatingZone";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

interface SeatingZonesTableProps {
  zones: SeatingZone[] | null;
  isLoading: boolean;
  errorMessage?: string;
  selectedZoneId?: number | null;
  onSelect: (zone: SeatingZone) => void;
  onEdit: (zone: SeatingZone) => void;
  onToggleStatus: (zone: SeatingZone) => void;
  onDelete: (zone: SeatingZone) => void;
}

function formatPrice(value: number): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "-";
  return amount.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 2 });
}

export default function SeatingZonesTable({
  zones,
  isLoading,
  errorMessage = "No fue posible obtener las localidades.",
  selectedZoneId,
  onSelect,
  onEdit,
  onToggleStatus,
  onDelete,
}: SeatingZonesTableProps) {
  const columns: TableColumn<SeatingZone>[] = [
    {
      header: "Nombre",
      render: (zone) => <span className="fw-semibold">{zone.name}</span>,
    },
    {
      header: "Capacidad",
      render: (zone) => (zone.capacity === null || zone.capacity === undefined ? "Sin límite" : zone.capacity),
    },
    {
      header: "Precio",
      render: (zone) => formatPrice(zone.price),
    },
    {
      header: "Estado",
      render: (zone) => (
        <CBadge color={zone.active ? "success" : "secondary"} shape="rounded-pill">
          {zone.active ? "Activa" : "Inactiva"}
        </CBadge>
      ),
    },
    {
      header: "Acciones",
      render: (zone) => (
        <div className="d-flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(zone)}>
            Editar
          </button>
          <button
            type="button"
            className={`btn btn-sm ${zone.active ? "btn-outline-warning" : "btn-outline-success"}`}
            onClick={() => onToggleStatus(zone)}
          >
            {zone.active ? "Desactivar" : "Activar"}
          </button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onDelete(zone)}>
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  return (
    <GenericTable<SeatingZone>
      data={zones}
      columns={columns}
      getKey={(zone) => zone.id}
      isLoading={isLoading}
      emptyMessage="No hay localidades para el filtro seleccionado."
      errorMessage={errorMessage}
      onRowClick={onSelect}
      selectedKey={selectedZoneId ?? null}
    />
  );
}
