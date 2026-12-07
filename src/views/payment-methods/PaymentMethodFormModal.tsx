import React, { useEffect, useState } from "react";
import { PaymentMethodPayload, PaymentMethodType } from "../../models/PaymentMethod";
import GenericModal from "../../components/common/GenericModal";
import GenericButton from "../../components/common/GenericButton";
import Alert from "../../components/common/Alert";

interface PaymentMethodFormModalProps {
  visible: boolean;
  submitting: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (payload: PaymentMethodPayload) => Promise<void>;
}

export default function PaymentMethodFormModal({
  visible,
  submitting,
  error,
  onClose,
  onSubmit,
}: PaymentMethodFormModalProps) {
  const [type, setType] = useState<PaymentMethodType>(PaymentMethodType.CARD);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setType(PaymentMethodType.CARD);
    setLocalError(null);
  }, [visible]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (type !== PaymentMethodType.CARD && type !== PaymentMethodType.PSE) {
      setLocalError("Debes seleccionar un tipo válido.");
      return;
    }
    setLocalError(null);
    await onSubmit({ type });
  };

  return (
    <GenericModal
      visible={visible}
      title="Registrar método de pago"
      onClose={submitting ? () => {} : onClose}
      backdrop={submitting ? "static" : true}
      footer={
        <>
          <GenericButton label="Cancelar" variant="secondary" onClick={onClose} disabled={submitting} />
          <button type="submit" form="payment-method-form" className="btn btn-sports-primary" disabled={submitting}>
            {submitting ? "Guardando..." : "Guardar"}
          </button>
        </>
      }
    >
      <form id="payment-method-form" onSubmit={handleSubmit} noValidate>
        {error ? <Alert type="danger" message={error} /> : null}
        {localError ? <Alert type="danger" message={localError} /> : null}

        <div className="mb-3">
          <label htmlFor="payment-method-type" className="form-label">
            Tipo <span className="text-danger">*</span>
          </label>
          <select
            id="payment-method-type"
            className="form-select"
            value={type}
            onChange={(e) => setType(e.target.value as PaymentMethodType)}
            disabled={submitting}
          >
            <option value={PaymentMethodType.CARD}>Tarjeta (CARD)</option>
            <option value={PaymentMethodType.PSE}>PSE</option>
          </select>
          <div className="form-text">El tipo es único y no se puede editar después.</div>
        </div>
      </form>
    </GenericModal>
  );
}
