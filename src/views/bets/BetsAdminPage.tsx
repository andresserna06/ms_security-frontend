import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { CBadge, CCard, CCardBody, CCardHeader, CCol, CRow } from '@coreui/react'
import { Bet } from '../../models/Bet'
import { Match } from '../../models/Match'
import { MatchOdds, MatchOddsPayload } from '../../models/MatchOdds'
import { IBetService } from '../../services/interfaces/IBetService'
import { IMatchService } from '../../services/interfaces/IMatchService'
import { ITeamService } from '../../services/interfaces/ITeamService'
import { serviceContainer } from '../../services/serviceContainer'
import GenericTable, { TableColumn } from '../../components/common/GenericTable'
import GenericButton from '../../components/common/GenericButton'
import ConfirmModal from '../../components/common/ConfirmModal'
import Alert from '../../components/common/Alert'
import MatchOddsForm from './MatchOddsForm'
import {
  errorMessage,
  formatDateTime,
  formatMoney,
  formatOdds,
  matchLabel,
  MATCH_STATUS_LABELS,
  SELECTION_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from './betFormat'

export interface BetsAdminPageProps {
  betService?: IBetService
  matchService?: IMatchService
  teamService?: ITeamService
}

type PendingAction = 'settle' | 'cancelMatch' | null

// HU-GC-11 (administrador deportivo): cuotas, apertura y cierre de apuestas,
// apuestas de un partido, liquidación y cancelación del partido.
export default function BetsAdminPage({
  betService = serviceContainer.betService,
  matchService = serviceContainer.matchService,
  teamService = serviceContainer.teamService,
}: BetsAdminPageProps) {
  const [matches, setMatches] = useState<Match[] | null>([])
  const [teamNames, setTeamNames] = useState<Map<number, string>>(new Map())
  const [oddsByMatch, setOddsByMatch] = useState<Map<number, MatchOdds>>(new Map())
  const [loadingMatches, setLoadingMatches] = useState<boolean>(true)

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [bets, setBets] = useState<Bet[] | null>([])
  const [loadingBets, setLoadingBets] = useState<boolean>(false)

  const [busy, setBusy] = useState<boolean>(false)
  const [pendingAction, setPendingAction] = useState<PendingAction>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadMatches = useCallback(async () => {
    setLoadingMatches(true)
    try {
      const [matchList, teams, odds] = await Promise.all([
        matchService.getAll(),
        teamService.getAll(),
        betService.getAllOdds(),
      ])
      setMatches(
        [...matchList].sort(
          (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
        ),
      )
      setTeamNames(new Map(teams.map((team) => [team.id, team.name])))
      setOddsByMatch(new Map(odds.map((item) => [item.matchId, item])))
    } catch (e) {
      setMatches(null)
      setError(errorMessage(e, 'No se pudieron cargar los partidos'))
    } finally {
      setLoadingMatches(false)
    }
  }, [betService, matchService, teamService])

  const loadBets = useCallback(
    async (matchId: number) => {
      setLoadingBets(true)
      try {
        setBets(await betService.getMatchBets(matchId))
      } catch (e) {
        setBets(null)
        setError(errorMessage(e, 'No se pudieron cargar las apuestas del partido'))
      } finally {
        setLoadingBets(false)
      }
    },
    [betService],
  )

  useEffect(() => {
    loadMatches()
  }, [loadMatches])

  useEffect(() => {
    if (selectedId !== null) loadBets(selectedId)
  }, [selectedId, loadBets])

  const selected = useMemo(
    () => (matches ?? []).find((match) => match.id === selectedId) ?? null,
    [matches, selectedId],
  )
  const selectedOdds = selectedId !== null ? (oddsByMatch.get(selectedId) ?? null) : null

  const teamName = (id: number | null) =>
    id !== null ? (teamNames.get(id) ?? `Equipo #${id}`) : null
  const labelOf = (match: Match) =>
    matchLabel(teamName(match.homeTeamId), teamName(match.awayTeamId))

  const updateOdds = (odds: MatchOdds) =>
    setOddsByMatch((current) => new Map(current).set(odds.matchId, odds))

  // Ejecuta una acción del administrador mostrando el mensaje de éxito o error.
  const run = async (action: () => Promise<string>) => {
    setBusy(true)
    setError(null)
    setSuccess(null)
    try {
      setSuccess(await action())
    } catch (e) {
      setError(errorMessage(e, 'No se pudo completar la operación'))
    } finally {
      setBusy(false)
    }
  }

  const handleSaveOdds = (payload: MatchOddsPayload) =>
    run(async () => {
      updateOdds(await betService.setMatchOdds(selectedId!, payload))
      return 'Cuotas guardadas. Las apuestas ya registradas conservan su cuota.'
    })

  const handleToggleBetting = () =>
    run(async () => {
      const odds = selectedOdds?.bettingOpen
        ? await betService.closeBetting(selectedId!)
        : await betService.openBetting(selectedId!)
      updateOdds(odds)
      return odds.bettingOpen ? 'Apuestas abiertas.' : 'Apuestas cerradas.'
    })

  const handleConfirm = () => {
    const action = pendingAction
    setPendingAction(null)
    if (action === 'settle') {
      run(async () => {
        const result = await betService.settleMatch(selectedId!)
        await loadBets(selectedId!)
        return `Liquidación: ${result.settled} apuestas (${result.won} ganadas, ${result.lost} perdidas, ${result.voided} anuladas). Ya liquidadas antes: ${result.alreadySettled}.`
      })
    } else if (action === 'cancelMatch') {
      run(async () => {
        await matchService.cancel(selectedId!)
        await Promise.all([loadMatches(), loadBets(selectedId!)])
        return 'Partido cancelado. Sus apuestas pendientes quedaron anuladas y se devolvió el valor apostado.'
      })
    }
  }

  const matchColumns: TableColumn<Match>[] = [
    { header: 'Partido', render: (m) => labelOf(m) },
    { header: 'Fecha', render: (m) => formatDateTime(m.scheduledAt) },
    { header: 'Estado', render: (m) => MATCH_STATUS_LABELS[m.status] },
    {
      header: 'Apuestas',
      render: (m) => {
        const odds = oddsByMatch.get(m.id)
        if (!odds) return <span className="text-body-secondary">Sin cuotas</span>
        return odds.acceptingBets ? (
          <CBadge className="badge-sports">Abiertas</CBadge>
        ) : (
          <CBadge color="secondary">Cerradas</CBadge>
        )
      },
    },
  ]

  const betColumns: TableColumn<Bet>[] = [
    { header: '#', accessor: 'id' },
    { header: 'Aficionado', render: (b) => `#${b.fanId}` },
    { header: 'Selección', render: (b) => SELECTION_LABELS[b.selection] },
    { header: 'Cuota', render: (b) => formatOdds(b.odds) },
    { header: 'Valor', render: (b) => formatMoney(b.amount) },
    {
      header: 'Estado',
      render: (b) => <CBadge color={STATUS_COLORS[b.status]}>{STATUS_LABELS[b.status]}</CBadge>,
    },
    { header: 'Pagado / devuelto', render: (b) => formatMoney(b.payoutAmount) },
    { header: 'Fecha', render: (b) => formatDateTime(b.placedAt) },
  ]

  const scheduled = selected?.status === 'SCHEDULED'
  // Igual que el backend: el partido inicia por estado o al llegar su hora.
  const notStarted = scheduled && new Date(selected!.scheduledAt).getTime() > Date.now()
  const canSettle = selected?.status === 'FINISHED' || selected?.status === 'CANCELLED'
  const canCancel = selected?.status === 'SCHEDULED' || selected?.status === 'IN_PROGRESS'

  return (
    <>
      {error ? <Alert type="danger" message={error} onClose={() => setError(null)} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess(null)} /> : null}

      <CRow>
        <CCol lg={5}>
          <CCard className="mb-4">
            <CCardHeader>
              <strong>Partidos</strong>
            </CCardHeader>
            <CCardBody>
              <GenericTable
                data={matches}
                columns={matchColumns}
                getKey={(m) => m.id}
                isLoading={loadingMatches}
                emptyMessage="No hay partidos registrados"
                onRowClick={(m) => {
                  setSuccess(null)
                  setSelectedId(m.id)
                }}
                selectedKey={selectedId}
              />
            </CCardBody>
          </CCard>
        </CCol>

        <CCol lg={7}>
          {selected ? (
            <>
              <CCard className="mb-4">
                <CCardHeader className="d-flex justify-content-between align-items-center">
                  <strong>{labelOf(selected)}</strong>
                  <span className="text-body-secondary small">
                    {MATCH_STATUS_LABELS[selected.status]}
                    {selected.homeScore !== null && selected.awayScore !== null
                      ? ` · ${selected.homeScore} - ${selected.awayScore}`
                      : ''}
                  </span>
                </CCardHeader>
                <CCardBody>
                  <h6>Cuotas</h6>
                  {!scheduled ? (
                    <p className="text-body-secondary small">
                      Las cuotas solo se definen mientras el partido está programado.
                    </p>
                  ) : null}
                  <MatchOddsForm
                    odds={selectedOdds}
                    disabled={!scheduled}
                    saving={busy}
                    onSubmit={handleSaveOdds}
                  />

                  <hr />
                  <div className="d-flex flex-wrap gap-2 align-items-center">
                    {selectedOdds ? (
                      selectedOdds.acceptingBets ? (
                        <GenericButton
                          label="Cerrar apuestas"
                          className="btn-sports-outline"
                          disabled={busy}
                          onClick={handleToggleBetting}
                        />
                      ) : notStarted ? (
                        <GenericButton
                          label="Abrir apuestas"
                          className="btn-sports-primary"
                          disabled={busy}
                          onClick={handleToggleBetting}
                        />
                      ) : (
                        <GenericButton label="Apuestas cerradas" variant="secondary" disabled />
                      )
                    ) : null}
                    <GenericButton
                      label="Liquidar apuestas"
                      className="btn-sports-primary"
                      disabled={busy || !canSettle}
                      onClick={() => setPendingAction('settle')}
                    />
                    <GenericButton
                      label="Cancelar partido"
                      variant="outline-danger"
                      disabled={busy || !canCancel}
                      onClick={() => setPendingAction('cancelMatch')}
                    />
                  </div>
                  {selectedOdds && !notStarted && selected.status !== 'CANCELLED' ? (
                    <p className="text-body-secondary small mt-2 mb-0">
                      Las apuestas se cerraron automáticamente porque el partido ya inició.
                    </p>
                  ) : null}
                  <p className="text-body-secondary small mt-2 mb-0">
                    Las apuestas se liquidan automáticamente al finalizar el partido y se anulan al
                    cancelarlo. Usa "Liquidar apuestas" solo para reintentar si algo falló.
                  </p>
                </CCardBody>
              </CCard>

              <CCard className="mb-4">
                <CCardHeader>
                  <strong>Apuestas del partido</strong>
                </CCardHeader>
                <CCardBody>
                  <GenericTable
                    data={bets}
                    columns={betColumns}
                    getKey={(b) => b.id}
                    isLoading={loadingBets}
                    emptyMessage="Este partido aún no tiene apuestas"
                  />
                </CCardBody>
              </CCard>
            </>
          ) : (
            <div className="alert alert-info">
              Selecciona un partido para gestionar sus apuestas.
            </div>
          )}
        </CCol>
      </CRow>

      <ConfirmModal
        visible={pendingAction !== null}
        title={pendingAction === 'settle' ? 'Liquidar apuestas' : 'Cancelar partido'}
        message={
          pendingAction === 'settle'
            ? 'Se compararán las apuestas pendientes con el resultado oficial. Cada apuesta se liquida una sola vez.'
            : 'El partido quedará cancelado y todas sus apuestas pendientes se anularán devolviendo el valor apostado. Esta acción no se puede deshacer.'
        }
        confirmLabel={pendingAction === 'settle' ? 'Liquidar' : 'Cancelar partido'}
        isLoading={busy}
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </>
  )
}
