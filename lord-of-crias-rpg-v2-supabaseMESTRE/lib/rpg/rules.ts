import type { AttrKey, RarityKey } from './types'

export const XP_TABLE = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000,
  225000, 265000, 305000, 355000,
]

export const modifier = (value: number) => Math.floor((value - 10) / 2)

export const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`)

export const proficiencyBonus = (level: number) => Math.ceil(Math.min(Math.max(level, 1), 20) / 4) + 1

export const xpForLevel = (level: number) => XP_TABLE[Math.min(Math.max(level, 1), 20) - 1]

export const carryCapacity = (strMod: number) => Math.max(10, strMod * 10)

export const METERS_PER_SQUARE = 1.5

export const squaresFromMeters = (meters: number) => Math.floor((meters / METERS_PER_SQUARE) * 10) / 10

export const formatMeters = (meters: number) => meters.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

export const defenseTotal = (dexMod: number, bonuses: { armor: number; shield: number; other: number }) =>
  10 + dexMod + bonuses.armor + bonuses.shield + bonuses.other

export const RELATION_BONUS = [0, 2, 4, 6] as const

export const ATTRIBUTES: { key: AttrKey; abbr: string; name: string; description: string }[] = [
  {
    key: 'for',
    abbr: 'FOR',
    name: 'Força',
    description:
      'Mede o poder físico, a potência muscular e a capacidade atlética. Afeta ataques corpo a corpo, Luta, Atletismo e a capacidade de carga.',
  },
  {
    key: 'des',
    abbr: 'DES',
    name: 'Destreza',
    description:
      'Representa agilidade, reflexos e equilíbrio. Influencia ataques à distância, iniciativa, Esquiva, Acrobacia, Furtividade e Prestidigitação.',
  },
  {
    key: 'con',
    abbr: 'CON',
    name: 'Constituição',
    description:
      'Saúde, vigor e força vital. Determina a resistência a venenos, fadiga e a capacidade de suportar ferimentos.',
  },
  {
    key: 'int',
    abbr: 'INT',
    name: 'Inteligência',
    description:
      'Acuidade mental, memória e raciocínio. Rege Arcanismo, História, Investigação, Natureza e Religião.',
  },
  {
    key: 'sab',
    abbr: 'SAB',
    name: 'Sabedoria',
    description:
      'Percepção, intuição e sintonia com o mundo. Rege Adestrar Animais, Intuição, Medicina, Percepção e Sobrevivência.',
  },
  {
    key: 'car',
    abbr: 'CAR',
    name: 'Carisma',
    description:
      'Força de personalidade, presença e capacidade de influenciar. Rege Atuação, Enganação, Intimidação e Persuasão.',
  },
]

export const ATTR_BY_KEY = Object.fromEntries(ATTRIBUTES.map((a) => [a.key, a])) as Record<
  AttrKey,
  (typeof ATTRIBUTES)[number]
>

export const SKILLS: { id: string; name: string; attr: AttrKey; exclusive?: boolean }[] = [
  { id: 'atletismo', name: 'Atletismo', attr: 'for' },
  { id: 'luta', name: 'Luta', attr: 'for', exclusive: true },
  { id: 'acrobacia', name: 'Acrobacia', attr: 'des' },
  { id: 'esquiva', name: 'Esquiva', attr: 'des', exclusive: true },
  { id: 'furtividade', name: 'Furtividade', attr: 'des' },
  { id: 'prestidigitacao', name: 'Prestidigitação', attr: 'des' },
  { id: 'arcanismo', name: 'Arcanismo', attr: 'int' },
  { id: 'historia', name: 'História', attr: 'int' },
  { id: 'investigacao', name: 'Investigação', attr: 'int' },
  { id: 'natureza', name: 'Natureza', attr: 'int' },
  { id: 'religiao', name: 'Religião', attr: 'int' },
  { id: 'adestrar', name: 'Adestrar Animais', attr: 'sab' },
  { id: 'intuicao', name: 'Intuição', attr: 'sab' },
  { id: 'medicina', name: 'Medicina', attr: 'sab' },
  { id: 'percepcao', name: 'Percepção', attr: 'sab' },
  { id: 'sobrevivencia', name: 'Sobrevivência', attr: 'sab' },
  { id: 'atuacao', name: 'Atuação', attr: 'car' },
  { id: 'enganacao', name: 'Enganação', attr: 'car' },
  { id: 'intimidacao', name: 'Intimidação', attr: 'car' },
  { id: 'persuasao', name: 'Persuasão', attr: 'car' },
]

export const RARITIES: { key: RarityKey; label: string; color: string; className?: string }[] = [
  { key: 'comum', label: 'Comum', color: '#8b8b86' },
  { key: 'incomum', label: 'Incomum', color: '#6b8f3a' },
  { key: 'rara', label: 'Rara', color: '#2f6fd6' },
  { key: 'epica', label: 'Épica', color: '#9b59d0' },
  { key: 'lendaria', label: 'Lendária', color: '#f0a030' },
  { key: 'heroica', label: 'Heroica', color: '#e5283a' },
  { key: 'ancestral', label: 'Ancestral', color: '#1f9e6e' },
  { key: 'mitica', label: 'Mítica', color: '#e046b8' },
  { key: 'primordial', label: 'Primordial', color: '#ff6a1a' },
  { key: 'arcanus', label: 'Arcanus', color: '#22d3ee', className: 'rarity-arcanus' },
  { key: 'eterna', label: 'Eterna', color: '#f1d999', className: 'rarity-eterna' },
]

export const RARITY_BY_KEY = Object.fromEntries(RARITIES.map((r) => [r.key, r])) as Record<
  RarityKey,
  (typeof RARITIES)[number]
>

export const SPELL_LEVEL_LABELS = [
  'Truque',
  '1º Círculo',
  '2º Círculo',
  '3º Círculo',
  '4º Círculo',
  '5º Círculo',
  '6º Círculo',
  '7º Círculo',
  '8º Círculo',
  '9º Círculo',
]

export const uid = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}
