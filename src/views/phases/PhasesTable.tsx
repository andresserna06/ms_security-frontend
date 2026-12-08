import React from "react";
import { CTooltip } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import { cilPencil, cilTrash } from "@coreui/icons";
import { Phase, getFinalRoundLabel } from "../../models/Phase";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

export interface PhasesTableProps {
  phases: Phase[] | null;
  isLoading: boolean;
  errorMessage?: string;
  onEdit: (phase: Phase) => void;
  onDelete: (phase: Phase) => void;
}

export default function PhasesTable({
  phases,
  isLoading,
  errorMessage = "No fue posible obtener las fases finales.",
  onEdit,
  onDelete,
}: PhasesTableProps) {
  const columns: TableColumn<Phase>[] = [
    {
      header: "Orden",
      render: (phase) => String(phase.order),
    },
    {
      header: "Ronda",
      render: (phase) => getFinalRoundLabel(phase.finalRound) || "-",
    },
    {
      header: "Acciones",
      render: (phase) => (
        <div className="d-flex align-items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <CTooltip content="Editar fase">
            <button
              type="button"
              className="btn btn-sm btn-sports-edit btn-icon-action shadow-sm"
              aria-label="Editar fase"
              onClick={() => onEdit(phase)}
            >
              <CIcon icon={cilPencil} size="sm" />
            </button>
          </CTooltip>
          <CTooltip content="Eliminar fase">
            <button
              type="button"
              className="btn btn-sm btn-danger text-white btn-icon-action shadow-sm"
              aria-label="Eliminar fase"
              onClick={() => onDelete(phase)}
            >
              <CIcon icon={cilTrash} size="sm" />
            </button>
          </CTooltip>
        </div>
      ),
    },
  ];

  return (
    <GenericTable<Phase>
      data={phases}
      columns={columns}
      getKey={(phase) => phase.id}
      isLoading={isLoading}
      emptyMessage="No hay fases finales para el filtro seleccionado."
      errorMessage={errorMessage}
    />
  );
}
