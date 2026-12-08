import React, { useEffect, useState } from 'react'
import { MatchOdds, MatchOddsPayload } from '../../models/MatchOdds'
import FormInput from '../../components/common/FormInput'
import GenericButton from '../../components/common/GenericButton'

interface MatchOddsFormProps {
  odds: MatchOdds | null
  disabled: boolean
  saving: boolean
  onSubmit: (payload: MatchOddsPayload) => void
}

const parseOdds = (value: string): number | null => {
  const number = Number(value)
  return value.trim() !== '' && Number.isFinite(number) ? number : null
}

// Cuotas decimales del partido (> 1). La de empate es opcional: vacía = no se acepta empate.
export default function MatchOddsForm({ odds, disabled, saving, onSubmit }: MatchOddsFormProps) {
  const [home, setHome] = useState<string>('')
  const [draw, setDraw] = useState<string>('')
  const [away, setAway] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setHome(odds ? String(odds.homeWinOdds) : '')
    setDraw(odds && odds.drawOdds !== null ? String(odds.drawOdds) : '')
    setAway(odds ? String(odds.awayWinOdds) : '')
    setError(null)
  }, [odds])

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const homeWinOdds = parseOdds(home)
    const awayWinOdds = parseOdds(away)
    const drawOdds = draw.trim() === '' ? null : parseOdds(draw)
    const invalid = (value: number | null) => value === null || value <= 1
    if (invalid(homeWinOdds) || invalid(awayWinOdds) || (draw.trim() !== '' && invalid(drawOdds))) {
      setError('Las cuotas deben ser números mayores que 1')
      return
    }
    setError(null)
    onSubmit({ homeWinOdds: homeWinOdds!, drawOdds, awayWinOdds: awayWinOdds! })
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="row g-2">
        <div className="col-4">
          <FormInput
            label="Local"
            name="homeWinOdds"
            type="number"
            value={home}
            onChange={(e) => setHome(e.target.value)}
            required
          />
        </div>
        <div className="col-4">
          <FormInput
            label="Empate"
            name="drawOdds"
            type="number"
            value={draw}
            onChange={(e) => setDraw(e.target.value)}
            placeholder="Opcional"
          />
        </div>
        <div className="col-4">
          <FormInput
            label="Visitante"
            name="awayWinOdds"
            type="number"
            value={away}
            onChange={(e) => setAway(e.target.value)}
            required
          />
        </div>
      </div>
      {error ? <div className="text-danger small mb-2">{error}</div> : null}
      <GenericButton
        label={saving ? 'Guardando...' : odds ? 'Actualizar cuotas' : 'Definir cuotas'}
        type="submit"
        className="btn-sports-primary btn-sm"
        disabled={disabled || saving}
      />
    </form>
  )
}
