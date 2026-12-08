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

const STATUS_FILTERS: (BetStatus | '')[] = ['', 'PENDING', 'WON', 'LOST', 'VOID', 'CANCELLED']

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

  const loadMyBets = useCallback(async () => {
    setLoadingBets(true)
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
  }, [betService, statusFilter])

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
      setSuccess(`Apuesta #${bet.id} registrada. Te enviamos un correo con el detalle.`)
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
      await betService.updateBet(id, payload)
      setEditing(null)
      setSuccess(`Apuesta #${id} modificada.`)
      await loadMyBets()
    } catch (e) {
      setModalError(errorMessage(e, 'No se pudo modificar la apuesta'))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async () => {
    if (!cancelling) return
    setSaving(true)
    try {
      await betService.cancelBet(cancelling.id)
      setSuccess(`Apuesta #${cancelling.id} cancelada.`)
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
    { header: 'Valor', render: (b) => formatMoney(b.amount) },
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
        ) : (
          '—'
        ),
    },
    {
      header: '',
      render: (b) =>
        isPending(b) ? (
          <div className="d-flex gap-1">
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
          </div>
        ) : null,
    },
  ]

  return (
    <>
      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess(null)} /> : null}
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
