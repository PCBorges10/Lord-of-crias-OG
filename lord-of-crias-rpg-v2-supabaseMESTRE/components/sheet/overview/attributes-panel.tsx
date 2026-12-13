'use client'

import { Shield } from 'lucide-react'
import { useState } from 'react'
import { ATTRIBUTES, ATTR_BY_KEY, SKILLS, modifier, signed } from '@/lib/rpg/rules'
import type { AttrKey, Character, CharacterUpdater } from '@/lib/rpg/types'
import { Modal, Panel, SectionTitle, Stepper } from '../primitives'

export function AttributesPanel({ character, update }: { character: Character; update: CharacterUpdater }) {
  const [selected, setSelected] = useState<AttrKey | null>(null)
  const setAttr = (key: AttrKey, value: number) => update('attributes', (prev) => ({ ...prev, [key]: value }))

  const sel = selected ? ATTR_BY_KEY[selected] : null
  const selValue = selected ? character.attributes[selected] : 0

  return (
    <Panel>
      <SectionTitle icon={<Shield className="size-5" aria-hidden />}>Atributos</SectionTitle>
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6">
        {ATTRIBUTES.map((a) => {
          const value = character.attributes[a.key]
          const mod = modifier(value)
          return (
            <div key={a.key} className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setSelected(a.key)}
                aria-label={`${a.name}: modificador ${signed(mod)}. Ver detalhes`}
                className="group relative w-full max-w-24 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:[&>div]:bg-[#f1d999]"
              >
                <div className="hex-clip aspect-[0.88] bg-gradient-to-b from-[#f1d999] via-primary to-[#6b5022] p-[2px] transition group-hover:from-[#fff1c4]">
                  <div className="hex-clip flex size-full flex-col items-center justify-center bg-gradient-to-b from-[#211d18] to-card">
                    <span className="font-serif text-[11px] font-bold tracking-widest text-primary/80">{a.abbr}</span>
                    <span className="font-serif text-3xl font-bold leading-none sm:text-4xl">
                      <span className="gold-text">{signed(mod)}</span>
                    </span>
                  </div>
                </div>
              </button>
              <label className="sr-only" htmlFor={`attr-${a.key}`}>
                Valor de {a.name}
              </label>
              <input
                id={`attr-${a.key}`}
                type="number"
                min={1}
                max={30}
                value={value}
                onChange={(e) => setAttr(a.key, Math.min(30, Math.max(1, Number(e.target.value) || 1)))}
                className="w-14 rounded-full border border-primary/40 bg-background py-0.5 text-center text-sm font-semibold tabular-nums focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          )
        })}
      </div>

      <Modal open={selected !== null} onClose={() => setSelected(null)} title={sel ? `${sel.name} (${sel.abbr})` : ''}>
        {sel && selected && (
          <div className="flex flex-col gap-5">
            <p className="leading-relaxed text-foreground/85">{sel.description}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center gap-2 rounded-md border border-primary/30 bg-background/50 p-4">
                <span className="text-xs uppercase tracking-wider text-muted-foreground">Valor</span>
                <Stepper label={`Valor de ${sel.name}`} value={selValue} min={1} max={30} onChange={(n) => setAttr(selected, n)} />
              </div>
              <div className="flex flex-col items-center gap-1 rounded-md border border-primary/30 bg-background/50 p-4">
                <span className="text-xs uppercase tracking-wider text-muted-foreground">Modificador</span>
                <span className="font-serif text-4xl font-bold">
                  <span className="gold-text">{signed(modifier(selValue))}</span>
                </span>
              </div>
            </div>
            <p className="text-center text-xs text-muted-foreground">{'Modificador = ⌊(valor − 10) ÷ 2⌋'}</p>
            {SKILLS.some((s) => s.attr === selected) && (
              <div>
                <p className="mb-2 font-serif text-xs uppercase tracking-wider text-muted-foreground">Perícias vinculadas</p>
                <div className="flex flex-wrap gap-1.5">
                  {SKILLS.filter((s) => s.attr === selected).map((s) => (
                    <span key={s.id} className="rounded-full border border-primary/30 px-2.5 py-0.5 text-xs text-foreground/85">
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </Panel>
  )
}
