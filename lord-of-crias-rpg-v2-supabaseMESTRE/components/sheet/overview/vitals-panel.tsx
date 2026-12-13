'use client'

import { Dices, Flame, Heart, Minus, Plus, RotateCcw, Skull, Sparkle } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Character, CharacterUpdater } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'
import { GoldButton, IconButton, Modal, Panel, SectionTitle } from '../primitives'

export function VitalsPanel({ character, update }: { character: Character; update: CharacterUpdater }) {
  return (
    <Panel className="flex h-full flex-col gap-6">
      <SectionTitle icon={<Heart className="size-5" aria-hidden />}>Status Vitais</SectionTitle>
      <VitalBar
        label="Pontos de Vida"
        abbr="PV"
        icon={<Heart className="size-4" aria-hidden />}
        value={character.hp}
        onChange={(hp) => update('hp', hp)}
        fill="bg-gradient-to-r from-[#5c0d13] via-blood to-[#e0414b]"
        glow="shadow-[0_0_18px_rgb(179_32_42/0.6)]"
        tone="text-[#e0414b]"
      />
      <DeathSaves character={character} update={update} />
      <VitalBar
        label="Pontos de Determinação"
        abbr="PD"
        icon={<Flame className="size-4" aria-hidden />}
        value={character.pd}
        onChange={(pd) => update('pd', pd)}
        fill="bg-gradient-to-r from-[#1b3a5c] via-mystic to-[#e0a94a]"
        glow="shadow-[0_0_18px_rgb(62_127_193/0.55)]"
        tone="text-[#7fb2e5]"
      />
    </Panel>
  )
}

function VitalBar({
  label,
  abbr,
  icon,
  value,
  onChange,
  fill,
  glow,
  tone,
}: {
  label: string
  abbr: string
  icon: ReactNode
  value: { current: number; max: number }
  onChange: (v: { current: number; max: number }) => void
  fill: string
  glow: string
  tone: string
}) {
  const pct = value.max > 0 ? Math.min(100, (value.current / value.max) * 100) : 0
  const setCurrent = (n: number) => onChange({ ...value, current: Math.max(0, Math.min(value.max, n)) })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className={cn('flex items-center gap-1.5 font-serif text-sm font-semibold tracking-wide', tone)}>
          {icon}
          {label}
        </span>
        <span className="font-serif text-xs text-muted-foreground">{abbr}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Diminuir ${abbr}`}
          onClick={() => setCurrent(value.current - 1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-background text-foreground transition active:scale-95 hover:border-primary hover:text-primary"
        >
          <Minus className="size-5" />
        </button>
        <div
          role="meter"
          aria-label={label}
          aria-valuenow={value.current}
          aria-valuemin={0}
          aria-valuemax={value.max}
          className="relative h-11 flex-1 overflow-hidden rounded-md border border-primary/40 bg-background shadow-[inset_0_2px_8px_rgb(0_0_0/0.8)]"
        >
          <div className={cn('h-full transition-[width] duration-300', fill, glow)} style={{ width: `${pct}%` }} />
          <div aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[rgb(255_255_255/0.14)] to-transparent" />
          <div className="absolute inset-0 flex items-center justify-center gap-1 font-sans text-lg font-bold tabular-nums text-foreground [text-shadow:0_1px_3px_rgb(0_0_0/0.9)]">
            <input
              aria-label={`${abbr} atual`}
              type="number"
              value={value.current}
              onChange={(e) => setCurrent(Number(e.target.value) || 0)}
              className="w-14 bg-transparent text-right focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-muted-foreground">/</span>
            <input
              aria-label={`${abbr} máximo`}
              type="number"
              value={value.max}
              onChange={(e) => {
                const max = Math.max(0, Number(e.target.value) || 0)
                onChange({ max, current: Math.min(value.current, max) })
              }}
              className="w-14 bg-transparent text-left focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
        </div>
        <button
          type="button"
          aria-label={`Aumentar ${abbr}`}
          onClick={() => setCurrent(value.current + 1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-background text-foreground transition active:scale-95 hover:border-primary hover:text-primary"
        >
          <Plus className="size-5" />
        </button>
      </div>
    </div>
  )
}

function DeathSaves({ character, update }: { character: Character; update: CharacterUpdater }) {
  const [rulesOpen, setRulesOpen] = useState(false)
  const [lastRoll, setLastRoll] = useState<number | null>(null)
  const { successes, failures } = character.deathSaves
  const dead = failures >= 3
  const stable = successes >= 3

  const set = (key: 'successes' | 'failures', index: number) =>
    update('deathSaves', (prev) => ({ ...prev, [key]: prev[key] === index + 1 ? index : index + 1 }))

  const roll = () => {
    const r = Math.floor(Math.random() * 20) + 1
    setLastRoll(r)
    update('deathSaves', (prev) =>
      r <= 5 ? { ...prev, failures: Math.min(3, prev.failures + 1) } : { ...prev, successes: Math.min(3, prev.successes + 1) },
    )
  }

  return (
    <div className="rounded-md border border-primary/20 bg-background/40 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          className="font-serif text-sm font-semibold tracking-wide text-foreground underline decoration-primary/40 decoration-dotted underline-offset-4 hover:text-primary"
        >
          Salvaguarda contra a Morte
        </button>
        <div className="flex items-center gap-1">
          <GoldButton variant="outline" onClick={roll} disabled={dead || stable} className="px-2 py-1.5">
            <Dices className="size-3.5" aria-hidden />
            1d20
          </GoldButton>
          <IconButton label="Resetar salvaguardas" onClick={() => { update('deathSaves', { successes: 0, failures: 0 }); setLastRoll(null) }}>
            <RotateCcw className="size-4" />
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Sucessos</p>
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => {
              const lit = i < successes
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Sucesso ${i + 1}`}
                  aria-pressed={lit}
                  onClick={() => set('successes', i)}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full border transition',
                    lit ? 'border-[#f1d999] bg-primary/25 text-[#f1d999] shadow-[0_0_14px_rgb(200_162_83/0.8)]' : 'border-primary/30 text-primary/30 hover:border-primary/60',
                  )}
                >
                  <Sparkle className="size-4" fill={lit ? 'currentColor' : 'none'} />
                </button>
              )
            })}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Falhas</p>
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => {
              const lit = i < failures
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Falha ${i + 1}`}
                  aria-pressed={lit}
                  onClick={() => set('failures', i)}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full border transition',
                    lit ? 'border-[#e0414b] bg-blood/25 text-[#ff5a64] shadow-[0_0_14px_rgb(179_32_42/0.85)]' : 'border-primary/30 text-muted-foreground/40 hover:border-blood/60',
                  )}
                >
                  <Skull className="size-4" />
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <p className="mt-3 min-h-5 text-sm" aria-live="polite">
        {dead ? (
          <span className="font-serif font-bold text-[#ff5a64]">O personagem pereceu.</span>
        ) : stable ? (
          <span className="font-serif font-bold text-[#f1d999]">Estabilizado.</span>
        ) : lastRoll !== null ? (
          <span className="text-muted-foreground">
            Rolagem: <span className={cn('font-bold', lastRoll <= 5 ? 'text-[#ff5a64]' : 'text-primary')}>{lastRoll}</span> — {lastRoll <= 5 ? 'Falha' : 'Sucesso'}
          </span>
        ) : null}
      </p>

      <Modal open={rulesOpen} onClose={() => setRulesOpen(false)} title="Salvaguarda contra a Morte">
        <div className="flex flex-col gap-4 leading-relaxed text-foreground/90">
          <p>
            Teste com <strong className="text-primary">1d20</strong> no início de cada rodada.
          </p>
          <ul className="flex flex-col gap-2">
            <li className="flex items-center gap-3 rounded-md border border-blood/40 bg-blood/10 px-3 py-2">
              <Skull className="size-4 text-[#ff5a64]" aria-hidden />
              Resultados entre <strong>1 e 5</strong> = Falha
            </li>
            <li className="flex items-center gap-3 rounded-md border border-primary/40 bg-primary/10 px-3 py-2">
              <Sparkle className="size-4 text-primary" aria-hidden />
              Resultados entre <strong>6 e 20</strong> = Sucesso
            </li>
          </ul>
          <p>
            <strong className="text-[#ff5a64]">3 falhas</strong> = Morte. <strong className="text-primary">3 sucessos</strong> = Estabilizado.
          </p>
        </div>
      </Modal>
    </div>
  )
}
