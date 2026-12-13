'use client'

import { Check, ChevronDown, Heart, Pencil, Plus, RotateCcw, ScrollText, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { RELATION_BONUS } from '@/lib/rpg/rules'
import type { Character, CharacterUpdater, Relationship } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'
import { FormModal } from '../form-modal'
import { GoldButton, IconButton, Panel, SectionTitle, inputCls } from '../primitives'
import { optStr, str, useCollectionEditor } from '../use-editor'

const BLOCKS: { key: keyof Character['identity']; title: string }[] = [
  { key: 'history', title: 'História' },
  { key: 'personality', title: 'Personalidade' },
  { key: 'goals', title: 'Objetivos' },
  { key: 'motivations', title: 'Motivações' },
]

export function IdentityTab({ character, update }: { character: Character; update: CharacterUpdater }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-7">
        <SectionTitle icon={<ScrollText className="size-5" aria-hidden />} className="mb-0">
          Crônica do Personagem
        </SectionTitle>
        {BLOCKS.map((b) => (
          <LoreBlock
            key={b.key}
            title={b.title}
            text={character.identity[b.key]}
            onSave={(text) => update('identity', (prev) => ({ ...prev, [b.key]: text }))}
          />
        ))}
      </div>
      <div className="lg:col-span-5">
        <RelationshipsPanel character={character} update={update} />
      </div>
    </div>
  )
}

function LoreBlock({ title, text, onSave }: { title: string; text: string; onSave: (t: string) => void }) {
  const [open, setOpen] = useState(true)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(text)

  return (
    <Panel className="p-0">
      <div className="flex items-center justify-between gap-2 px-5 py-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center gap-2 text-left font-serif text-base font-semibold tracking-wide text-primary"
        >
          <ChevronDown className={cn('size-4 transition-transform', !open && '-rotate-90')} aria-hidden />
          {title}
        </button>
        {!editing && (
          <IconButton
            label={`Editar ${title}`}
            onClick={() => {
              setDraft(text)
              setEditing(true)
              setOpen(true)
            }}
          >
            <Pencil className="size-4" />
          </IconButton>
        )}
      </div>
      {open && (
        <div className="border-t border-primary/15 px-5 py-4">
          {editing ? (
            <div className="flex flex-col gap-3">
              <label className="sr-only" htmlFor={`lore-${title}`}>
                {title}
              </label>
              <textarea
                id={`lore-${title}`}
                rows={6}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className={cn(inputCls, 'leading-relaxed')}
              />
              <div className="flex justify-end gap-2">
                <GoldButton variant="ghost" onClick={() => setEditing(false)}>
                  Cancelar
                </GoldButton>
                <GoldButton
                  onClick={() => {
                    onSave(draft)
                    setEditing(false)
                  }}
                >
                  <Check className="size-3.5" aria-hidden />
                  Salvar
                </GoldButton>
              </div>
            </div>
          ) : text ? (
            <p className="whitespace-pre-line leading-relaxed text-foreground/85 text-pretty">{text}</p>
          ) : (
            <p className="text-sm italic text-muted-foreground">Ainda não escrito.</p>
          )}
        </div>
      )}
    </Panel>
  )
}

function RelationshipsPanel({ character, update }: { character: Character; update: CharacterUpdater }) {
  const setList = (fn: (prev: Relationship[]) => Relationship[]) => update('relationships', fn)
  const editor = useCollectionEditor<Relationship>(
    setList,
    (r) => ({ name: r?.name, description: r?.description, image: r?.image, points: r?.points ?? 1 }),
    (v, prev) => ({
      name: str(v.name) || 'Novo Vínculo',
      description: str(v.description),
      image: optStr(v.image),
      points: Math.min(3, Math.max(0, Number(v.points) || 0)),
      used: prev?.used ?? false,
    }),
  )
  const patch = (id: string, data: Partial<Relationship>) => setList((list) => list.map((r) => (r.id === id ? { ...r, ...data } : r)))
  const hasUsed = character.relationships.some((r) => r.used)
  const resetScene = () => setList((list) => list.map((r) => (r.used ? { ...r, used: false } : r)))

  return (
    <Panel>
      <SectionTitle
        icon={<Users className="size-5" aria-hidden />}
        action={
          <div className="flex items-center gap-2">
            {character.relationships.length > 0 && (
              <GoldButton
                variant="ghost"
                onClick={resetScene}
                disabled={!hasUsed}
                title="Restaurar todos os vínculos usados para uma nova cena"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                Nova Cena
              </GoldButton>
            )}
            <GoldButton variant="outline" onClick={editor.openNew}>
              <Plus className="size-3.5" aria-hidden />
              Vínculo
            </GoldButton>
          </div>
        }
      >
        Relações
      </SectionTitle>
      <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
        {'Cada ponto de vínculo concede bônus em cenas com a pessoa: 1 = +2, 2 = +4, 3 = +6. Uma vez por cena.'}
      </p>
      <ul className="flex flex-col gap-3">
        {character.relationships.map((r) => {
          const bonus = RELATION_BONUS[r.points] ?? 0
          return (
            <li
              key={r.id}
              className={cn(
                'relative rounded-md border bg-background/40 p-3 transition',
                r.used ? 'border-primary/10 opacity-60' : 'border-primary/30',
              )}
            >
              <div className="flex gap-3">
                <div className={cn('size-16 shrink-0 overflow-hidden rounded-full border-2', r.used ? 'border-muted-foreground/40 grayscale' : 'border-primary/60')}>
                  {r.image ? (
                    <img src={r.image || '/placeholder.svg'} alt={`Retrato de ${r.name}`} className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-secondary font-serif text-lg font-bold text-primary">
                      {r.name
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1">
                    <p className="font-serif text-sm font-semibold leading-snug">{r.name}</p>
                    <div className="-mr-1 -mt-1 flex">
                      <IconButton label={`Editar ${r.name}`} onClick={() => editor.openEdit(r)} className="size-7">
                        <Pencil className="size-3.5" />
                      </IconButton>
                      <IconButton label={`Excluir ${r.name}`} onClick={() => editor.remove(r.id)} className="size-7 hover:text-[#ff5a64]">
                        <Trash2 className="size-3.5" />
                      </IconButton>
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{r.description}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1" role="group" aria-label="Pontos de vínculo">
                  {[0, 1, 2].map((i) => {
                    const lit = i < r.points
                    return (
                      <button
                        key={i}
                        type="button"
                        aria-label={`Definir ${i + 1} ponto${i ? 's' : ''} de vínculo`}
                        aria-pressed={lit}
                        onClick={() => patch(r.id, { points: r.points === i + 1 ? i : i + 1 })}
                        className="rounded p-0.5 transition hover:scale-110"
                      >
                        <Heart
                          className={cn('size-5', lit ? 'text-[#e0414b] drop-shadow-[0_0_6px_rgb(224_65_75/0.8)]' : 'text-muted-foreground/40')}
                          fill={lit ? 'currentColor' : 'none'}
                        />
                      </button>
                    )
                  })}
                  <span className={cn('ml-2 rounded-full border px-2 py-0.5 text-xs font-bold', bonus ? 'border-primary/50 text-primary' : 'border-muted-foreground/30 text-muted-foreground')}>
                    +{bonus}
                  </span>
                </div>
                {r.used ? (
                  <GoldButton variant="ghost" onClick={() => patch(r.id, { used: false })} className="px-2 py-1.5">
                    <RotateCcw className="size-3.5" aria-hidden />
                    Usado nesta cena
                  </GoldButton>
                ) : (
                  <GoldButton onClick={() => patch(r.id, { used: true })} disabled={r.points === 0} className="px-2.5 py-1.5">
                    Usar na Cena
                  </GoldButton>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {editor.isOpen && (
        <FormModal
          key={editor.modalKey}
          open
          title={editor.isNew ? 'Novo Vínculo' : 'Editar Vínculo'}
          initial={editor.initial}
          onClose={editor.close}
          onSave={editor.save}
          fields={[
            { key: 'name', label: 'Nome', type: 'text', required: true },
            {
              key: 'points',
              label: 'Pontos de Vínculo',
              type: 'select',
              options: [0, 1, 2, 3].map((n) => ({ value: String(n), label: `${n} (+${RELATION_BONUS[n]})` })),
            },
            { key: 'description', label: 'Descrição', type: 'textarea' },
            { key: 'image', label: 'Retrato', type: 'image' },
          ]}
        />
      )}
    </Panel>
  )
}
