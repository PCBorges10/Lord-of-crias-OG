'use client'

import type { Character, CharacterUpdater } from '@/lib/rpg/types'
import { AttacksPanel } from '../overview/attacks-panel'
import { AttributesPanel } from '../overview/attributes-panel'
import { CharacterHeader } from '../overview/character-header'
import { CombatPanel } from '../overview/combat-panel'
import { VitalsPanel } from '../overview/vitals-panel'

export function OverviewTab({ character, update }: { character: Character; update: CharacterUpdater }) {
  return (
    <div className="flex flex-col gap-6">
      <CharacterHeader character={character} update={update} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <VitalsPanel character={character} update={update} />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-7">
          <AttributesPanel character={character} update={update} />
          <CombatPanel character={character} update={update} />
          <AttacksPanel character={character} update={update} />
        </div>
      </div>
    </div>
  )
}
