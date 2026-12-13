'use client'

import { Pencil, Plus, Sword, Trash2 } from 'lucide-react'
import type { Attack, Character, CharacterUpdater } from '@/lib/rpg/types'
import { FormModal } from '../form-modal'
import { GoldButton, IconButton, Panel, SectionTitle, Thumb } from '../primitives'
import { optStr, str, useCollectionEditor } from '../use-editor'

export function AttacksPanel({ character, update }: { character: Character; update: CharacterUpdater }) {
  const editor = useCollectionEditor<Attack>(
    (fn) => update('attacks', fn),
    (a) => ({ name: a?.name, bonus: a?.bonus ?? '+0', damage: a?.damage, damageType: a?.damageType, range: a?.range, image: a?.image }),
    (v) => ({
      name: str(v.name) || 'Novo Ataque',
      bonus: str(v.bonus) || '+0',
      damage: str(v.damage),
      damageType: str(v.damageType),
      range: str(v.range),
      image: optStr(v.image),
    }),
  )

  return (
    <Panel>
      <SectionTitle
        icon={<Sword className="size-5" aria-hidden />}
        action={
          <GoldButton variant="outline" onClick={editor.openNew}>
            <Plus className="size-3.5" aria-hidden />
            Ataque
          </GoldButton>
        }
      >
        Ataques e Armas
      </SectionTitle>

      {character.attacks.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nenhum ataque registrado.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {character.attacks.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-md border border-primary/20 bg-background/40 p-2 pr-1 transition hover:border-primary/50">
              <Thumb src={a.image} alt="" className="size-12 rounded border border-primary/30" fallback={<Sword className="size-5 text-primary/50" aria-hidden />} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-sm font-semibold">{a.name}</p>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span>{a.damageType}</span>
                  <span>Alcance {a.range}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Ataque</p>
                  <p className="font-sans text-lg font-bold text-primary">{a.bonus}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Dano</p>
                  <p className="font-sans text-lg font-bold">{a.damage}</p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col">
                <IconButton label={`Editar ${a.name}`} onClick={() => editor.openEdit(a)} className="size-7">
                  <Pencil className="size-3.5" />
                </IconButton>
                <IconButton label={`Excluir ${a.name}`} onClick={() => editor.remove(a.id)} className="size-7 hover:text-[#ff5a64]">
                  <Trash2 className="size-3.5" />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editor.isOpen && (
        <FormModal
          key={editor.modalKey}
          open
          title={editor.isNew ? 'Novo Ataque' : 'Editar Ataque'}
          initial={editor.initial}
          onClose={editor.close}
          onSave={editor.save}
          fields={[
            { key: 'name', label: 'Nome', type: 'text', full: true, required: true },
            { key: 'bonus', label: 'Bônus de Ataque', type: 'text', placeholder: '+5' },
            { key: 'damage', label: 'Dano', type: 'text', placeholder: '1d8+3' },
            { key: 'damageType', label: 'Tipo de Dano', type: 'text', placeholder: 'Cortante' },
            { key: 'range', label: 'Alcance', type: 'text', placeholder: '1,5 m' },
            { key: 'image', label: 'Miniatura', type: 'image' },
          ]}
        />
      )}
    </Panel>
  )
}
