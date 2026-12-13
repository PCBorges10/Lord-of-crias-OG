'use client'

import { ChevronsUp, Pencil, Plus, User } from 'lucide-react'
import { useState } from 'react'
import { proficiencyBonus, signed, xpForLevel } from '@/lib/rpg/rules'
import type { Character, CharacterUpdater } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'
import { FormModal } from '../form-modal'
import { GoldButton, Panel, Stepper, inputCls } from '../primitives'
import { optStr, str } from '../use-editor'

export function CharacterHeader({ character, update }: { character: Character; update: CharacterUpdater }) {
  const [editOpen, setEditOpen] = useState(false)
  const [xpToAdd, setXpToAdd] = useState('')
  const { level, xp } = character

  const currentThreshold = xpForLevel(level)
  const nextThreshold = level < 20 ? xpForLevel(level + 1) : null
  const ready = nextThreshold !== null && xp >= nextThreshold
  const progress =
    nextThreshold === null ? 100 : Math.min(100, Math.max(0, ((xp - currentThreshold) / (nextThreshold - currentThreshold)) * 100))

  const addXp = () => {
    const n = Number(xpToAdd)
    if (!Number.isFinite(n) || n === 0) return
    update('xp', (prev) => Math.max(0, prev + n))
    setXpToAdd('')
  }

  return (
    <Panel className="p-4 sm:p-6">
      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="relative mx-auto w-40 shrink-0 sm:mx-0 sm:w-44">
          <div className="rounded-md border-2 border-primary/70 p-1.5 shadow-[0_0_30px_-10px_rgb(200_162_83/0.7)]">
            <div className="relative aspect-[3/4] overflow-hidden rounded-sm border border-primary/40 bg-background">
              {character.portrait ? (
                <img src={character.portrait || '/placeholder.svg'} alt={`Retrato de ${character.name}`} className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <User className="size-12 text-primary/40" aria-hidden />
                </div>
              )}
              <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_rgb(0_0_0/0.85)]" />
            </div>
          </div>
          {(['-left-1.5 -top-1.5', '-right-1.5 -top-1.5', '-bottom-1.5 -left-1.5', '-bottom-1.5 -right-1.5'] as const).map((pos) => (
            <span key={pos} aria-hidden className={cn('absolute size-3 rotate-45 border border-primary bg-background', pos)} />
          ))}
          <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-primary bg-background px-3 py-0.5 font-serif text-xs font-bold text-primary">
            Nv. {level}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-serif text-2xl font-bold text-balance sm:text-4xl">
                <span className="gold-text">{character.name}</span>
              </p>
              <p className="mt-1 font-serif text-sm tracking-wide text-muted-foreground">
                {character.race} <span className="text-primary/60">•</span> {character.klass} <span className="text-primary/60">•</span> {character.origin}
              </p>
            </div>
            <GoldButton variant="outline" onClick={() => setEditOpen(true)} aria-label="Editar identidade do personagem">
              <Pencil className="size-3.5" aria-hidden />
              <span className="hidden sm:inline">Editar</span>
            </GoldButton>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="font-serif text-xs uppercase tracking-wider text-muted-foreground">Nível</span>
              <Stepper label="Nível" value={level} min={1} max={20} onChange={(n) => update('level', n)} />
            </div>
            <div className="rounded-md border border-primary/25 bg-background/50 px-3 py-1.5 text-sm">
              <span className="text-muted-foreground">Bônus de Proficiência </span>
              <span className="font-bold text-primary">{signed(proficiencyBonus(level))}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <span className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground">Experiência</span>
              <span className="text-sm tabular-nums">
                <span className="font-bold text-foreground">{xp.toLocaleString('pt-BR')}</span>
                <span className="text-muted-foreground"> / {nextThreshold ? nextThreshold.toLocaleString('pt-BR') : 'MÁX'} XP</span>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Progresso de experiência"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="relative h-4 overflow-hidden rounded-full border border-primary/40 bg-background"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8a6a2c] via-primary to-[#f1d999] shadow-[0_0_14px_rgb(200_162_83/0.7)] transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="xp-add">
                Adicionar XP
              </label>
              <input
                id="xp-add"
                type="number"
                inputMode="numeric"
                placeholder="± XP"
                value={xpToAdd}
                onChange={(e) => setXpToAdd(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) addXp()
                }}
                className={cn(inputCls, 'w-28 py-1.5')}
              />
              <GoldButton variant="outline" onClick={addXp}>
                <Plus className="size-3.5" aria-hidden />
                XP
              </GoldButton>
              {ready && (
                <button
                  type="button"
                  onClick={() => update('level', (l) => Math.min(20, l + 1))}
                  className="level-glow inline-flex items-center gap-1.5 rounded-md border border-[#f1d999] bg-primary/15 px-3 py-1.5 font-serif text-xs font-bold uppercase tracking-wider text-[#f1d999]"
                >
                  <ChevronsUp className="size-4" aria-hidden />
                  Apto a Subir de Nível!
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {editOpen && (
        <FormModal
          open={editOpen}
          title="Identidade do Personagem"
          onClose={() => setEditOpen(false)}
          initial={{ name: character.name, race: character.race, klass: character.klass, origin: character.origin, portrait: character.portrait, xp: character.xp }}
          fields={[
            { key: 'name', label: 'Nome', type: 'text', full: true, required: true },
            { key: 'race', label: 'Raça', type: 'text' },
            { key: 'klass', label: 'Classe', type: 'text' },
            { key: 'origin', label: 'Origem', type: 'text' },
            { key: 'xp', label: 'XP Total', type: 'number', min: 0 },
            { key: 'portrait', label: 'Retrato', type: 'image', bucket: 'avatars' },
          ]}
          onSave={(v) => {
            update('name', str(v.name) || character.name)
            update('race', str(v.race))
            update('klass', str(v.klass))
            update('origin', str(v.origin))
            update('portrait', optStr(v.portrait))
            update('xp', Math.max(0, Number(v.xp) || 0))
            setEditOpen(false)
          }}
        />
      )}
    </Panel>
  )
}
