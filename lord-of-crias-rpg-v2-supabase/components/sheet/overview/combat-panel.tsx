'use client'

import { Footprints, Minus, Plus, ShieldHalf } from 'lucide-react'
import { METERS_PER_SQUARE, defenseTotal, formatMeters, modifier, signed, squaresFromMeters } from '@/lib/rpg/rules'
import type { Character, CharacterUpdater } from '@/lib/rpg/types'
import { IconButton, Panel, SectionTitle, Stepper } from '../primitives'

type DefenseKey = keyof Character['defense']

const DEFENSE_FIELDS: { key: DefenseKey; label: string }[] = [
  { key: 'armor', label: 'Armadura' },
  { key: 'shield', label: 'Escudo' },
  { key: 'other', label: 'Outros' },
]

export function CombatPanel({ character, update }: { character: Character; update: CharacterUpdater }) {
  const dexMod = modifier(character.attributes.des)
  const total = defenseTotal(dexMod, character.defense)
  const squares = squaresFromMeters(character.speed)

  const setDefense = (key: DefenseKey, value: number) => update('defense', (prev) => ({ ...prev, [key]: value }))
  const setSpeed = (meters: number) => update('speed', Math.max(0, Math.round(meters * 10) / 10))

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <Panel>
        <SectionTitle icon={<ShieldHalf className="size-5" aria-hidden />}>Defesa</SectionTitle>
        <div className="flex items-center gap-4">
          <div className="hex-clip aspect-[0.88] w-20 shrink-0 bg-gradient-to-b from-[#f1d999] via-primary to-[#6b5022] p-[2px]">
            <div className="hex-clip flex size-full items-center justify-center bg-gradient-to-b from-[#211d18] to-card">
              <span className="font-serif text-4xl font-bold leading-none">
                <span className="gold-text" aria-label={`Defesa total ${total}`}>
                  {total}
                </span>
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1 text-sm leading-relaxed text-muted-foreground">
            <span>
              10 <span className="text-foreground/70">base</span>
            </span>
            <span>
              {signed(dexMod)} <span className="text-foreground/70">mod. DES</span>
            </span>
            {DEFENSE_FIELDS.map((f) =>
              character.defense[f.key] !== 0 ? (
                <span key={f.key}>
                  {signed(character.defense[f.key])} <span className="text-foreground/70">{f.label.toLowerCase()}</span>
                </span>
              ) : null,
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t border-primary/20 pt-4">
          {DEFENSE_FIELDS.map((f) => (
            <div key={f.key} className="flex items-center justify-between gap-3">
              <span className="font-serif text-sm tracking-wide text-foreground/85">{f.label}</span>
              <Stepper
                label={`Bônus de ${f.label.toLowerCase()}`}
                value={character.defense[f.key]}
                min={-20}
                max={30}
                onChange={(n) => setDefense(f.key, n)}
              />
            </div>
          ))}
          <p className="pt-1 text-xs text-muted-foreground">{'Defesa = 10 + mod. DES + armadura + escudo + outros'}</p>
        </div>
      </Panel>

      <Panel>
        <SectionTitle icon={<Footprints className="size-5" aria-hidden />}>Deslocamento</SectionTitle>
        <div className="flex items-end justify-center gap-6">
          <div className="flex flex-col items-center">
            <span className="font-serif text-4xl font-bold leading-none">
              <span className="gold-text">{formatMeters(character.speed)}</span>
            </span>
            <span className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">metros</span>
          </div>
          <span aria-hidden className="pb-5 text-primary/50">
            =
          </span>
          <div className="flex flex-col items-center">
            <span className="font-serif text-4xl font-bold leading-none text-foreground">
              {squares.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
            </span>
            <span className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
              {squares === 1 ? 'quadrado' : 'quadrados'}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-primary/20 pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-serif text-sm tracking-wide text-foreground/85">Metros</span>
            <div className="inline-flex items-center rounded-md border border-primary/30 bg-background/60">
              <IconButton
                label="Diminuir deslocamento em 1,5 metro"
                onClick={() => setSpeed(character.speed - METERS_PER_SQUARE)}
                disabled={character.speed <= 0}
              >
                <Minus className="size-3.5" />
              </IconButton>
              <input
                aria-label="Deslocamento em metros"
                type="number"
                inputMode="decimal"
                step={METERS_PER_SQUARE}
                min={0}
                value={character.speed}
                onChange={(e) => setSpeed(Number(e.target.value) || 0)}
                className="w-14 bg-transparent text-center text-sm font-semibold tabular-nums text-foreground focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
              <IconButton
                label="Aumentar deslocamento em 1,5 metro"
                onClick={() => setSpeed(character.speed + METERS_PER_SQUARE)}
              >
                <Plus className="size-3.5" />
              </IconButton>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{'Cada 1,5 m = 1 quadrado'}</p>
        </div>
      </Panel>
    </div>
  )
}
