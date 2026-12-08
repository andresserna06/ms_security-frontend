import React from "react";
import { CBadge } from "@coreui/react";
import { FanPaymentMethod } from "../../models/FanPaymentMethod";
import { PaymentMethod, PaymentMethodType } from "../../models/PaymentMethod";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

interface FanPaymentMethodsTableProps {
  items: FanPaymentMethod[] | null;
  paymentMethods: PaymentMethod[];
  isLoading: boolean;
  errorMessage?: string;
  onEdit: (item: FanPaymentMethod) => void;
  onToggleStatus: (item: FanPaymentMethod) => void;
  onDelete: (item: FanPaymentMethod) => void;
}

function typeLabel(type?: PaymentMethodType): string {
  if (type === PaymentMethodType.CARD) return "Tarjeta";
  if (type === PaymentMethodType.PSE) return "PSE";
  return "-";
}

function maskReference(type: PaymentMethodType | undefined, reference: string): string {
  if (!reference) return "-";
  if (type === PaymentMethodType.CARD) return `**** ${reference.slice(-4)}`;
  return reference;
}

export default function FanPaymentMethodsTable({
  items,
  paymentMethods,
  isLoading,
  errorMessage = "No fue posible obtener los medios de pago.",
  onEdit,
  onToggleStatus,
  onDelete,
}: FanPaymentMethodsTableProps) {
  const typeById = new Map(paymentMethods.map((m) => [m.id, m.type]));

  const columns: TableColumn<FanPaymentMethod>[] = [
    { header: "Alias", render: (item) => <span className="fw-semibold">{item.alias}</span> },
    {
      header: "Tipo",
      render: (item) => {
        const type = item.paymentMethod?.type ?? typeById.get(item.paymentMethodId);
        return (
          <CBadge color={type === PaymentMethodType.CARD ? "primary" : "info"} shape="rounded-pill">
            {typeLabel(type)}
          </CBadge>
        );
      },
    },
    {
      header: "Referencia",
      render: (item) => {
        const type = item.paymentMethod?.type ?? typeById.get(item.paymentMethodId);
        return maskReference(type, item.reference);
      },
    },
    {
      header: "Estado",
      render: (item) => (
        <CBadge color={item.active ? "success" : "secondary"} shape="rounded-pill">
          {item.active ? "Activo" : "Inactivo"}
        </CBadge>
      ),
    },
    {
      header: "Acciones",
      render: (item) => (
        <div className="d-flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(item)}>
            Editar
          </button>
          <button
            type="button"
            className={`btn btn-sm ${item.active ? "btn-outline-warning" : "btn-outline-success"}`}
            onClick={() => onToggleStatus(item)}
          >
            {item.active ? "Desactivar" : "Activar"}
          </button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onDelete(item)}>
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  return (
    <GenericTable<FanPaymentMethod>
      data={items}
      columns={columns}
      getKey={(item) => item.id}
      isLoading={isLoading}
      emptyMessage="No hay medios de pago para el aficionado seleccionado."
      errorMessage={errorMessage}
    />
  );
}
