import React, { useCallback, useEffect, useState } from "react";
import CIcon from "@coreui/icons-react";
import { cilPlus, cilReload } from "@coreui/icons";
import { Fan } from "../../models/Fan";
import { FanPaymentMethod, FanPaymentMethodPayload } from "../../models/FanPaymentMethod";
import { PaymentMethod } from "../../models/PaymentMethod";
import { serviceContainer } from "../../services/serviceContainer";
import Alert from "../../components/common/Alert";
import ConfirmModal from "../../components/common/ConfirmModal";
import Loader from "../../components/common/Loader";
import FanPaymentMethodsTable from "./FanPaymentMethodsTable";
import FanPaymentMethodFormModal from "./FanPaymentMethodFormModal";

export default function FanPaymentMethodsPage() {
  const { authService, fanService, paymentMethodService, fanPaymentMethodService } = serviceContainer;

  const [fan, setFan] = useState<Fan | null>(null);
  const [fanResolved, setFanResolved] = useState<boolean>(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [items, setItems] = useState<FanPaymentMethod[] | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [loadingItems, setLoadingItems] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<FanPaymentMethod | null>(null);
  const [itemToDelete, setItemToDelete] = useState<FanPaymentMethod | null>(null);

  const fanDisplayName = authService.getUserName()?.trim() || "Aficionado";

  const loadFanAndCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const userId = authService.getUserId();
      if (!userId) {
        setFan(null);
        setFanResolved(true);
        setError("No se pudo identificar el aficionado.");
        return;
      }
      const [fanData, methodsData] = await Promise.all([
        fanService.getByUserId(userId),
        paymentMethodService.getAll(),
      ]);
      setFan(fanData);
      setFanResolved(true);
      setPaymentMethods(Array.isArray(methodsData) ? methodsData : []);
      if (!fanData) {
        setError("No se pudo identificar el aficionado.");
      }
    } catch (err: any) {
      setFan(null);
      setFanResolved(true);
      setPaymentMethods([]);
      setError(err?.message || "No fue posible cargar los medios de pago.");
    } finally {
      setLoading(false);
    }
  }, [authService, fanService, paymentMethodService]);

  const loadItems = useCallback(async () => {
    if (!fan?.id) {
      setItems([]);
      return;
    }
    setLoadingItems(true);
    setError(null);
    try {
      const data = await fanPaymentMethodService.getByFan(fan.id);
      setItems(data);
    } catch (err: any) {
      setItems(null);
      setError(err?.message || "No fue posible obtener los medios de pago del aficionado.");
    } finally {
      setLoadingItems(false);
    }
  }, [fanPaymentMethodService, fan?.id]);

  useEffect(() => {
    void loadFanAndCatalog();
  }, [loadFanAndCatalog]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const openCreate = () => {
    setEditingItem(null);
    setFormError(null);
    setSuccess(null);
    setShowForm(true);
  };

  const openEdit = (item: FanPaymentMethod) => {
    setEditingItem(item);
    setFormError(null);
    setSuccess(null);
    setShowForm(true);
  };

  const handleSubmit = async (payload: FanPaymentMethodPayload) => {
    if (!fan?.id) return;
    setSubmitting(true);
    setFormError(null);
    setSuccess(null);
    try {
      const normalizedPayload: FanPaymentMethodPayload = { ...payload, fanId: fan.id };
      if (editingItem) {
        await fanPaymentMethodService.update(editingItem.id, normalizedPayload);
        setSuccess("Medio de pago actualizado correctamente.");
      } else {
        await fanPaymentMethodService.create(normalizedPayload);
        setSuccess("Medio de pago registrado correctamente.");
      }
      setShowForm(false);
      setEditingItem(null);
      await loadItems();
    } catch (err: any) {
      setFormError(err?.message || "No fue posible guardar el medio de pago.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: FanPaymentMethod) => {
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      if (item.active) {
        await fanPaymentMethodService.deactivate(item.id);
        setSuccess(`Medio de pago "${item.alias}" desactivado correctamente.`);
      } else {
        await fanPaymentMethodService.update(item.id, {
          fanId: item.fanId,
          paymentMethodId: item.paymentMethodId,
          alias: item.alias,
          reference: item.reference,
          active: true,
        });
        setSuccess(`Medio de pago "${item.alias}" activado correctamente.`);
      }
      await loadItems();
    } catch (err: any) {
      setError(err?.message || "No fue posible cambiar el estado del medio de pago.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await fanPaymentMethodService.remove(itemToDelete.id);
      setSuccess(`Medio de pago "${itemToDelete.alias}" eliminado correctamente.`);
      setItemToDelete(null);
      await loadItems();
    } catch (err: any) {
      setError(err?.message || "No fue posible eliminar el medio de pago.");
      setItemToDelete(null);
    } finally {
      setActionLoading(false);
    }
  };

  const fanMissing = fanResolved && !fan;

  if (loading) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando medios de pago..." />
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Mis medios de pago</h2>
          <p className="text-body-secondary mb-0 small">Gestiona tus medios de pago registrados.</p>
        </div>
        <button
          type="button"
          className="btn btn-sports-primary d-inline-flex align-items-center gap-2"
          onClick={openCreate}
          disabled={!fan || paymentMethods.length === 0}
        >
          <CIcon icon={cilPlus} size="sm" />
          <span>Nuevo medio</span>
        </button>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess(null)} /> : null}
      {fanMissing ? <Alert type="warning" message="No se encontró un perfil de aficionado para tu usuario." /> : null}

      <div className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-6">
              <div className="text-body-secondary small mb-1">Aficionado</div>
              <div className="fw-semibold">
                {fan ? fanDisplayName : "No identificado"}
              </div>
            </div>
            <div className="col-md-4">
              <div className="text-body-secondary small mb-1">Catálogo disponible</div>
              <div className="fw-semibold">{paymentMethods.length} tipo(s)</div>
            </div>
            <div className="col-md-2 d-grid">
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-2"
                onClick={() => void loadItems()}
                disabled={!fan || loadingItems}
              >
                <CIcon icon={cilReload} size="sm" />
                <span>Actualizar</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Mis medios de pago</span>
          <span className="badge rounded-pill badge-sports">{(items ?? []).length} resultado(s)</span>
        </div>
        <div className="card-body">
          <FanPaymentMethodsTable
            items={items}
            paymentMethods={paymentMethods}
            isLoading={loadingItems}
            errorMessage={error || undefined}
            onEdit={openEdit}
            onToggleStatus={handleToggleStatus}
            onDelete={(item) => setItemToDelete(item)}
          />
          <div className="mt-3">
            <Alert
              type="info"
              message="No se almacenan datos sensibles. Tarjeta: solo últimos 4 dígitos. PSE: nombre del banco. No se elimina un medio con operaciones asociadas."
            />
          </div>
        </div>
      </div>

      <FanPaymentMethodFormModal
        visible={showForm}
        item={editingItem}
        fanId={fan?.id ?? null}
        paymentMethods={paymentMethods}
        submitting={submitting}
        error={formError}
        onClose={() => {
          if (!submitting) {
            setShowForm(false);
            setEditingItem(null);
            setFormError(null);
          }
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmModal
        visible={Boolean(itemToDelete)}
        title="Eliminar medio de pago"
        message={
          itemToDelete ? (
            <p className="mb-0">
              ¿Deseas eliminar el medio <strong>{itemToDelete.alias}</strong>? Esta acción no se puede deshacer.
            </p>
          ) : null
        }
        confirmLabel="Eliminar"
        isLoading={actionLoading}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!actionLoading) setItemToDelete(null);
        }}
      />
    </div>
  );
}
