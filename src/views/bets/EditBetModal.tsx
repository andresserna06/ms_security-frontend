import React, { useEffect, useState } from 'react'
import { Bet, MyPaymentMethod, UpdateBetPayload } from '../../models/Bet'
import GenericModal from '../../components/common/GenericModal'
import GenericButton from '../../components/common/GenericButton'
import FormInput from '../../components/common/FormInput'
import Alert from '../../components/common/Alert'
import { estimatePayout, formatMoney, formatOdds, matchLabel, SELECTION_LABELS } from './betFormat'

interface EditBetModalProps {
  bet: Bet | null
  paymentMethods: MyPaymentMethod[]
  saving: boolean
  error: string | null
  onSubmit: (id: number, payload: UpdateBetPayload) => void
  onClose: () => void
}

// Antes del inicio del partido solo se cambian el valor y el método de pago;
// la selección y la cuota quedan fijas (C11, C14). En una apuesta pagada, subir
// el valor cobra la diferencia con ePayco y bajarlo registra la devolución.
export default function EditBetModal({
  bet,
  paymentMethods,
  saving,
  error,
  onSubmit,
  onClose,
}: EditBetModalProps) {
  const [amount, setAmount] = useState<string>('')
  const [paymentMethodId, setPaymentMethodId] = useState<string>('')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (bet) {
      setAmount(String(bet.amount))
      setPaymentMethodId(String(bet.fanPaymentMethod.id))
      setFormError(null)
    }
  }, [bet])

  if (!bet) return null

  const numericAmount = Number(amount)
  // El método actual puede estar inactivo: se muestra para no perderlo de vista.
  const currentMissing = !paymentMethods.some((m) => m.id === bet.fanPaymentMethod.id)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('Ingresa un valor mayor que cero')
      return
    }
    const payload: UpdateBetPayload = {}
    if (numericAmount !== bet.amount) payload.amount = numericAmount
    if (Number(paymentMethodId) !== bet.fanPaymentMethod.id)
      payload.fanPaymentMethodId = Number(paymentMethodId)
    if (Object.keys(payload).length === 0) {
      onClose()
      return
    }
    onSubmit(bet.id, payload)
  }

  return (
    <GenericModal
      visible={bet !== null}
      title={`Modificar apuesta #${bet.id}`}
      onClose={onClose}
      footer={
        <>
          <GenericButton label="Cancelar" variant="secondary" onClick={onClose} disabled={saving} />
          <GenericButton
            label={saving ? 'Guardando...' : 'Guardar'}
            className="btn-sports-primary"
            type="button"
            disabled={saving}
            onClick={handleSubmit}
          />
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <p className="mb-1 fw-semibold">
          {matchLabel(bet.match.homeTeamName, bet.match.awayTeamName)}
        </p>
        <p className="text-body-secondary small">
          {SELECTION_LABELS[bet.selection]} · cuota {formatOdds(bet.odds)}
        </p>
        {error ? <Alert type="danger" message={error} /> : null}
        {formError ? <Alert type="danger" message={formError} /> : null}
        {bet.paidAt ? (
          <div className="alert alert-info small">
            Ya pagaste {formatMoney(bet.amount)}. Si subes el valor pagas solo la diferencia en
            ePayco con el método elegido; si lo bajas, la diferencia queda registrada como
            devolución. El método de pago solo cambia al subir el valor.
          </div>
        ) : null}

        <FormInput
          label="Valor a apostar"
          name="editAmount"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <div className="mb-3">
          <label htmlFor="editPaymentMethod" className="form-label">
            Método de pago
          </label>
          <select
            id="editPaymentMethod"
            className="form-select"
            value={paymentMethodId}
            onChange={(e) => setPaymentMethodId(e.target.value)}
          >
            {currentMissing ? (
              <option value={bet.fanPaymentMethod.id}>
                {bet.fanPaymentMethod.alias} (inactivo)
              </option>
            ) : null}
            {paymentMethods.map((method) => (
              <option key={method.id} value={method.id}>
                {method.alias}
              </option>
            ))}
          </select>
        </div>

        <div className="alert alert-light mb-0">
          Si ganas recibes{' '}
          <strong>{formatMoney(estimatePayout(numericAmount || 0, bet.odds))}</strong>
        </div>
      </form>
    </GenericModal>
  )
}
