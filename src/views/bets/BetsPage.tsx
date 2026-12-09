import React, { useCallback, useEffect, useState } from 'react'
import { CBadge, CCard, CCardBody, CCardHeader, CCol, CRow } from '@coreui/react'
import {
  Bet,
  BetSelection,
  BetStatus,
  MyPaymentMethod,
  PlaceBetPayload,
  UpdateBetPayload,
} from '../../models/Bet'
import { MatchOdds } from '../../models/MatchOdds'
import { IBetService } from '../../services/interfaces/IBetService'
import { serviceContainer } from '../../services/serviceContainer'
import GenericTable, { TableColumn } from '../../components/common/GenericTable'
import GenericButton from '../../components/common/GenericButton'
import ConfirmModal from '../../components/common/ConfirmModal'
import Alert from '../../components/common/Alert'
import PlaceBetModal from './PlaceBetModal'
import EditBetModal from './EditBetModal'
import { openEpaycoCheckoutUrl } from '../ticket-sales/epaycoCheckout'
import {
  errorMessage,
  isForbidden,
  formatDateTime,
  formatMoney,
  formatOdds,
  matchLabel,
  SELECTION_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from './betFormat'

export interface BetsPageProps {
  betService?: IBetService
}

const STATUS_FILTERS: (BetStatus | '')[] = [
  '',
  'AWAITING_PAYMENT',
  'PAYMENT_FAILED',
  'PENDING',
  'WON',
  'LOST',
  'VOID',
  'CANCELLED',
]

// Mientras haya pagos sin confirmar se refresca la lista cada 5 s (el webhook
// de ePayco cambia el estado en el backend).
const PAYMENT_REFRESH_MS = 5000

interface OpenCheckout {
  betId: number
  url: string
  amount: number
}

// HU-GC-11 (aficionado): partidos disponibles para apostar y mis apuestas con su liquidación.
export default function BetsPage({ betService = serviceContainer.betService }: BetsPageProps) {
  const [available, setAvailable] = useState<MatchOdds[] | null>([])
  const [loadingAvailable, setLoadingAvailable] = useState<boolean>(true)
  const [myBets, setMyBets] = useState<Bet[] | null>([])
  const [loadingBets, setLoadingBets] = useState<boolean>(true)
  const [paymentMethods, setPaymentMethods] = useState<MyPaymentMethod[]>([])
  // El usuario tiene el rol de hincha pero no un perfil de aficionado registrado.
  const [noFanProfile, setNoFanProfile] = useState<boolean>(false)
  const [statusFilter, setStatusFilter] = useState<BetStatus | ''>('')

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [betting, setBetting] = useState<MatchOdds | null>(null)
  const [initialSelection, setInitialSelection] = useState<BetSelection>('HOME_WIN')
  const [editing, setEditing] = useState<Bet | null>(null)
  const [cancelling, setCancelling] = useState<Bet | null>(null)
  const [saving, setSaving] = useState<boolean>(false)
  const [modalError, setModalError] = useState<string | null>(null)
  // Último checkout de ePayco: enlace de respaldo si el navegador bloqueó la ventana.
  const [checkout, setCheckout] = useState<OpenCheckout | null>(null)

  const loadAvailable = useCallback(async () => {
    setLoadingAvailable(true)
    try {
      setAvailable(await betService.getAvailableMatches())
    } catch (e) {
      setAvailable(null)
      setError(errorMessage(e, 'No se pudieron cargar los partidos disponibles'))
    } finally {
      setLoadingAvailable(false)
    }
  }, [betService])

  const loadMyBets = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingBets(true)
      try {
        setMyBets(await betService.getMyBets(statusFilter || undefined))
        setNoFanProfile(false)
      } catch (e) {
        if (isForbidden(e)) {
          setNoFanProfile(true)
          setMyBets([])
        } else {
          setMyBets(null)
          setError(errorMessage(e, 'No se pudieron cargar tus apuestas'))
        }
      } finally {
        setLoadingBets(false)
      }
    },
    [betService, statusFilter],
  )

  useEffect(() => {
    loadAvailable()
    betService
      .getMyPaymentMethods()
      .then(setPaymentMethods)
      .catch(() => setPaymentMethods([]))
  }, [betService, loadAvailable])

  useEffect(() => {
    loadMyBets()
  }, [loadMyBets])

  const waitingPayment = (myBets ?? []).some(
    (b) => b.status === 'AWAITING_PAYMENT' || b.pendingAmount !== null,
  )
  useEffect(() => {
    if (!waitingPayment) return
    const timer = window.setInterval(() => loadMyBets(true), PAYMENT_REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [waitingPayment, loadMyBets])

  // Abre el checkout que devolvió el backend. Con la pasarela de pruebas (FAKE)
  // no hay ventana: el pago se confirma con POST /payments/fake/confirm.
  const openCheckout = (bet: Bet): string => {
    const data = bet.checkout
    if (!data) return ''
    if (data.status === 'FAILED' || !data.checkoutUrl) {
      setError('No se pudo iniciar el pago con la pasarela. Usa "Pagar" para intentarlo de nuevo.')
      return ''
    }
    if (data.gateway === 'FAKE') {
      return ` Pasarela de pruebas: confirma el pago con la referencia ${data.reference}.`
    }
    setCheckout({ betId: bet.id, url: data.checkoutUrl, amount: data.amount })
    try {
      openEpaycoCheckoutUrl(data.checkoutUrl, data.reference)
      return ` Completa el pago de ${formatMoney(data.amount)} en la ventana de ePayco.`
    } catch (e) {
      return ` ${errorMessage(e, 'No se pudo abrir ePayco')} Usa el enlace "Abrir pago".`
    }
  }

  const openBet = (odds: MatchOdds, selection: BetSelection) => {
    setModalError(null)
    setInitialSelection(selection)
    setBetting(odds)
  }

  const handlePlace = async (payload: PlaceBetPayload) => {
    setSaving(true)
    setModalError(null)
    try {
      const bet = await betService.placeBet(payload)
      setBetting(null)
      const hint = openCheckout(bet)
      setSuccess(
        `Apuesta #${bet.id} creada. Queda en juego cuando se confirme el pago y te enviamos un correo.${hint}`,
      )
      await loadMyBets()
    } catch (e) {
      setModalError(errorMessage(e, 'No se pudo registrar la apuesta'))
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: number, payload: UpdateBetPayload) => {
    setSaving(true)
    setModalError(null)
    try {
      const bet = await betService.updateBet(id, payload)
      setEditing(null)
      const hint = openCheckout(bet)
      setSuccess(
        bet.pendingAmount !== null
          ? `Apuesta #${id}: el nuevo valor de ${formatMoney(bet.pendingAmount)} se aplica cuando se confirme el pago de la diferencia.${hint}`
          : `Apuesta #${id} modificada.${hint}`,
      )
      await loadMyBets()
    } catch (e) {
      setModalError(errorMessage(e, 'No se pudo modificar la apuesta'))
    } finally {
      setSaving(false)
    }
  }

  const handleRetryPayment = async (id: number) => {
    setSaving(true)
    try {
      const bet = await betService.retryPayment(id)
      setSuccess(`Apuesta #${id}: nuevo pago iniciado.${openCheckout(bet)}`)
      await loadMyBets()
    } catch (e) {
      setError(errorMessage(e, 'No se pudo iniciar el pago'))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async () => {
    if (!cancelling) return
    setSaving(true)
    try {
      const bet = await betService.cancelBet(cancelling.id)
      setSuccess(
        bet.refundedAmount > 0
          ? `Apuesta #${bet.id} cancelada. Quedó registrada una devolución de ${formatMoney(bet.refundedAmount)}.`
          : `Apuesta #${bet.id} cancelada.`,
      )
      await loadMyBets()
    } catch (e) {
      setError(errorMessage(e, 'No se pudo cancelar la apuesta'))
    } finally {
      setSaving(false)
      setCancelling(null)
    }
  }

  const oddsButton = (odds: MatchOdds, selection: BetSelection, value: number | null) =>
    value === null ? (
      <span className="text-body-secondary">—</span>
    ) : (
      <button
        type="button"
        className="btn btn-sm btn-sports-outline"
        disabled={noFanProfile}
        onClick={() => openBet(odds, selection)}
      >
        {formatOdds(value)}
      </button>
    )

  const availableColumns: TableColumn<MatchOdds>[] = [
    { header: 'Partido', render: (o) => matchLabel(o.homeTeam?.name, o.awayTeam?.name) },
    { header: 'Fecha', render: (o) => formatDateTime(o.scheduledAt) },
    { header: 'Local', render: (o) => oddsButton(o, 'HOME_WIN', o.homeWinOdds) },
    { header: 'Empate', render: (o) => oddsButton(o, 'DRAW', o.drawOdds) },
    { header: 'Visitante', render: (o) => oddsButton(o, 'AWAY_WIN', o.awayWinOdds) },
  ]

  const isPending = (bet: Bet) => bet.status === 'PENDING'
  const canChange = (bet: Bet) => bet.status === 'PENDING' || bet.status === 'AWAITING_PAYMENT'
  const canPay = (bet: Bet) => bet.status === 'AWAITING_PAYMENT' || bet.status === 'PAYMENT_FAILED'

  const betColumns: TableColumn<Bet>[] = [
    { header: '#', accessor: 'id' },
    {
      header: 'Partido',
      render: (b) => (
        <>
          <div>{matchLabel(b.match.homeTeamName, b.match.awayTeamName)}</div>
          <small className="text-body-secondary">
            {b.match.homeScore !== null && b.match.awayScore !== null
              ? `Resultado ${b.match.homeScore} - ${b.match.awayScore}`
              : formatDateTime(b.match.scheduledAt)}
          </small>
        </>
      ),
    },
    { header: 'Selección', render: (b) => SELECTION_LABELS[b.selection] },
    { header: 'Cuota', render: (b) => formatOdds(b.odds) },
    {
      header: 'Valor',
      render: (b) => (
        <>
          <div>{formatMoney(b.amount)}</div>
          {b.pendingAmount !== null ? (
            <small className="text-info">
              → {formatMoney(b.pendingAmount)} al pagar la diferencia
            </small>
          ) : null}
        </>
      ),
    },
    { header: 'Método', render: (b) => b.fanPaymentMethod.alias },
    {
      header: 'Estado',
      render: (b) => <CBadge color={STATUS_COLORS[b.status]}>{STATUS_LABELS[b.status]}</CBadge>,
    },
    {
      header: 'Liquidación',
      render: (b) =>
        b.payoutAmount !== null ? (
          <strong>{formatMoney(b.payoutAmount)}</strong>
        ) : isPending(b) ? (
          <small className="text-body-secondary">Posible: {formatMoney(b.potentialPayout)}</small>
        ) : b.refundedAmount > 0 ? null : (
          '—'
        ),
    },
    {
      header: 'Devuelto',
      render: (b) => (b.refundedAmount > 0 ? formatMoney(b.refundedAmount) : '—'),
    },
    {
      header: '',
      render: (b) =>
        canChange(b) || canPay(b) ? (
          <div className="d-flex gap-1">
            {canPay(b) ? (
              <GenericButton
                label="Pagar"
                className="btn-sm btn-sports-primary"
                disabled={saving}
                onClick={() => handleRetryPayment(b.id)}
              />
            ) : null}
            {canChange(b) ? (
              <>
                <GenericButton
                  label="Modificar"
                  className="btn-sm btn-sports-edit"
                  variant="light"
                  onClick={() => {
                    setModalError(null)
                    setEditing(b)
                  }}
                />
                <GenericButton
                  label="Cancelar"
                  className="btn-sm"
                  variant="outline-danger"
                  onClick={() => setCancelling(b)}
                />
              </>
            ) : null}
          </div>
        ) : null,
    },
  ]

  return (
    <>
      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess(null)} /> : null}
      {checkout && waitingPayment ? (
        <div className="alert alert-info d-flex justify-content-between align-items-center">
          <span>
            Pago pendiente de la apuesta #{checkout.betId} por {formatMoney(checkout.amount)}. Si no
            se abrió la ventana de ePayco, ábrela aquí.
          </span>
          <a
            className="btn btn-sm btn-sports-primary"
            href={checkout.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir pago
          </a>
        </div>
      ) : null}
      {noFanProfile ? (
        <div className="alert alert-info">
          Para apostar necesitas un perfil de aficionado registrado. Pide al administrador que te
          registre como aficionado.
        </div>
      ) : null}

      <CRow>
        <CCol xs={12}>
          <CCard className="mb-4">
            <CCardHeader>
              <strong>Partidos disponibles para apostar</strong>
            </CCardHeader>
            <CCardBody>
              <p className="text-body-secondary small">
                Elige la cuota del resultado al que quieres apostar. La cuota queda fija al momento
                de apostar.
              </p>
              <GenericTable
                data={available}
                columns={availableColumns}
                getKey={(o) => o.matchId}
                isLoading={loadingAvailable}
                emptyMessage="No hay partidos abiertos para apostar en este momento"
              />
            </CCardBody>
          </CCard>
        </CCol>

        <CCol xs={12}>
          <CCard className="mb-4">
            <CCardHeader className="d-flex justify-content-between align-items-center">
              <strong>Mis apuestas</strong>
              <select
                className="form-select form-select-sm w-auto"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as BetStatus | '')}
              >
                {STATUS_FILTERS.map((status) => (
                  <option key={status || 'ALL'} value={status}>
                    {status ? STATUS_LABELS[status] : 'Todos los estados'}
                  </option>
                ))}
              </select>
            </CCardHeader>
            <CCardBody>
              <GenericTable
                data={myBets}
                columns={betColumns}
                getKey={(b) => b.id}
                isLoading={loadingBets}
                emptyMessage={
                  noFanProfile
                    ? 'Sin perfil de aficionado no hay apuestas'
                    : 'Aún no tienes apuestas'
                }
              />
            </CCardBody>
          </CCard>
        </CCol>
      </CRow>

      <PlaceBetModal
        odds={betting}
        initialSelection={initialSelection}
        paymentMethods={paymentMethods}
        saving={saving}
        error={modalError}
        onSubmit={handlePlace}
        onClose={() => setBetting(null)}
      />

      <EditBetModal
        bet={editing}
        paymentMethods={paymentMethods}
        saving={saving}
        error={modalError}
        onSubmit={handleUpdate}
        onClose={() => setEditing(null)}
      />

      <ConfirmModal
        visible={cancelling !== null}
        title="Cancelar apuesta"
        message={
          cancelling
            ? `¿Seguro que quieres cancelar la apuesta #${cancelling.id} por ${formatMoney(cancelling.amount)}?`
            : ''
        }
        confirmLabel="Sí, cancelar"
        isLoading={saving}
        onConfirm={handleCancel}
        onCancel={() => setCancelling(null)}
      />
    </>
  )
}
