import React from "react";
import { CBadge } from "@coreui/react";
import { PaymentMethod, PaymentMethodType } from "../../models/PaymentMethod";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

interface PaymentMethodsTableProps {
  methods: PaymentMethod[] | null;
  isLoading: boolean;
  errorMessage?: string;
  onDelete: (method: PaymentMethod) => void;
}

const TYPE_LABELS: Record<PaymentMethodType, string> = {
  [PaymentMethodType.CARD]: "Tarjeta",
  [PaymentMethodType.PSE]: "PSE",
};

export default function PaymentMethodsTable({
  methods,
  isLoading,
  errorMessage = "No fue posible obtener los métodos de pago.",
  onDelete,
}: PaymentMethodsTableProps) {
  const columns: TableColumn<PaymentMethod>[] = [
    { header: "ID", render: (m) => `#${m.id}` },
    {
      header: "Tipo",
      render: (m) => (
        <CBadge color={m.type === PaymentMethodType.CARD ? "primary" : "info"} shape="rounded-pill">
          {TYPE_LABELS[m.type] ?? m.type}
        </CBadge>
      ),
    },
    {
      header: "Acciones",
      render: (m) => (
        <div className="d-flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onDelete(m)}>
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  return (
    <GenericTable<PaymentMethod>
      data={methods}
      columns={columns}
      getKey={(m) => m.id}
      isLoading={isLoading}
      emptyMessage="No hay métodos de pago registrados."
      errorMessage={errorMessage}
    />
  );
}
