'use client'

import { Search, Swords, Target } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ATTRIBUTES, ATTR_BY_KEY, SKILLS, modifier, proficiencyBonus, signed } from '@/lib/rpg/rules'
import type { Character, CharacterUpdater } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'
import { Panel, SectionTitle, inputCls } from '../primitives'

export function SkillsTab({ character, update }: { character: Character; update: CharacterUpdater }) {
  const [query, setQuery] = useState('')
  const [grouped, setGrouped] = useState(true)
  const prof = proficiencyBonus(character.level)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SKILLS.filter((s) => !q || s.name.toLowerCase().includes(q) || ATTR_BY_KEY[s.attr].name.toLowerCase().includes(q))
  }, [query])

  const toggle = (id: string) =>
    update('proficiencies', (prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))

  const groups = grouped
    ? ATTRIBUTES.map((a) => ({ title: a.name, abbr: a.abbr, skills: filtered.filter((s) => s.attr === a.key) })).filter((g) => g.skills.length)
    : [{ title: '', abbr: '', skills: filtered }]

  return (
    <Panel>
      <SectionTitle
        icon={<Target className="size-5" aria-hidden />}
        action={
          <span className="rounded-md border border-primary/30 bg-background/50 px-3 py-1 text-sm">
            <span className="text-muted-foreground">Proficiência </span>
            <span className="font-bold text-primary">{signed(prof)}</span>
          </span>
        }
      >
        Perícias
      </SectionTitle>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="skill-search" className="sr-only">
            Buscar perícia
          </label>
          <input
            id="skill-search"
            type="search"
            placeholder="Buscar perícia ou atributo..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(inputCls, 'pl-9')}
          />
        </div>
        <div className="flex rounded-md border border-primary/30 p-0.5" role="group" aria-label="Organização">
          {[
            { v: true, l: 'Por atributo' },
            { v: false, l: 'Lista' },
          ].map((o) => (
            <button
              key={o.l}
              type="button"
              aria-pressed={grouped === o.v}
              onClick={() => setGrouped(o.v)}
              className={cn(
                'rounded px-3 py-1.5 font-serif text-xs font-semibold uppercase tracking-wider transition',
                grouped === o.v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-primary',
              )}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma perícia encontrada.</p>}

      <div className={cn('grid gap-6', grouped && 'md:grid-cols-2')}>
        {groups.map((g) => (
          <div key={g.title || 'all'}>
            {g.title && (
              <h3 className="mb-2 flex items-center gap-2 border-b border-primary/20 pb-1.5 font-serif text-sm font-semibold tracking-wide text-primary/90">
                {g.title}
                <span className="text-xs text-muted-foreground">{g.abbr} {signed(modifier(character.attributes[g.skills[0].attr]))}</span>
              </h3>
            )}
            <ul className={cn('flex flex-col gap-1.5', !grouped && 'md:grid md:grid-cols-2')}>
              {g.skills.map((s) => {
                const proficient = character.proficiencies.includes(s.id)
                const attrMod = modifier(character.attributes[s.attr])
                const total = attrMod + (proficient ? prof : 0)
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => toggle(s.id)}
                      aria-pressed={proficient}
                      aria-label={`${s.name}: ${signed(total)}. ${proficient ? 'Proficiente' : 'Não proficiente'}. Alternar proficiência`}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition',
                        s.exclusive
                          ? 'border-primary/60 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent shadow-[0_0_20px_-8px_rgb(200_162_83/0.7)] hover:border-primary'
                          : 'border-primary/15 bg-background/40 hover:border-primary/40',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition',
                          proficient ? 'border-primary bg-primary shadow-[0_0_8px_rgb(200_162_83/0.8)]' : 'border-muted-foreground/50',
                        )}
                      >
                        {proficient && <span className="size-1.5 rounded-full bg-primary-foreground" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={cn('truncate font-medium', s.exclusive && 'font-serif font-bold text-primary')}>{s.name}</span>
                          {s.exclusive && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
                              <Swords className="size-3" aria-hidden />
                              Exclusiva
                            </span>
                          )}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {ATTR_BY_KEY[s.attr].abbr} {signed(attrMod)}
                          {proficient && ` + Prof ${signed(prof)}`}
                        </span>
                      </span>
                      <span className={cn('font-serif text-xl font-bold tabular-nums', proficient ? 'text-primary' : 'text-foreground/80')}>
                        {signed(total)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  )
}
