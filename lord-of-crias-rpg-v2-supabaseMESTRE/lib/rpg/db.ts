import type { SupabaseClient, User } from '@supabase/supabase-js'
import { RARITY_BY_KEY, SKILLS } from './rules'
import type {
  Ability,
  Attack,
  Campaign,
  Character,
  CharacterRecord,
  Item,
  Profile,
  RarityKey,
  Relationship,
  Spell,
  UserRole,
} from './types'

export interface DbCharacterRow {
  id: string
  user_id: string
  campaign_id: string | null
  name: string
  race: string
  klass: string
  origin: string
  avatar_url: string | null
  level: number
  xp: number
  hp_current: number
  hp_max: number
  pd_current: number
  pd_max: number
  death_save_successes: number
  death_save_failures: number
  str: number
  dex: number
  con: number
  int: number
  wis: number
  cha: number
  speed: number | string
  defense_armor: number
  defense_shield: number
  defense_other: number
  history: string
  personality: string
  goals: string
  motivations: string
  gold_po: number
  silver_pp: number
  copper_pc: number
  skills: Record<string, boolean> | null
  created_at?: string
  updated_at?: string
}

export interface DbAttackRow {
  id: string
  character_id: string
  name: string
  image_url: string | null
  damage: string
  damage_type: string
  attack_bonus: string
  range: string
  sort_order: number
}

export interface DbRelationshipRow {
  id: string
  character_id: string
  name: string
  image_url: string | null
  description: string
  points: number
  used_in_scene: boolean
  sort_order: number
}

export interface DbAbilityRow {
  id: string
  character_id: string
  name: string
  kind: 'ativa' | 'passiva'
  ability_type: string
  description: string
  image_url: string | null
  damage: string | null
  damage_type: string | null
  pd_cost: number | null
  effects: string
  sort_order: number
}

export interface DbSpellRow {
  id: string
  character_id: string
  name: string
  level: number
  description: string
  image_url: string | null
  pd_cost: number
  damage: string | null
  effects: string
  range: string
  duration: string
  sort_order: number
}

export interface DbInventoryRow {
  id: string
  character_id: string
  name: string
  image_url: string | null
  description: string
  weight: number | string
  quantity: number
  rarity: string
  sort_order: number
}

interface DbCampaignJoin {
  id: string
  name: string
  invite_code: string
}

interface DbProfileJoin {
  display_name: string
}

interface DbCharacterFullRow extends DbCharacterRow {
  character_attacks?: DbAttackRow[] | null
  character_relationships?: DbRelationshipRow[] | null
  character_abilities?: DbAbilityRow[] | null
  character_spells?: DbSpellRow[] | null
  character_inventory?: DbInventoryRow[] | null
  campaigns?: DbCampaignJoin | DbCampaignJoin[] | null
  profiles?: DbProfileJoin | DbProfileJoin[] | null
}

const VALID_SKILL_IDS = new Set(SKILLS.map((s) => s.id))

export function skillsToProficiencies(skills: Record<string, boolean> | null | undefined): string[] {
  if (!skills || typeof skills !== 'object') return []
  return Object.entries(skills)
    .filter(([id, val]) => Boolean(val) && VALID_SKILL_IDS.has(id))
    .map(([id]) => id)
}

export function proficienciesToSkills(proficiencies: string[]): Record<string, boolean> {
  const set = new Set(proficiencies)
  const map: Record<string, boolean> = {}
  for (const s of SKILLS) {
    map[s.id] = set.has(s.id)
  }
  return map
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | undefined {
  if (!val) return undefined
  return Array.isArray(val) ? val[0] : val
}

function byOrder<T extends { sort_order?: number }>(list: T[] | null | undefined): T[] {
  if (!list) return []
  return [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
}

export function mapAttackRow(r: DbAttackRow): Attack {
  return {
    id: r.id,
    name: r.name,
    bonus: r.attack_bonus,
    damage: r.damage,
    damageType: r.damage_type,
    range: r.range,
    image: r.image_url ?? undefined,
  }
}

export function mapRelationshipRow(r: DbRelationshipRow): Relationship {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    image: r.image_url ?? undefined,
    points: r.points,
    used: r.used_in_scene,
  }
}

export function mapAbilityRow(r: DbAbilityRow): Ability {
  return {
    id: r.id,
    name: r.name,
    kind: r.kind === 'passiva' ? 'passiva' : 'ativa',
    type: r.ability_type,
    description: r.description,
    effects: r.effects,
    pdCost: r.pd_cost ?? undefined,
    damage: r.damage ?? undefined,
    damageType: r.damage_type ?? undefined,
    image: r.image_url ?? undefined,
  }
}

export function mapSpellRow(r: DbSpellRow): Spell {
  return {
    id: r.id,
    name: r.name,
    level: r.level,
    image: r.image_url ?? undefined,
    pdCost: r.pd_cost,
    damage: r.damage ?? undefined,
    range: r.range,
    duration: r.duration,
    description: r.description,
    effects: r.effects,
  }
}

export function mapInventoryRow(r: DbInventoryRow): Item {
  const rarity: RarityKey = RARITY_BY_KEY[r.rarity as RarityKey] ? (r.rarity as RarityKey) : 'comum'
  return {
    id: r.id,
    name: r.name,
    image: r.image_url ?? undefined,
    description: r.description,
    weight: Number(r.weight) || 0,
    quantity: r.quantity,
    rarity,
  }
}

export function mapScalarCharacterRow(row: DbCharacterRow): Omit<
  CharacterRecord,
  'attacks' | 'relationships' | 'abilities' | 'spells' | 'items' | 'campaignName' | 'campaignInviteCode' | 'ownerName'
> {
  return {
    id: row.id,
    userId: row.user_id,
    campaignId: row.campaign_id,
    name: row.name,
    race: row.race,
    klass: row.klass,
    origin: row.origin,
    portrait: row.avatar_url ?? undefined,
    level: row.level,
    xp: row.xp,
    hp: { current: row.hp_current, max: row.hp_max },
    pd: { current: row.pd_current, max: row.pd_max },
    deathSaves: {
      successes: row.death_save_successes,
      failures: row.death_save_failures,
    },
    attributes: {
      for: row.str,
      des: row.dex,
      con: row.con,
      int: row.int,
      sab: row.wis,
      car: row.cha,
    },
    speed: Number(row.speed) || 0,
    defense: {
      armor: row.defense_armor,
      shield: row.defense_shield,
      other: row.defense_other,
    },
    identity: {
      history: row.history,
      personality: row.personality,
      goals: row.goals,
      motivations: row.motivations,
    },
    proficiencies: skillsToProficiencies(row.skills),
    coins: {
      po: row.gold_po,
      pp: row.silver_pp,
      pc: row.copper_pc,
    },
  }
}

export function mapFullCharacterRow(row: DbCharacterFullRow): CharacterRecord {
  const campaign = unwrapSingle(row.campaigns)
  const owner = unwrapSingle(row.profiles)
  return {
    ...mapScalarCharacterRow(row),
    campaignName: campaign?.name,
    campaignInviteCode: campaign?.invite_code,
    ownerName: owner?.display_name,
    attacks: byOrder(row.character_attacks).map(mapAttackRow),
    relationships: byOrder(row.character_relationships).map(mapRelationshipRow),
    abilities: byOrder(row.character_abilities).map(mapAbilityRow),
    spells: byOrder(row.character_spells).map(mapSpellRow),
    items: byOrder(row.character_inventory).map(mapInventoryRow),
  }
}

export function characterKeyToDbColumns<K extends keyof Character>(
  key: K,
  value: Character[K],
): Partial<DbCharacterRow> | null {
  switch (key) {
    case 'name':
      return { name: value as string }
    case 'race':
      return { race: value as string }
    case 'klass':
      return { klass: value as string }
    case 'origin':
      return { origin: value as string }
    case 'portrait':
      return { avatar_url: (value as string | undefined) ?? null }
    case 'level':
      return { level: value as number }
    case 'xp':
      return { xp: value as number }
    case 'hp': {
      const hp = value as Character['hp']
      return { hp_current: hp.current, hp_max: hp.max }
    }
    case 'pd': {
      const pd = value as Character['pd']
      return { pd_current: pd.current, pd_max: pd.max }
    }
    case 'deathSaves': {
      const ds = value as Character['deathSaves']
      return { death_save_successes: ds.successes, death_save_failures: ds.failures }
    }
    case 'attributes': {
      const a = value as Character['attributes']
      return {
        str: a.for,
        dex: a.des,
        con: a.con,
        int: a.int,
        wis: a.sab,
        cha: a.car,
      }
    }
    case 'speed':
      return { speed: value as number }
    case 'defense': {
      const d = value as Character['defense']
      return {
        defense_armor: d.armor,
        defense_shield: d.shield,
        defense_other: d.other,
      }
    }
    case 'identity': {
      const id = value as Character['identity']
      return {
        history: id.history,
        personality: id.personality,
        goals: id.goals,
        motivations: id.motivations,
      }
    }
    case 'proficiencies':
      return { skills: proficienciesToSkills(value as string[]) }
    case 'coins': {
      const c = value as Character['coins']
      return { gold_po: c.po, silver_pp: c.pp, copper_pc: c.pc }
    }
    default:
      return null
  }
}

export async function ensureProfile(supabase: SupabaseClient, user: User): Promise<Profile> {
  const { data } = await supabase
    .from('profiles')
    .select('id, display_name, role')
    .eq('id', user.id)
    .maybeSingle()

  if (data) {
    return {
      id: data.id,
      displayName: data.display_name || user.email?.split('@')[0] || 'Aventureiro',
      role: data.role === 'gm' ? 'gm' : 'player',
    }
  }

  const fallbackName =
    (typeof user.user_metadata?.display_name === 'string' && user.user_metadata.display_name.trim()) ||
    user.email?.split('@')[0] ||
    'Aventureiro'
  const fallbackRole: UserRole = user.user_metadata?.role === 'gm' ? 'gm' : 'player'

  const { data: inserted } = await supabase
    .from('profiles')
    .upsert({ id: user.id, display_name: fallbackName, role: fallbackRole }, { onConflict: 'id' })
    .select('id, display_name, role')
    .single()

  return {
    id: inserted?.id ?? user.id,
    displayName: inserted?.display_name ?? fallbackName,
    role: inserted?.role === 'gm' ? 'gm' : fallbackRole,
  }
}

const CHARACTER_FULL_SELECT = `
  *,
  character_attacks(*),
  character_relationships(*),
  character_abilities(*),
  character_spells(*),
  character_inventory(*),
  campaigns(id, name, invite_code)
`

export async function fetchUserCharacters(
  supabase: SupabaseClient,
  userId: string,
): Promise<CharacterRecord[]> {
  const { data, error } = await supabase
    .from('characters')
    .select(CHARACTER_FULL_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  return ((data ?? []) as unknown as DbCharacterFullRow[]).map(mapFullCharacterRow)
}

export async function fetchCharacterById(
  supabase: SupabaseClient,
  characterId: string,
): Promise<CharacterRecord> {
  const { data, error } = await supabase
    .from('characters')
    .select(`
      ${CHARACTER_FULL_SELECT},
      profiles:user_id(display_name)
    `)
    .eq('id', characterId)
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Não foi possível carregar a ficha do personagem.')
  }

  return mapFullCharacterRow(data as unknown as DbCharacterFullRow)
}

export interface CreateCharacterInput {
  name: string
  race?: string
  klass?: string
  origin?: string
  portrait?: string
  hpMax?: number
  pdMax?: number
  inviteCode?: string
}

export async function createCharacter(
  supabase: SupabaseClient,
  userId: string,
  input: CreateCharacterInput,
): Promise<CharacterRecord> {
  const hpMax = Math.max(1, input.hpMax ?? 10)
  const pdMax = Math.max(0, input.pdMax ?? 5)

  const { data, error } = await supabase
    .from('characters')
    .insert({
      user_id: userId,
      name: input.name.trim() || 'Novo Aventureiro',
      race: input.race?.trim() ?? '',
      klass: input.klass?.trim() ?? '',
      origin: input.origin?.trim() ?? '',
      avatar_url: input.portrait || null,
      level: 1,
      xp: 0,
      hp_current: hpMax,
      hp_max: hpMax,
      pd_current: pdMax,
      pd_max: pdMax,
      skills: proficienciesToSkills([]),
    })
    .select(CHARACTER_FULL_SELECT)
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Não foi possível criar o personagem.')
  }

  let record = mapFullCharacterRow(data as unknown as DbCharacterFullRow)

  if (input.inviteCode?.trim()) {
    try {
      const linked = await joinCampaignByCode(supabase, record.id, input.inviteCode.trim())
      record = {
        ...record,
        campaignId: linked.campaignId,
        campaignName: linked.campaignName,
        campaignInviteCode: linked.inviteCode,
      }
    } catch {
      // Personagem já foi criado; erro de código inválido pode ser corrigido depois no modal de mesa.
    }
  }

  return record
}

export async function deleteCharacter(supabase: SupabaseClient, characterId: string): Promise<void> {
  const { error } = await supabase.from('characters').delete().eq('id', characterId)
  if (error) throw new Error(error.message)
}

export async function updateCharacterScalarFields(
  supabase: SupabaseClient,
  characterId: string,
  patch: Partial<DbCharacterRow>,
): Promise<void> {
  if (Object.keys(patch).length === 0) return
  const { error } = await supabase.from('characters').update(patch).eq('id', characterId)
  if (error) throw new Error(error.message)
}

type CollectionKey = 'attacks' | 'relationships' | 'abilities' | 'spells' | 'items'

const TABLE_BY_COLLECTION: Record<CollectionKey, string> = {
  attacks: 'character_attacks',
  relationships: 'character_relationships',
  abilities: 'character_abilities',
  spells: 'character_spells',
  items: 'character_inventory',
}

function serializeCollectionItem(
  collection: CollectionKey,
  characterId: string,
  item: Attack | Relationship | Ability | Spell | Item,
  sortOrder: number,
): Record<string, unknown> {
  switch (collection) {
    case 'attacks': {
      const a = item as Attack
      return {
        id: a.id,
        character_id: characterId,
        name: a.name,
        image_url: a.image ?? null,
        damage: a.damage,
        damage_type: a.damageType,
        attack_bonus: a.bonus,
        range: a.range,
        sort_order: sortOrder,
      }
    }
    case 'relationships': {
      const r = item as Relationship
      return {
        id: r.id,
        character_id: characterId,
        name: r.name,
        image_url: r.image ?? null,
        description: r.description,
        points: r.points,
        used_in_scene: r.used,
        sort_order: sortOrder,
      }
    }
    case 'abilities': {
      const ab = item as Ability
      return {
        id: ab.id,
        character_id: characterId,
        name: ab.name,
        kind: ab.kind,
        ability_type: ab.type,
        description: ab.description,
        image_url: ab.image ?? null,
        damage: ab.damage ?? null,
        damage_type: ab.damageType ?? null,
        pd_cost: ab.pdCost ?? null,
        effects: ab.effects,
        sort_order: sortOrder,
      }
    }
    case 'spells': {
      const s = item as Spell
      return {
        id: s.id,
        character_id: characterId,
        name: s.name,
        level: s.level,
        description: s.description,
        image_url: s.image ?? null,
        pd_cost: s.pdCost,
        damage: s.damage ?? null,
        effects: s.effects,
        range: s.range,
        duration: s.duration,
        sort_order: sortOrder,
      }
    }
    case 'items': {
      const it = item as Item
      return {
        id: it.id,
        character_id: characterId,
        name: it.name,
        image_url: it.image ?? null,
        description: it.description,
        weight: it.weight,
        quantity: it.quantity,
        rarity: it.rarity,
        sort_order: sortOrder,
      }
    }
  }
}

export async function syncCollectionDiff<K extends CollectionKey>(
  supabase: SupabaseClient,
  characterId: string,
  collection: K,
  prevList: Character[K],
  nextList: Character[K],
): Promise<void> {
  const table = TABLE_BY_COLLECTION[collection]
  const prevMap = new Map(prevList.map((item) => [item.id, item]))
  const nextIds = new Set(nextList.map((item) => item.id))

  const removedIds = prevList.filter((item) => !nextIds.has(item.id)).map((item) => item.id)

  const changedRows: Record<string, unknown>[] = []
  nextList.forEach((item, index) => {
    const prev = prevMap.get(item.id)
    if (!prev || JSON.stringify(prev) !== JSON.stringify(item)) {
      changedRows.push(serializeCollectionItem(collection, characterId, item, index))
    }
  })

  if (removedIds.length > 0) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('character_id', characterId)
      .in('id', removedIds)
    if (error) throw new Error(error.message)
  }

  if (changedRows.length > 0) {
    const { error } = await supabase.from(table).upsert(changedRows, { onConflict: 'id' })
    if (error) throw new Error(error.message)
  }
}

export async function joinCampaignByCode(
  supabase: SupabaseClient,
  characterId: string,
  inviteCode: string,
): Promise<{ campaignId: string; campaignName: string; inviteCode: string }> {
  const { data, error } = await supabase.rpc('join_campaign_by_code', {
    p_character_id: characterId,
    p_invite_code: inviteCode.trim().toUpperCase(),
  })

  if (error || !data) {
    throw new Error(error?.message || 'Código de convite inválido.')
  }

  const payload = data as { campaign_id: string; campaign_name: string; invite_code: string }
  return {
    campaignId: payload.campaign_id,
    campaignName: payload.campaign_name,
    inviteCode: payload.invite_code,
  }
}

export async function leaveCampaign(supabase: SupabaseClient, characterId: string): Promise<void> {
  const { error } = await supabase
    .from('characters')
    .update({ campaign_id: null })
    .eq('id', characterId)
  if (error) throw new Error(error.message)
}

export async function fetchGmCampaigns(
  supabase: SupabaseClient,
  gmUserId: string,
): Promise<Campaign[]> {
  const { data, error } = await supabase
    .from('campaigns')
    .select('id, name, description, gm_user_id, invite_code')
    .eq('gm_user_id', gmUserId)
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message)

  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    gmUserId: c.gm_user_id,
    inviteCode: c.invite_code,
  }))
}

export async function createCampaign(
  supabase: SupabaseClient,
  gmUserId: string,
  name: string,
  description = '',
): Promise<Campaign> {
  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      gm_user_id: gmUserId,
      name: name.trim(),
      description: description.trim(),
    })
    .select('id, name, description, gm_user_id, invite_code')
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Não foi possível criar a campanha.')
  }

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    gmUserId: data.gm_user_id,
    inviteCode: data.invite_code,
  }
}

export async function deleteCampaign(supabase: SupabaseClient, campaignId: string): Promise<void> {
  const { error } = await supabase.from('campaigns').delete().eq('id', campaignId)
  if (error) throw new Error(error.message)
}

export async function fetchCampaignCharacters(
  supabase: SupabaseClient,
  campaignId: string,
): Promise<CharacterRecord[]> {
  const { data, error } = await supabase
    .from('characters')
    .select(`
      *,
      profiles:user_id(display_name),
      campaigns(id, name, invite_code)
    `)
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message)

  return ((data ?? []) as unknown as DbCharacterFullRow[]).map(mapFullCharacterRow)
}
