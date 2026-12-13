'use client'

import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { SPELL_LEVEL_LABELS } from '@/lib/rpg/rules'
import type { Character, CharacterUpdater, Spell } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'
import { FormModal } from '../form-modal'
import { LEVEL_INK, SealFrame, SpellSeal } from '../spells/spell-seal'
import { optStr, str, useCollectionEditor } from '../use-editor'

export function SpellsTab({ character, update }: { character: Character; update: CharacterUpdater }) {
  const [filter, setFilter] = useState<'all' | number>('all')
  const editor = useCollectionEditor<Spell>(
    (fn) => update('spells', fn),
    (s) => ({
      name: s?.name,
      level: String(s?.level ?? (filter === 'all' ? 0 : filter)),
      pdCost: s?.pdCost ?? 0,
      damage: s?.damage,
      range: s?.range,
      duration: s?.duration,
      description: s?.description,
      effects: s?.effects,
      image: s?.image,
    }),
    (v) => ({
      name: str(v.name) || 'Nova Magia',
      level: Math.min(9, Math.max(0, Number(v.level) || 0)),
      pdCost: Math.max(0, Number(v.pdCost) || 0),
      damage: optStr(v.damage),
      range: str(v.range),
      duration: str(v.duration),
      description: str(v.description),
      effects: str(v.effects),
      image: optStr(v.image),
    }),
  )

  const levels = filter === 'all' ? SPELL_LEVEL_LABELS.map((_, i) => i) : [filter]
  const sections = levels
    .map((lvl) => ({ lvl, spells: character.spells.filter((s) => s.level === lvl) }))
    .filter((s) => filter !== 'all' || s.spells.length > 0)

  return (
    <div className="flex flex-col">
      <div className="mb-[-2px] flex gap-1 overflow-x-auto px-3 pt-2 [scrollbar-width:none]" role="tablist" aria-label="Círculos de magia">
        <Bookmark active={filter === 'all'} onClick={() => setFilter('all')} color="#3a2516" label="Todos">
          Todos
        </Bookmark>
        {SPELL_LEVEL_LABELS.map((label, i) => (
          <Bookmark key={label} active={filter === i} onClick={() => setFilter(i)} color={LEVEL_INK[i]} label={label}>
            <SpellSeal level={i} className="size-6 text-current [&_*]:!text-current" />
            <span className="sr-only">{label}</span>
          </Bookmark>
        ))}
      </div>

      <div className="rounded-xl border border-[#5c3a1e] bg-[#2a1a0e] p-1.5 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9)] sm:p-3">
        <section className="parchment relative rounded-lg px-5 py-8 sm:px-10 sm:py-10" aria-label="Grimório">
          <div aria-hidden className="book-fold pointer-events-none absolute inset-y-0 left-1/2 hidden w-20 -translate-x-1/2 lg:block" />

          <header className="relative mb-8 flex flex-col items-center gap-2 text-center">
            <p className="font-serif text-xs uppercase tracking-[0.35em] text-ink/60">Grimório de</p>
            <h2 className="font-serif text-3xl font-bold text-ink sm:text-4xl">{character.name}</h2>
            <div className="flex items-center gap-3 text-ink/50" aria-hidden>
              <span className="h-px w-16 bg-ink/40" />
              <SpellSeal level={filter === 'all' ? 9 : filter} className="size-6" />
              <span className="h-px w-16 bg-ink/40" />
            </div>
            <button
              type="button"
              onClick={editor.openNew}
              className="mt-2 inline-flex items-center gap-1.5 rounded border border-ink/40 px-3 py-1.5 font-serif text-xs font-bold uppercase tracking-wider text-ink transition hover:bg-ink hover:text-parchment"
            >
              <Plus className="size-3.5" aria-hidden />
              Inscrever Magia
            </button>
          </header>

          {sections.length === 0 && <p className="py-10 text-center font-serif italic text-ink/60">As páginas estão em branco.</p>}

          <div className="relative grid grid-cols-1 gap-x-20 gap-y-8 lg:grid-cols-2">
            {sections.map(({ lvl, spells }) => (
              <div key={lvl} className="contents">
                <div className="flex items-center gap-3 lg:col-span-2">
                  <SpellSeal level={lvl} className="size-12" title={`Selo do ${SPELL_LEVEL_LABELS[lvl]}`} />
                  <h3 className="font-serif text-xl font-bold" style={{ color: LEVEL_INK[lvl] }}>
                    {lvl === 0 ? 'Truques' : SPELL_LEVEL_LABELS[lvl]}
                  </h3>
                  <span className="h-px flex-1" style={{ backgroundColor: `${LEVEL_INK[lvl]}55` }} />
                </div>
                {spells.length === 0 ? (
                  <p className="font-serif italic text-ink/50 lg:col-span-2">Nenhuma magia inscrita neste círculo.</p>
                ) : (
                  spells.map((s) => <SpellEntry key={s.id} spell={s} onEdit={() => editor.openEdit(s)} onDelete={() => editor.remove(s.id)} />)
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {editor.isOpen && (
        <FormModal
          key={editor.modalKey}
          open
          title={editor.isNew ? 'Inscrever Magia' : 'Editar Magia'}
          initial={editor.initial}
          onClose={editor.close}
          onSave={editor.save}
          fields={[
            { key: 'name', label: 'Nome', type: 'text', required: true },
            { key: 'level', label: 'Círculo', type: 'select', options: SPELL_LEVEL_LABELS.map((l, i) => ({ value: String(i), label: l })) },
            { key: 'pdCost', label: 'Custo de PD', type: 'number', min: 0 },
            { key: 'damage', label: 'Dano (opcional)', type: 'text', placeholder: '8d6 fogo' },
            { key: 'range', label: 'Alcance', type: 'text' },
            { key: 'duration', label: 'Duração', type: 'text' },
            { key: 'description', label: 'Descrição', type: 'textarea' },
            { key: 'effects', label: 'Efeitos', type: 'textarea' },
            { key: 'image', label: 'Ilustração', type: 'image' },
          ]}
        />
      )}
    </div>
  )
}

function Bookmark({
  active,
  onClick,
  color,
  label,
  children,
}: {
  active: boolean
  onClick: () => void
  color: string
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-t-md border border-b-0 px-2.5 font-serif text-xs font-bold uppercase tracking-wider text-parchment transition-all',
        active ? 'h-12 pb-1 shadow-[0_-6px_16px_-6px_rgb(0_0_0/0.8)]' : 'mt-3 h-9 opacity-75 hover:mt-1.5 hover:h-10 hover:opacity-100',
      )}
      style={{ backgroundColor: color, borderColor: 'rgb(0 0 0 / 0.3)' }}
    >
      <span className="[&_svg]:!text-parchment">{children}</span>
    </button>
  )
}

function SpellEntry({ spell: s, onEdit, onDelete }: { spell: Spell; onEdit: () => void; onDelete: () => void }) {
  const ink = LEVEL_INK[s.level]
  return (
    <article className="flex gap-4 border-b border-dashed border-ink/20 pb-6 sm:gap-5">
      <SealFrame level={s.level} image={s.image} alt={`Ilustração de ${s.name}`} className="size-20 sm:size-28" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-serif text-lg font-bold leading-tight text-ink">{s.name}</h4>
            <p className="font-serif text-[11px] uppercase tracking-widest" style={{ color: ink }}>
              {SPELL_LEVEL_LABELS[s.level]}
            </p>
          </div>
          <div className="-mr-1 -mt-1 flex shrink-0">
            <button type="button" onClick={onEdit} aria-label={`Editar ${s.name}`} className="rounded p-1.5 text-ink/60 hover:bg-ink/10 hover:text-ink">
              <Pencil className="size-3.5" />
            </button>
            <button type="button" onClick={onDelete} aria-label={`Excluir ${s.name}`} className="rounded p-1.5 text-ink/60 hover:bg-[#8a2e1f]/15 hover:text-[#8a2e1f]">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-ink/80 sm:grid-cols-4">
          <div>
            <dt className="font-serif text-[10px] uppercase tracking-wider text-ink/50">Custo</dt>
            <dd className="font-bold">{s.pdCost} PD</dd>
          </div>
          <div>
            <dt className="font-serif text-[10px] uppercase tracking-wider text-ink/50">Alcance</dt>
            <dd className="font-semibold">{s.range || '—'}</dd>
          </div>
          <div>
            <dt className="font-serif text-[10px] uppercase tracking-wider text-ink/50">Duração</dt>
            <dd className="font-semibold">{s.duration || '—'}</dd>
          </div>
          {s.damage && (
            <div>
              <dt className="font-serif text-[10px] uppercase tracking-wider text-ink/50">Dano</dt>
              <dd className="font-bold text-[#8a2e1f]">{s.damage}</dd>
            </div>
          )}
        </dl>
        <p className="mt-2 text-sm leading-relaxed text-ink/90 text-pretty">{s.description}</p>
        {s.effects && <p className="mt-1.5 text-xs italic leading-relaxed text-ink/65">{s.effects}</p>}
      </div>
    </article>
  )
}
