'use client'

import { Flame, Pencil, Plus, Shield, Sparkles, Trash2, Zap } from 'lucide-react'
import { useState } from 'react'
import type { Ability, Character, CharacterUpdater } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'
import { FormModal } from '../form-modal'
import { GoldButton, IconButton, SectionTitle } from '../primitives'
import { optStr, str, useCollectionEditor } from '../use-editor'

type Filter = 'todas' | 'ativa' | 'passiva'

export function AbilitiesTab({ character, update }: { character: Character; update: CharacterUpdater }) {
  const [filter, setFilter] = useState<Filter>('todas')
  const editor = useCollectionEditor<Ability>(
    (fn) => update('abilities', fn),
    (a) => ({
      name: a?.name,
      kind: a?.kind ?? 'ativa',
      type: a?.type,
      description: a?.description,
      effects: a?.effects,
      pdCost: a?.pdCost,
      damage: a?.damage,
      damageType: a?.damageType,
      image: a?.image,
    }),
    (v) => {
      const kind = v.kind === 'passiva' ? 'passiva' : 'ativa'
      return {
        name: str(v.name) || 'Nova Habilidade',
        kind,
        type: str(v.type),
        description: str(v.description),
        effects: str(v.effects),
        pdCost: kind === 'ativa' && v.pdCost !== undefined ? Math.max(0, Number(v.pdCost) || 0) : undefined,
        damage: optStr(v.damage),
        damageType: optStr(v.damageType),
        image: optStr(v.image),
      }
    },
  )

  const list = character.abilities.filter((a) => filter === 'todas' || a.kind === filter)

  return (
    <div>
      <SectionTitle
        icon={<Sparkles className="size-5" aria-hidden />}
        action={
          <GoldButton onClick={editor.openNew}>
            <Plus className="size-3.5" aria-hidden />
            Nova Habilidade
          </GoldButton>
        }
      >
        Habilidades
      </SectionTitle>

      <div className="mb-6 inline-flex rounded-md border border-primary/30 bg-card p-0.5" role="group" aria-label="Filtrar habilidades">
        {(
          [
            ['todas', 'Todas'],
            ['ativa', 'Ativas'],
            ['passiva', 'Passivas'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={filter === v}
            onClick={() => setFilter(v)}
            className={cn(
              'rounded px-4 py-1.5 font-serif text-xs font-semibold uppercase tracking-wider transition',
              filter === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-primary',
            )}
          >
            {l}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Nenhuma habilidade nesta categoria.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => (
            <AbilityCard key={a.id} ability={a} onEdit={() => editor.openEdit(a)} onDelete={() => editor.remove(a.id)} />
          ))}
        </ul>
      )}

      {editor.isOpen && (
        <FormModal
          key={editor.modalKey}
          open
          title={editor.isNew ? 'Nova Habilidade' : 'Editar Habilidade'}
          initial={editor.initial}
          onClose={editor.close}
          onSave={editor.save}
          fields={[
            { key: 'name', label: 'Nome', type: 'text', required: true },
            {
              key: 'kind',
              label: 'Categoria',
              type: 'select',
              options: [
                { value: 'ativa', label: 'Ativa' },
                { value: 'passiva', label: 'Passiva' },
              ],
            },
            { key: 'type', label: 'Tipo', type: 'text', placeholder: 'Ataque, Cura, Aura...' },
            { key: 'pdCost', label: 'Custo de PD (ativas)', type: 'number', min: 0 },
            { key: 'damage', label: 'Dano', type: 'text', placeholder: '2d8' },
            { key: 'damageType', label: 'Tipo de Dano', type: 'text', placeholder: 'Radiante' },
            { key: 'description', label: 'Descrição', type: 'textarea' },
            { key: 'effects', label: 'Efeitos', type: 'textarea' },
            { key: 'image', label: 'Imagem', type: 'image' },
          ]}
        />
      )}
    </div>
  )
}

function AbilityCard({ ability: a, onEdit, onDelete }: { ability: Ability; onEdit: () => void; onDelete: () => void }) {
  const active = a.kind === 'ativa'
  return (
    <li
      className={cn(
        'group flex flex-col overflow-hidden rounded-lg border bg-card transition',
        active
          ? 'border-primary/60 shadow-[0_0_28px_-10px_rgb(200_162_83/0.75)] hover:shadow-[0_0_36px_-8px_rgb(200_162_83/0.9)]'
          : 'border-silver/40 hover:border-silver/70',
      )}
    >
      <div className="relative aspect-[16/7] overflow-hidden bg-background">
        {a.image ? (
          <img src={a.image || '/placeholder.svg'} alt="" className={cn('size-full object-cover', !active && 'saturate-50')} />
        ) : (
          <div className={cn('flex size-full items-center justify-center', active ? 'bg-primary/5' : 'bg-silver/5')}>
            {active ? <Zap className="size-10 text-primary/40" aria-hidden /> : <Shield className="size-10 text-silver/40" aria-hidden />}
          </div>
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent" />
        <span
          className={cn(
            'absolute left-3 top-3 rounded-full px-2.5 py-0.5 font-serif text-[10px] font-bold uppercase tracking-widest',
            active ? 'bg-primary text-primary-foreground' : 'border border-silver/60 bg-background/80 text-silver',
          )}
        >
          {active ? 'Ativa' : 'Passiva'}
        </span>
        {active && a.pdCost !== undefined && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-mystic/70 bg-background/85 px-2.5 py-0.5 text-xs font-bold text-[#7fb2e5]">
            <Flame className="size-3" aria-hidden />
            {a.pdCost} PD
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className={cn('font-serif text-lg font-bold leading-tight', active ? 'text-primary' : 'text-foreground')}>{a.name}</h3>
            {a.type && <p className="text-xs uppercase tracking-wider text-muted-foreground">{a.type}</p>}
          </div>
          <div className="-mr-2 -mt-1 flex">
            <IconButton label={`Editar ${a.name}`} onClick={onEdit} className="size-7">
              <Pencil className="size-3.5" />
            </IconButton>
            <IconButton label={`Excluir ${a.name}`} onClick={onDelete} className="size-7 hover:text-[#ff5a64]">
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-foreground/85">{a.description}</p>
        {a.effects && (
          <p className="border-l-2 border-primary/40 pl-3 text-xs italic leading-relaxed text-muted-foreground">{a.effects}</p>
        )}
        {(a.damage || a.damageType) && (
          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            {a.damage && <span className="rounded border border-blood/50 bg-blood/10 px-2 py-0.5 text-xs font-bold text-[#ff7a82]">{a.damage}</span>}
            {a.damageType && <span className="rounded border border-primary/30 px-2 py-0.5 text-xs text-foreground/80">{a.damageType}</span>}
          </div>
        )}
      </div>
    </li>
  )
}
