export type AttrKey = 'for' | 'des' | 'con' | 'int' | 'sab' | 'car'

export type UserRole = 'player' | 'gm'

export interface Profile {
  id: string
  displayName: string
  role: UserRole
}

export interface Campaign {
  id: string
  name: string
  description: string
  gmUserId: string
  inviteCode: string
}

export type RarityKey =
  | 'comum'
  | 'incomum'
  | 'rara'
  | 'epica'
  | 'lendaria'
  | 'heroica'
  | 'ancestral'
  | 'mitica'
  | 'primordial'
  | 'arcanus'
  | 'eterna'

export interface Attack {
  id: string
  name: string
  bonus: string
  damage: string
  damageType: string
  range: string
  image?: string
}

export interface Relationship {
  id: string
  name: string
  description: string
  image?: string
  points: number
  used: boolean
}

export interface Ability {
  id: string
  name: string
  kind: 'ativa' | 'passiva'
  type: string
  description: string
  effects: string
  pdCost?: number
  damage?: string
  damageType?: string
  image?: string
}

export interface Spell {
  id: string
  name: string
  level: number
  image?: string
  pdCost: number
  damage?: string
  range: string
  duration: string
  description: string
  effects: string
}

export interface Item {
  id: string
  name: string
  image?: string
  description: string
  weight: number
  quantity: number
  rarity: RarityKey
}

export interface Character {
  name: string
  race: string
  klass: string
  origin: string
  portrait?: string
  level: number
  xp: number
  hp: { current: number; max: number }
  pd: { current: number; max: number }
  deathSaves: { successes: number; failures: number }
  attributes: Record<AttrKey, number>
  speed: number
  defense: { armor: number; shield: number; other: number }
  attacks: Attack[]
  identity: { history: string; personality: string; goals: string; motivations: string }
  relationships: Relationship[]
  proficiencies: string[]
  abilities: Ability[]
  spells: Spell[]
  coins: { po: number; pp: number; pc: number }
  items: Item[]
}

export interface CharacterRecord extends Character {
  id: string
  userId: string
  campaignId: string | null
  campaignName?: string
  campaignInviteCode?: string
  ownerName?: string
}

export type CharacterUpdater = <K extends keyof Character>(
  key: K,
  value: Character[K] | ((prev: Character[K]) => Character[K]),
) => void
