import React, { useEffect, useMemo, useState } from "react";
import { FanPaymentMethod, FanPaymentMethodPayload } from "../../models/FanPaymentMethod";
import { PaymentMethod, PaymentMethodType } from "../../models/PaymentMethod";
import GenericModal from "../../components/common/GenericModal";
import GenericButton from "../../components/common/GenericButton";
import Alert from "../../components/common/Alert";

interface FanPaymentMethodFormModalProps {
  visible: boolean;
  item: FanPaymentMethod | null;
  fanId: number | null;
  paymentMethods: PaymentMethod[];
  submitting: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (payload: FanPaymentMethodPayload) => Promise<void>;
}

function typeLabel(type: PaymentMethodType): string {
  return type === PaymentMethodType.CARD ? "Tarjeta (CARD)" : "PSE";
}

export default function FanPaymentMethodFormModal({
  visible,
  item,
  fanId,
  paymentMethods,
  submitting,
  error,
  onClose,
  onSubmit,
}: FanPaymentMethodFormModalProps) {
  const [paymentMethodId, setPaymentMethodId] = useState<string>("");
  const [alias, setAlias] = useState<string>("");
  const [reference, setReference] = useState<string>("");
  const [active, setActive] = useState<boolean>(true);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!visible) return;
    const defaultPmId = item?.paymentMethodId ?? paymentMethods[0]?.id;
    setPaymentMethodId(defaultPmId ? String(defaultPmId) : "");
    setAlias(item?.alias ?? "");
    setReference(item?.reference ?? "");
    setActive(item ? Boolean(item.active) : true);
    setLocalErrors({});
  }, [visible, item, paymentMethods]);

  const selectedType = useMemo(() => {
    const id = Number(paymentMethodId);
    return paymentMethods.find((m) => m.id === id)?.type;
  }, [paymentMethodId, paymentMethods]);

  const validate = (): FanPaymentMethodPayload | null => {
    const errors: Record<string, string> = {};
    if (!fanId || !Number.isInteger(fanId) || fanId <= 0) {
      errors.fanId = "Debes seleccionar un aficionado.";
    }
    const pmId = Number(paymentMethodId);
    if (!paymentMethodId || !Number.isInteger(pmId) || pmId <= 0) {
      errors.paymentMethodId = "Debes seleccionar un método de pago.";
    }
    if (!alias.trim()) {
      errors.alias = "El alias es obligatorio.";
    }
    const ref = reference.trim();
    if (!ref) {
      errors.reference = "La referencia es obligatoria.";
    } else if (selectedType === PaymentMethodType.CARD) {
      if (!/^\d{4}$/.test(ref)) {
        errors.reference = "Para tarjeta, la referencia debe tener exactamente 4 dígitos.";
      }
    } else if (selectedType === PaymentMethodType.PSE) {
      if (ref.length === 0) {
        errors.reference = "Para PSE, la referencia debe indicar el banco.";
      }
    }
    setLocalErrors(errors);
    if (Object.keys(errors).length > 0 || !fanId) return null;
    return {
      fanId,
      paymentMethodId: pmId,
      alias: alias.trim(),
      reference: ref,
      active,
    };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = validate();
    if (!payload) return;
    await onSubmit(payload);
  };

  const referencePlaceholder =
    selectedType === PaymentMethodType.CARD
      ? "Últimos 4 dígitos (ej. 1234)"
      : selectedType === PaymentMethodType.PSE
        ? "Nombre del banco"
        : "Referencia";

  return (
    <GenericModal
      visible={visible}
      title={item ? "Editar medio de pago" : "Registrar medio de pago"}
      onClose={submitting ? () => {} : onClose}
      backdrop={submitting ? "static" : true}
      footer={
        <>
          <GenericButton label="Cancelar" variant="secondary" onClick={onClose} disabled={submitting} />
          <button type="submit" form="fan-payment-method-form" className="btn btn-sports-primary" disabled={submitting}>
            {submitting ? "Guardando..." : "Guardar"}
          </button>
        </>
      }
    >
      <form id="fan-payment-method-form" onSubmit={handleSubmit} noValidate>
        {error ? <Alert type="danger" message={error} /> : null}
        {localErrors.fanId ? <Alert type="danger" message={localErrors.fanId} /> : null}

        <div className="mb-3">
          <label htmlFor="fan-pm-type" className="form-label">
            Método de pago <span className="text-danger">*</span>
          </label>
          <select
            id="fan-pm-type"
            className={`form-select ${localErrors.paymentMethodId ? "is-invalid" : ""}`}
            value={paymentMethodId}
            onChange={(e) => {
              setPaymentMethodId(e.target.value);
              setReference("");
            }}
            disabled={submitting || paymentMethods.length === 0}
          >
            {paymentMethods.length === 0 ? <option value="">No hay métodos en el catálogo</option> : null}
            {paymentMethods.map((m) => (
              <option key={m.id} value={String(m.id)}>
                {typeLabel(m.type)}
              </option>
            ))}
          </select>
          {localErrors.paymentMethodId ? <div className="invalid-feedback">{localErrors.paymentMethodId}</div> : null}
        </div>

        <div className="mb-3">
          <label htmlFor="fan-pm-alias" className="form-label">
            Alias <span className="text-danger">*</span>
          </label>
          <input
            id="fan-pm-alias"
            type="text"
            className={`form-control ${localErrors.alias ? "is-invalid" : ""}`}
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            disabled={submitting}
            placeholder="Ej. Mi tarjeta personal"
            maxLength={100}
          />
          {localErrors.alias ? <div className="invalid-feedback">{localErrors.alias}</div> : null}
        </div>

        <div className="mb-3">
          <label htmlFor="fan-pm-reference" className="form-label">
            Referencia <span className="text-danger">*</span>
          </label>
          <input
            id="fan-pm-reference"
            type="text"
            className={`form-control ${localErrors.reference ? "is-invalid" : ""}`}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            disabled={submitting}
            placeholder={referencePlaceholder}
            maxLength={120}
            inputMode={selectedType === PaymentMethodType.CARD ? "numeric" : "text"}
          />
          <div className="form-text">
            {selectedType === PaymentMethodType.CARD
              ? "Solo últimos 4 dígitos. No ingreses el número completo ni CVV."
              : "Indica el nombre del banco. No ingreses datos sensibles."}
          </div>
          {localErrors.reference ? <div className="invalid-feedback">{localErrors.reference}</div> : null}
        </div>

        <div className="form-check">
          <input
            id="fan-pm-active"
            type="checkbox"
            className="form-check-input"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            disabled={submitting}
          />
          <label htmlFor="fan-pm-active" className="form-check-label">
            Medio de pago activo
          </label>
        </div>
      </form>
    </GenericModal>
  );
}
