import React, { useEffect, useState } from 'react'
import { BetSelection, MyPaymentMethod, PlaceBetPayload } from '../../models/Bet'
import { MatchOdds } from '../../models/MatchOdds'
import GenericModal from '../../components/common/GenericModal'
import GenericButton from '../../components/common/GenericButton'
import FormInput from '../../components/common/FormInput'
import Alert from '../../components/common/Alert'
import {
  estimatePayout,
  formatDateTime,
  formatMoney,
  formatOdds,
  matchLabel,
  SELECTION_LABELS,
} from './betFormat'

interface PlaceBetModalProps {
  odds: MatchOdds | null
  initialSelection: BetSelection
  paymentMethods: MyPaymentMethod[]
  saving: boolean
  error: string | null
  onSubmit: (payload: PlaceBetPayload) => void
  onClose: () => void
}

const oddsFor = (odds: MatchOdds, selection: BetSelection): number | null =>
  selection === 'HOME_WIN'
    ? odds.homeWinOdds
    : selection === 'AWAY_WIN'
      ? odds.awayWinOdds
      : odds.drawOdds

// Formulario para apostar en un partido: selección, valor y método de pago (C4, C5, C7).
export default function PlaceBetModal({
  odds,
  initialSelection,
  paymentMethods,
  saving,
  error,
  onSubmit,
  onClose,
}: PlaceBetModalProps) {
  const [selection, setSelection] = useState<BetSelection>(initialSelection)
  const [amount, setAmount] = useState<string>('')
  const [paymentMethodId, setPaymentMethodId] = useState<string>('')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    setSelection(initialSelection)
    setAmount('')
    setPaymentMethodId(paymentMethods.length > 0 ? String(paymentMethods[0].id) : '')
    setFormError(null)
  }, [odds, initialSelection, paymentMethods])

  if (!odds) return null

  const selectedOdds = oddsFor(odds, selection)
  const numericAmount = Number(amount)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('Ingresa un valor mayor que cero')
      return
    }
    if (!paymentMethodId) {
      setFormError('Selecciona un método de pago')
      return
    }
    setFormError(null)
    onSubmit({
      matchId: odds.matchId,
      selection,
      amount: numericAmount,
      fanPaymentMethodId: Number(paymentMethodId),
    })
  }

  const selections: BetSelection[] =
    odds.drawOdds === null ? ['HOME_WIN', 'AWAY_WIN'] : ['HOME_WIN', 'DRAW', 'AWAY_WIN']

  return (
    <GenericModal
      visible={odds !== null}
      title="Nueva apuesta"
      onClose={onClose}
      footer={
        <>
          <GenericButton label="Cancelar" variant="secondary" onClick={onClose} disabled={saving} />
          <GenericButton
            label={saving ? 'Apostando...' : 'Apostar'}
            className="btn-sports-primary"
            type="button"
            disabled={saving || paymentMethods.length === 0}
            onClick={handleSubmit}
          />
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <p className="mb-1 fw-semibold">{matchLabel(odds.homeTeam?.name, odds.awayTeam?.name)}</p>
        <p className="text-body-secondary small">{formatDateTime(odds.scheduledAt)}</p>

        {error ? <Alert type="danger" message={error} /> : null}
        {formError ? <Alert type="danger" message={formError} /> : null}

        <div className="mb-3">
          <label className="form-label">Selección</label>
          <div className="d-flex gap-2 flex-wrap">
            {selections.map((option) => (
              <button
                key={option}
                type="button"
                className={`btn ${selection === option ? 'btn-sports-primary' : 'btn-sports-outline'}`}
                onClick={() => setSelection(option)}
              >
                {SELECTION_LABELS[option]} · {formatOdds(oddsFor(odds, option))}
              </button>
            ))}
          </div>
        </div>

        <div className="row g-3">
          <div className="col-md-6">
            <FormInput
              label="Valor a apostar"
              name="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Ej. 10000"
              required
            />
          </div>

          <div className="col-md-6 mb-3">
            <label htmlFor="paymentMethod" className="form-label">
              Método de pago <span className="text-danger">*</span>
            </label>
            {paymentMethods.length === 0 ? (
              <div className="alert alert-warning mb-0">
                No tienes métodos de pago activos. Registra uno para poder apostar.
              </div>
            ) : (
              <select
                id="paymentMethod"
                className="form-select"
                value={paymentMethodId}
                onChange={(e) => setPaymentMethodId(e.target.value)}
              >
                {paymentMethods.map((method) => (
                  <option key={method.id} value={method.id}>
                    {method.alias}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="alert alert-light mb-0">
          Cuota {formatOdds(selectedOdds)} · Si ganas recibes{' '}
          <strong>
            {formatMoney(selectedOdds ? estimatePayout(numericAmount || 0, selectedOdds) : 0)}
          </strong>
        </div>
      </form>
    </GenericModal>
  )
}
