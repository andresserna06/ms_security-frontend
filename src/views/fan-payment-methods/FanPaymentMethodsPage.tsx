import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  const { fanService, paymentMethodService, fanPaymentMethodService } = serviceContainer;

  const [fans, setFans] = useState<Fan[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [items, setItems] = useState<FanPaymentMethod[] | null>(null);
  const [selectedFanId, setSelectedFanId] = useState<string>("");

  const [loadingFans, setLoadingFans] = useState<boolean>(true);
  const [loadingItems, setLoadingItems] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<FanPaymentMethod | null>(null);
  const [itemToDelete, setItemToDelete] = useState<FanPaymentMethod | null>(null);

  const selectedFan = useMemo(
    () => fans.find((f) => String(f.id) === selectedFanId) ?? null,
    [fans, selectedFanId],
  );

  const loadFans = useCallback(async () => {
    setLoadingFans(true);
    try {
      const [fansData, methodsData] = await Promise.all([fanService.getAll(), paymentMethodService.getAll()]);
      setFans(fansData);
      setPaymentMethods(methodsData);
      setSelectedFanId((current) => {
        if (current && fansData.some((f) => String(f.id) === current)) return current;
        return fansData.length > 0 ? String(fansData[0].id) : "";
      });
    } catch (err: any) {
      setError(err?.message || "No fue posible cargar los aficionados.");
      setFans([]);
      setPaymentMethods([]);
    } finally {
      setLoadingFans(false);
    }
  }, [fanService, paymentMethodService]);

  const loadItems = useCallback(async () => {
    if (!selectedFanId) {
      setItems([]);
      return;
    }
    setLoadingItems(true);
    setError(null);
    try {
      const data = await fanPaymentMethodService.getByFan(Number(selectedFanId));
      setItems(data);
    } catch (err: any) {
      setItems(null);
      setError(err?.message || "No fue posible obtener los medios de pago del aficionado.");
    } finally {
      setLoadingItems(false);
    }
  }, [fanPaymentMethodService, selectedFanId]);

  useEffect(() => {
    void loadFans();
  }, [loadFans]);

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
    setSubmitting(true);
    setFormError(null);
    setSuccess(null);
    try {
      if (editingItem) {
        await fanPaymentMethodService.update(editingItem.id, payload);
        setSuccess("Medio de pago actualizado correctamente.");
      } else {
        await fanPaymentMethodService.create(payload);
        setSuccess("Medio de pago registrado correctamente.");
      }
      setShowForm(false);
      setEditingItem(null);
      setSelectedFanId(String(payload.fanId));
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

  if (loadingFans) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando aficionados..." />
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 className="mb-0 fw-bold">Medios de pago</h2>
          <p className="text-body-secondary mb-0 small">Gestiona los medios de pago registrados por aficionado.</p>
        </div>
        <button
          type="button"
          className="btn btn-sports-primary d-inline-flex align-items-center gap-2"
          onClick={openCreate}
          disabled={!selectedFanId || paymentMethods.length === 0}
        >
          <CIcon icon={cilPlus} size="sm" />
          <span>Nuevo medio</span>
        </button>
      </div>

      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess(null)} /> : null}

      <div className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-6">
              <label htmlFor="fan-pm-fan" className="form-label small mb-1">
                Aficionado
              </label>
              <select
                id="fan-pm-fan"
                className="form-select"
                value={selectedFanId}
                onChange={(e) => {
                  setSelectedFanId(e.target.value);
                  setSuccess(null);
                }}
                disabled={fans.length === 0}
              >
                {fans.length === 0 ? <option value="">No hay aficionados registrados</option> : null}
                {fans.map((fan) => (
                  <option key={fan.id} value={String(fan.id)}>
                    Aficionado #{fan.id} (usuario {fan.userId}){fan.active === false ? " [Inactivo]" : ""}
                  </option>
                ))}
              </select>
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
                disabled={!selectedFanId || loadingItems}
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
          <span className="fw-semibold">
            {selectedFan ? `Medios de aficionado #${selectedFan.id}` : "Medios de pago"}
          </span>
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
              message="No se almacenan datos sensibles. Tarjeta: solo últimos 4 dígitos. PSE: nombre del banco. No se elimina un medio con apuestas asociadas."
            />
          </div>
        </div>
      </div>

      <FanPaymentMethodFormModal
        visible={showForm}
        item={editingItem}
        fanId={selectedFanId ? Number(selectedFanId) : null}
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
