import React, { useCallback, useEffect, useState } from "react";
import CIcon from "@coreui/icons-react";
import { cilPlus, cilReload } from "@coreui/icons";
import { PaymentMethod, PaymentMethodPayload } from "../../models/PaymentMethod";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import ConfirmModal from "../../components/common/ConfirmModal";
import Loader from "../../components/common/Loader";
import PaymentMethodsTable from "./PaymentMethodsTable";
import PaymentMethodFormModal from "./PaymentMethodFormModal";

export default function PaymentMethodsPage() {
  const { paymentMethodService } = serviceContainer;

  const [methods, setMethods] = useState<PaymentMethod[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState<boolean>(false);
  const [methodToDelete, setMethodToDelete] = useState<PaymentMethod | null>(null);

  const loadMethods = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await paymentMethodService.getAll();
      setMethods(data);
    } catch (err: any) {
      setMethods(null);
      setError(err?.message || "No fue posible obtener los métodos de pago.");
    } finally {
      setLoading(false);
    }
  }, [paymentMethodService]);

  useEffect(() => {
    void loadMethods();
  }, [loadMethods]);

  const handleCreate = async (payload: PaymentMethodPayload) => {
    setSubmitting(true);
    setFormError(null);
    setSuccess(null);
    try {
      await paymentMethodService.create(payload);
      setSuccess(`Método de pago ${payload.type} registrado correctamente.`);
      setShowForm(false);
      await loadMethods();
    } catch (err: any) {
      setFormError(err?.message || "No fue posible registrar el método de pago.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!methodToDelete) return;
    setDeleting(true);
    setError(null);
    setSuccess(null);
    try {
      await paymentMethodService.remove(methodToDelete.id);
      setSuccess(`Método de pago ${methodToDelete.type} eliminado correctamente.`);
      setMethodToDelete(null);
      await loadMethods();
    } catch (err: any) {
      setError(err?.message || "No fue posible eliminar el método de pago.");
      setMethodToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando métodos de pago..." />
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Métodos de pago</h2>
          <p className="text-body-secondary mb-0 small">Catálogo de tipos disponibles (CARD / PSE).</p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
            onClick={() => void loadMethods()}
            disabled={loading}
          >
            <CIcon icon={cilReload} size="sm" />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn-sports-primary d-inline-flex align-items-center gap-2"
            onClick={() => {
              setFormError(null);
              setShowForm(true);
            }}
          >
            <CIcon icon={cilPlus} size="sm" />
            <span>Nuevo método</span>
          </button>
        </div>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess(null)} /> : null}

      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Catálogo</span>
          <span className="badge rounded-pill badge-sports">{(methods ?? []).length} resultado(s)</span>
        </div>
        <div className="card-body">
          <PaymentMethodsTable
            methods={methods}
            isLoading={loading}
            errorMessage={error || undefined}
            onDelete={(m) => setMethodToDelete(m)}
          />
          <div className="mt-3">
            <Alert
              type="info"
              message="El tipo es único y no editable. Si un método está en uso por aficionados, no podrá eliminarse."
            />
          </div>
        </div>
      </div>

      <PaymentMethodFormModal
        visible={showForm}
        submitting={submitting}
        error={formError}
        onClose={() => {
          if (!submitting) {
            setShowForm(false);
            setFormError(null);
          }
        }}
        onSubmit={handleCreate}
      />

      <ConfirmModal
        visible={Boolean(methodToDelete)}
        title="Eliminar método de pago"
        message={
          methodToDelete ? (
            <p className="mb-0">
              ¿Deseas eliminar el método <strong>{methodToDelete.type}</strong>? Esta acción no se puede deshacer.
            </p>
          ) : null
        }
        confirmLabel="Eliminar"
        isLoading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setMethodToDelete(null);
        }}
      />
    </div>
  );
}
