'use client'

import {
  Check,
  ChevronDown,
  Copy,
  Crown,
  ExternalLink,
  Flame,
  Heart,
  Loader2,
  Minus,
  Plus,
  Radio,
  Shield,
  Swords,
  Target,
  Trash2,
  User,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  createCampaign,
  deleteCampaign,
  fetchCampaignCharacters,
  fetchGmCampaigns,
  mapScalarCharacterRow,
  proficienciesToSkills,
  updateCharacterScalarFields,
  type DbCharacterRow,
} from '@/lib/rpg/db'
import { ATTRIBUTES, SKILLS, modifier, proficiencyBonus, signed, xpForLevel } from '@/lib/rpg/rules'
import type { AttrKey, Campaign, CharacterRecord, Profile } from '@/lib/rpg/types'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { GoldButton, IconButton, Modal, Panel, SectionTitle, Stepper, inputCls } from '../primitives'

export function GmScreenTab({
  profile,
  initialCampaigns,
  onOpenCharacter,
  openingCharacterId,
}: {
  profile: Profile
  initialCampaigns: Campaign[]
  onOpenCharacter: (characterId: string) => void | Promise<void>
  openingCharacterId?: string | null
}) {
  const supabase = useMemo(() => createClient(), [])
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns)
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(initialCampaigns[0]?.id ?? null)
  const [characters, setCharacters] = useState<CharacterRecord[]>([])
  const [loadingChars, setLoadingChars] = useState(false)
  const [realtimeConnected, setRealtimeConnected] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Rastreia campos pendentes de flush local por personagem para não sofrer sobrescrita de eco do Realtime
  const pendingPatchesRef = useRef<Map<string, Partial<DbCharacterRow>>>(new Map())
  const flushTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const recentWriteAtRef = useRef<Map<string, number>>(new Map())

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId) ?? null

  const refreshCampaigns = useCallback(async () => {
    try {
      const list = await fetchGmCampaigns(supabase, profile.id)
      setCampaigns(list)
      setActiveCampaignId((prev) => (prev && list.some((c) => c.id === prev) ? prev : (list[0]?.id ?? null)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar campanhas.')
    }
  }, [supabase, profile.id])

  const loadCharacters = useCallback(
    async (campaignId: string) => {
      setLoadingChars(true)
      setError(null)
      try {
        const list = await fetchCampaignCharacters(supabase, campaignId)
        setCharacters(list)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar personagens da mesa.')
      } finally {
        setLoadingChars(false)
      }
    },
    [supabase],
  )

  useEffect(() => {
    if (!activeCampaignId) {
      setCharacters([])
      return
    }
    loadCharacters(activeCampaignId)
  }, [activeCampaignId, loadCharacters])

  // Assinatura Supabase Realtime em tempo real para todos os personagens da campanha ativa
  useEffect(() => {
    if (!activeCampaignId) {
      setRealtimeConnected(false)
      return
    }

    const channel = supabase
      .channel(`gm-campaign-${activeCampaignId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'characters',
        },
        (payload) => {
          const newRow = payload.new as DbCharacterRow | undefined
          const oldRow = payload.old as DbCharacterRow | undefined

          if (payload.eventType === 'DELETE') {
            if (oldRow?.id) {
              setCharacters((prev) => prev.filter((c) => c.id !== oldRow.id))
            }
            return
          }

          if (!newRow?.id) return

          const belongsNow = newRow.campaign_id === activeCampaignId
          const belongedBefore = oldRow?.campaign_id === activeCampaignId

          // Jogador saiu desta campanha
          if (!belongsNow && belongedBefore) {
            setCharacters((prev) => prev.filter((c) => c.id !== newRow.id))
            return
          }

          if (!belongsNow) return

          // Se acabamos de salvar localmente para este personagem, evita jitter de eco
          const lastWrite = recentWriteAtRef.current.get(newRow.id) ?? 0
          const hasPending = pendingPatchesRef.current.has(newRow.id)
          if (hasPending || Date.now() - lastWrite < 600) {
            return
          }

          const mapped = mapScalarCharacterRow(newRow)

          setCharacters((prev) => {
            const exists = prev.some((c) => c.id === newRow.id)
            if (!exists) {
              // Personagem novo entrou na campanha — busca lista completa para trazer o display_name do jogador
              void loadCharacters(activeCampaignId)
              return prev
            }
            return prev.map((c) =>
              c.id === newRow.id
                ? {
                    ...c,
                    ...mapped,
                  }
                : c,
            )
          })
        },
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED')
      })

    return () => {
      setRealtimeConnected(false)
      void supabase.removeChannel(channel)
    }
  }, [activeCampaignId, supabase, loadCharacters])

  // Limpa timers ao desmontar
  useEffect(() => {
    const timers = flushTimersRef.current
    return () => {
      timers.forEach((t) => clearTimeout(t))
      timers.clear()
    }
  }, [])

  const scheduleCharacterPatch = useCallback(
    (characterId: string, dbPatch: Partial<DbCharacterRow>) => {
      const merged = {
        ...(pendingPatchesRef.current.get(characterId) ?? {}),
        ...dbPatch,
      }
      pendingPatchesRef.current.set(characterId, merged)

      const existingTimer = flushTimersRef.current.get(characterId)
      if (existingTimer) clearTimeout(existingTimer)

      const timer = setTimeout(async () => {
        const toSend = pendingPatchesRef.current.get(characterId)
        pendingPatchesRef.current.delete(characterId)
        flushTimersRef.current.delete(characterId)
        if (!toSend) return

        recentWriteAtRef.current.set(characterId, Date.now())
        try {
          await updateCharacterScalarFields(supabase, characterId, toSend)
          recentWriteAtRef.current.set(characterId, Date.now())
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Erro ao sincronizar alteração.')
          if (activeCampaignId) void loadCharacters(activeCampaignId)
        }
      }, 220)

      flushTimersRef.current.set(characterId, timer)
    },
    [supabase, activeCampaignId, loadCharacters],
  )

  const mutateCharacter = useCallback(
    (characterId: string, updater: (prev: CharacterRecord) => CharacterRecord, dbPatch: Partial<DbCharacterRow>) => {
      setCharacters((prev) => prev.map((c) => (c.id === characterId ? updater(c) : c)))
      scheduleCharacterPatch(characterId, dbPatch)
    },
    [scheduleCharacterPatch],
  )

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true)
    setError(null)
    try {
      const created = await createCampaign(supabase, profile.id, newName, newDesc)
      setCampaigns((prev) => [...prev, created])
      setActiveCampaignId(created.id)
      setNewName('')
      setNewDesc('')
      setCreateOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a campanha.')
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteCampaign = async () => {
    if (!activeCampaign) return
    const ok = window.confirm(
      `Excluir a campanha "${activeCampaign.name}"? As fichas dos jogadores continuarão existindo, apenas serão desvinculadas da mesa.`,
    )
    if (!ok) return
    try {
      await deleteCampaign(supabase, activeCampaign.id)
      await refreshCampaigns()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir campanha.')
    }
  }

  const copyInviteCode = async () => {
    if (!activeCampaign) return
    try {
      await navigator.clipboard.writeText(activeCampaign.inviteCode)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      // Fallback silencioso
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Panel className="p-4 sm:p-6">
        <SectionTitle
          icon={<Crown className="size-5" aria-hidden />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {activeCampaign && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                    realtimeConnected
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                      : 'border-primary/30 bg-background/60 text-muted-foreground',
                  )}
                >
                  <Radio className={cn('size-3', realtimeConnected && 'animate-pulse')} aria-hidden />
                  {realtimeConnected ? 'Tempo Real Ativo' : 'Conectando...'}
                </span>
              )}
              <GoldButton onClick={() => setCreateOpen(true)}>
                <Plus className="size-3.5" aria-hidden />
                Nova Campanha
              </GoldButton>
            </div>
          }
          className="mb-3"
        >
          Escudo do Mestre
        </SectionTitle>

        <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
          Acompanhe e edite PV, PD, Atributos, XP e Perícias dos personagens da sua mesa em tempo real. Todas as alterações refletem instantaneamente na tela dos jogadores.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-blood/60 bg-blood/15 px-3.5 py-2.5 text-xs text-[#ff8a92]"
          >
            {error}
          </div>
        )}

        {campaigns.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-primary/30 bg-background/40 px-6 py-10 text-center">
            <Crown className="size-10 text-primary/60" aria-hidden />
            <div>
              <h3 className="font-serif text-lg font-semibold text-primary">Nenhuma campanha criada</h3>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Crie uma campanha para gerar um código de convite exclusivo. Seus jogadores poderão vincular suas fichas usando esse código.
              </p>
            </div>
            <GoldButton onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" aria-hidden />
              Criar Minha Primeira Campanha
            </GoldButton>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-md border border-primary/25 bg-background/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="gm-campaign-select" className="font-serif text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Campanha Ativa
                </label>
                <select
                  id="gm-campaign-select"
                  value={activeCampaignId ?? ''}
                  onChange={(e) => setActiveCampaignId(e.target.value)}
                  className={cn(inputCls, 'min-w-52 py-1.5 font-serif font-semibold')}
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {activeCampaign?.description && (
                <p className="max-w-sm text-xs text-muted-foreground">{activeCampaign.description}</p>
              )}
            </div>

            {activeCampaign && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-card px-3 py-1.5">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Código:</span>
                  <code className="font-mono text-sm font-bold tracking-widest text-primary">
                    {activeCampaign.inviteCode}
                  </code>
                  <button
                    type="button"
                    onClick={copyInviteCode}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                    title="Copiar código de convite"
                  >
                    {copiedCode ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                    <span className="sr-only">Copiar código</span>
                  </button>
                </div>
                <IconButton
                  label="Excluir campanha"
                  onClick={handleDeleteCampaign}
                  className="hover:text-[#ff5a64]"
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            )}
          </div>
        )}
      </Panel>

      {activeCampaign && (
        <section>
          <SectionTitle
            icon={<Users className="size-5" aria-hidden />}
            action={
              <span className="text-xs text-muted-foreground">
                {characters.length} {characters.length === 1 ? 'personagem vinculado' : 'personagens vinculados'}
              </span>
            }
          >
            Grupo de Aventureiros
          </SectionTitle>

          {loadingChars ? (
            <Panel className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
              Carregando fichas da campanha...
            </Panel>
          ) : characters.length === 0 ? (
            <Panel className="py-12 text-center">
              <p className="font-serif text-base text-primary">Nenhum personagem vinculado ainda</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Compartilhe o código{' '}
                <strong className="font-mono tracking-widest text-primary">{activeCampaign.inviteCode}</strong>{' '}
                com seus jogadores para que vinculem suas fichas à campanha.
              </p>
            </Panel>
          ) : (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {characters.map((char) => (
                <GmCharacterCard
                  key={char.id}
                  character={char}
                  onMutate={mutateCharacter}
                  onOpenFullSheet={() => onOpenCharacter(char.id)}
                  opening={openingCharacterId === char.id}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nova Campanha">
        <form onSubmit={handleCreateCampaign} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="camp-name" className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Nome da Campanha
            </label>
            <input
              id="camp-name"
              type="text"
              required
              placeholder="Ex.: As Crônicas de Valdris"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="camp-desc" className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Descrição (opcional)
            </label>
            <textarea
              id="camp-desc"
              rows={3}
              placeholder="Breve sinopse ou notas da mesa..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className={cn(inputCls, 'resize-y')}
            />
          </div>
          <div className="flex justify-end gap-2">
            <GoldButton variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancelar
            </GoldButton>
            <GoldButton type="submit" disabled={creating || !newName.trim()}>
              {creating ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  Criando...
                </>
              ) : (
                'Criar Campanha'
              )}
            </GoldButton>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function GmCharacterCard({
  character,
  onMutate,
  onOpenFullSheet,
  opening = false,
}: {
  character: CharacterRecord
  onMutate: (
    characterId: string,
    updater: (prev: CharacterRecord) => CharacterRecord,
    dbPatch: Partial<DbCharacterRow>,
  ) => void
  onOpenFullSheet: () => void
  opening?: boolean
}) {
  const [skillsOpen, setSkillsOpen] = useState(false)
  const [xpDelta, setXpDelta] = useState('')
  const prof = proficiencyBonus(character.level)
  const nextXp = character.level < 20 ? xpForLevel(character.level + 1) : null

  const setHp = (current: number, max: number) => {
    const safeMax = Math.max(0, max)
    const safeCurr = Math.max(0, Math.min(safeMax, current))
    onMutate(
      character.id,
      (prev) => ({ ...prev, hp: { current: safeCurr, max: safeMax } }),
      { hp_current: safeCurr, hp_max: safeMax },
    )
  }

  const setPd = (current: number, max: number) => {
    const safeMax = Math.max(0, max)
    const safeCurr = Math.max(0, Math.min(safeMax, current))
    onMutate(
      character.id,
      (prev) => ({ ...prev, pd: { current: safeCurr, max: safeMax } }),
      { pd_current: safeCurr, pd_max: safeMax },
    )
  }

  const setLevel = (level: number) => {
    const safe = Math.min(20, Math.max(1, level))
    onMutate(character.id, (prev) => ({ ...prev, level: safe }), { level: safe })
  }

  const setXp = (xp: number) => {
    const safe = Math.max(0, Math.floor(xp))
    onMutate(character.id, (prev) => ({ ...prev, xp: safe }), { xp: safe })
  }

  const applyXpDelta = () => {
    const n = Number(xpDelta)
    if (!Number.isFinite(n) || n === 0) return
    setXp(character.xp + n)
    setXpDelta('')
  }

  const ATTR_DB_COLUMN: Record<AttrKey, keyof DbCharacterRow> = {
    for: 'str',
    des: 'dex',
    con: 'con',
    int: 'int',
    sab: 'wis',
    car: 'cha',
  }

  const setAttr = (key: AttrKey, value: number) => {
    const safe = Math.min(30, Math.max(1, value))
    const col = ATTR_DB_COLUMN[key]
    onMutate(
      character.id,
      (prev) => ({ ...prev, attributes: { ...prev.attributes, [key]: safe } }),
      { [col]: safe } as Partial<DbCharacterRow>,
    )
  }

  const toggleSkill = (skillId: string) => {
    const nextProfs = character.proficiencies.includes(skillId)
      ? character.proficiencies.filter((id) => id !== skillId)
      : [...character.proficiencies, skillId]
    onMutate(
      character.id,
      (prev) => ({ ...prev, proficiencies: nextProfs }),
      { skills: proficienciesToSkills(nextProfs) },
    )
  }

  const hpPct = character.hp.max > 0 ? Math.min(100, (character.hp.current / character.hp.max) * 100) : 0
  const pdPct = character.pd.max > 0 ? Math.min(100, (character.pd.current / character.pd.max) * 100) : 0

  return (
    <Panel as="article" className="flex flex-col gap-4 p-4 sm:p-5">
      {/* Cabeçalho do personagem */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/20 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="size-14 shrink-0 overflow-hidden rounded-md border border-primary/50 bg-background">
            {character.portrait ? (
              <img src={character.portrait} alt={character.name} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center">
                <User className="size-6 text-primary/40" aria-hidden />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-serif text-lg font-bold">
              <span className="gold-text">{character.name}</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              {[character.race, character.klass].filter(Boolean).join(' • ') || 'Sem raça/classe'}
            </p>
            {character.ownerName && (
              <p className="mt-0.5 text-[11px] text-primary/80">Jogador: {character.ownerName}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-serif text-[11px] uppercase tracking-wider text-muted-foreground">Nv.</span>
          <Stepper label={`Nível de ${character.name}`} value={character.level} min={1} max={20} onChange={setLevel} />
          <span className="rounded border border-primary/30 bg-background/60 px-2 py-1 text-xs font-bold text-primary">
            Prof {signed(prof)}
          </span>
          <GoldButton
            variant="outline"
            onClick={onOpenFullSheet}
            disabled={opening}
            className="px-2.5 py-1.5"
          >
            {opening ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                Abrindo...
              </>
            ) : (
              <>
                <ExternalLink className="size-3.5" aria-hidden />
                Abrir Ficha Completa
              </>
            )}
          </GoldButton>
        </div>
      </div>

      {/* PV e PD */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CompactVitalControl
          label="PV"
          icon={<Heart className="size-3.5 text-[#e0414b]" aria-hidden />}
          current={character.hp.current}
          max={character.hp.max}
          pct={hpPct}
          fill="bg-gradient-to-r from-[#5c0d13] via-blood to-[#e0414b]"
          onChange={setHp}
        />
        <CompactVitalControl
          label="PD"
          icon={<Flame className="size-3.5 text-[#7fb2e5]" aria-hidden />}
          current={character.pd.current}
          max={character.pd.max}
          pct={pdPct}
          fill="bg-gradient-to-r from-[#1b3a5c] via-mystic to-[#e0a94a]"
          onChange={setPd}
        />
      </div>

      {/* XP */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/20 bg-background/40 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground">XP</span>
          <input
            aria-label={`XP de ${character.name}`}
            type="number"
            min={0}
            value={character.xp}
            onChange={(e) => setXp(Number(e.target.value) || 0)}
            className="w-24 rounded border border-primary/25 bg-background px-2 py-1 text-sm font-bold tabular-nums focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          {nextXp && (
            <span className="text-xs tabular-nums text-muted-foreground">/ {nextXp.toLocaleString('pt-BR')}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            aria-label={`Somar ou subtrair XP de ${character.name}`}
            type="number"
            placeholder="± XP"
            value={xpDelta}
            onChange={(e) => setXpDelta(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyXpDelta()
              }
            }}
            className={cn(inputCls, 'w-20 py-1 text-xs')}
          />
          <GoldButton variant="outline" onClick={applyXpDelta} className="px-2 py-1">
            Aplicar
          </GoldButton>
        </div>
      </div>

      {/* Os 6 Atributos */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 font-serif text-xs font-semibold uppercase tracking-wider text-primary/90">
          <Shield className="size-3.5" aria-hidden />
          Atributos
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {ATTRIBUTES.map((a) => {
            const val = character.attributes[a.key]
            const mod = modifier(val)
            return (
              <div
                key={a.key}
                className="flex flex-col items-center gap-1 rounded-md border border-primary/25 bg-background/50 px-2 py-2"
              >
                <span className="font-serif text-[10px] font-bold tracking-widest text-primary/80">{a.abbr}</span>
                <span className="font-serif text-lg font-bold leading-none text-foreground">{signed(mod)}</span>
                <input
                  aria-label={`${a.name} de ${character.name}`}
                  type="number"
                  min={1}
                  max={30}
                  value={val}
                  onChange={(e) => setAttr(a.key, Number(e.target.value) || 1)}
                  className="mt-0.5 w-12 rounded border border-primary/30 bg-card py-0.5 text-center text-xs font-semibold tabular-nums focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* Perícias (19 perícias incluindo Luta) */}
      <div className="rounded-md border border-primary/20 bg-background/40">
        <button
          type="button"
          aria-expanded={skillsOpen}
          onClick={() => setSkillsOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left font-serif text-xs font-semibold uppercase tracking-wider text-primary hover:bg-primary/5"
        >
          <span className="flex items-center gap-1.5">
            <Target className="size-3.5" aria-hidden />
            Perícias ({character.proficiencies.length} / {SKILLS.length} proficientes)
          </span>
          <ChevronDown className={cn('size-4 transition-transform', skillsOpen && 'rotate-180')} aria-hidden />
        </button>

        {skillsOpen && (
          <div className="grid grid-cols-1 gap-1.5 border-t border-primary/15 p-3 sm:grid-cols-2">
            {SKILLS.map((s) => {
              const proficient = character.proficiencies.includes(s.id)
              const total = modifier(character.attributes[s.attr]) + (proficient ? prof : 0)
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={proficient}
                  onClick={() => toggleSkill(s.id)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left text-xs transition',
                    s.exclusive
                      ? 'border-primary/60 bg-primary/10 hover:border-primary'
                      : 'border-primary/15 bg-card/60 hover:border-primary/40',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden
                      className={cn(
                        'flex size-3.5 shrink-0 items-center justify-center rounded-full border',
                        proficient ? 'border-primary bg-primary' : 'border-muted-foreground/50',
                      )}
                    >
                      {proficient && <span className="size-1 rounded-full bg-primary-foreground" />}
                    </span>
                    <span className={cn('truncate', s.exclusive && 'font-serif font-bold text-primary')}>
                      {s.name}
                    </span>
                    {s.exclusive && <Swords className="size-3 shrink-0 text-primary" aria-hidden />}
                  </span>
                  <span className={cn('font-serif text-sm font-bold tabular-nums', proficient ? 'text-primary' : 'text-foreground/75')}>
                    {signed(total)}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </Panel>
  )
}

function CompactVitalControl({
  label,
  icon,
  current,
  max,
  pct,
  fill,
  onChange,
}: {
  label: string
  icon: React.ReactNode
  current: number
  max: number
  pct: number
  fill: string
  onChange: (current: number, max: number) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 font-serif font-semibold text-foreground/90">
          {icon}
          {label}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={`Diminuir ${label}`}
          onClick={() => onChange(current - 1, max)}
          className="flex size-8 shrink-0 items-center justify-center rounded border border-primary/30 bg-background text-foreground transition active:scale-95 hover:border-primary hover:text-primary"
        >
          <Minus className="size-3.5" />
        </button>
        <div className="relative h-8 flex-1 overflow-hidden rounded border border-primary/40 bg-background">
          <div className={cn('h-full transition-[width] duration-300', fill)} style={{ width: `${pct}%` }} />
          <div className="absolute inset-0 flex items-center justify-center gap-0.5 text-sm font-bold tabular-nums [text-shadow:0_1px_2px_rgb(0_0_0/0.9)]">
            <input
              aria-label={`${label} atual`}
              type="number"
              value={current}
              onChange={(e) => onChange(Number(e.target.value) || 0, max)}
              className="w-10 bg-transparent text-right focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-muted-foreground">/</span>
            <input
              aria-label={`${label} máximo`}
              type="number"
              value={max}
              onChange={(e) => onChange(current, Number(e.target.value) || 0)}
              className="w-10 bg-transparent text-left focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
        </div>
        <button
          type="button"
          aria-label={`Aumentar ${label}`}
          onClick={() => onChange(current + 1, max)}
          className="flex size-8 shrink-0 items-center justify-center rounded border border-primary/30 bg-background text-foreground transition active:scale-95 hover:border-primary hover:text-primary"
        >
          <Plus className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
