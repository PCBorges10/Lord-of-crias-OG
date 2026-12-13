'use client'

import { Crown, Link2, Loader2, Plus, Swords, Unlink } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  characterKeyToDbColumns,
  createCharacter,
  deleteCharacter,
  joinCampaignByCode,
  leaveCampaign,
  mapScalarCharacterRow,
  syncCollectionDiff,
  updateCharacterScalarFields,
  type DbCharacterRow,
} from '@/lib/rpg/db'
import type { Campaign, Character, CharacterRecord, CharacterUpdater, Profile } from '@/lib/rpg/types'
import { createClient } from '@/lib/supabase/client'
import { FormModal } from './form-modal'
import { MobileNav, TopNav, type TabKey } from './nav'
import { GoldButton, Modal, Panel, inputCls } from './primitives'
import { AbilitiesTab } from './tabs/abilities-tab'
import { GmScreenTab } from './tabs/gm-screen-tab'
import { IdentityTab } from './tabs/identity-tab'
import { InventoryTab } from './tabs/inventory-tab'
import { OverviewTab } from './tabs/overview-tab'
import { SkillsTab } from './tabs/skills-tab'
import { SpellsTab } from './tabs/spells-tab'
import { optStr, str } from './use-editor'

type CollectionKey = 'attacks' | 'relationships' | 'abilities' | 'spells' | 'items'

const COLLECTION_KEYS = new Set<keyof Character>([
  'attacks',
  'relationships',
  'abilities',
  'spells',
  'items',
])

export function SheetApp({
  profile,
  initialCharacters,
  initialCampaigns,
}: {
  profile: Profile
  initialCharacters: CharacterRecord[]
  initialCampaigns: Campaign[]
}) {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const isGm = profile.role === 'gm'

  const [tab, setTab] = useState<TabKey>(
    initialCharacters.length === 0 && isGm ? 'gm' : 'overview',
  )
  const [characters, setCharacters] = useState<CharacterRecord[]>(initialCharacters)
  const [activeId, setActiveId] = useState<string | null>(initialCharacters[0]?.id ?? null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createKey, setCreateKey] = useState(0)
  const [campaignModalOpen, setCampaignModalOpen] = useState(false)
  const [inviteCodeInput, setInviteCodeInput] = useState('')
  const [campaignBusy, setCampaignBusy] = useState(false)
  const [campaignError, setCampaignError] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'error'>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)

  // Ref sincronizada para ler sempre o estado mais recente sem disparar efeitos dentro de setState
  const charactersRef = useRef<CharacterRecord[]>(characters)
  charactersRef.current = characters

  const activeIdRef = useRef<string | null>(activeId)
  activeIdRef.current = activeId

  // Controle de flush coalescido para Optimistic UI sem race conditions
  const pendingPatchesRef = useRef<Map<string, Partial<DbCharacterRow>>>(new Map())
  const flushTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const recentWriteAtRef = useRef<Map<string, number>>(new Map())

  const activeCharacter = characters.find((c) => c.id === activeId) ?? null

  // Flush pendente ao desmontar
  useEffect(() => {
    const timers = flushTimersRef.current
    const patches = pendingPatchesRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
      patches.forEach((patch, charId) => {
        void updateCharacterScalarFields(supabase, charId, patch)
      })
      patches.clear()
    }
  }, [supabase])

  // Realtime no personagem ativo: reflete instantaneamente alterações feitas pelo Mestre no Escudo do Mestre
  useEffect(() => {
    if (!activeId) return

    const channel = supabase
      .channel(`character-live-${activeId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'characters',
          filter: `id=eq.${activeId}`,
        },
        (payload) => {
          const newRow = payload.new as DbCharacterRow | undefined
          if (!newRow?.id) return

          // Evita sobrescrever durante escrita local em andamento
          const lastWrite = recentWriteAtRef.current.get(newRow.id) ?? 0
          const hasPending = pendingPatchesRef.current.has(newRow.id)
          if (hasPending || Date.now() - lastWrite < 600) {
            return
          }

          const mapped = mapScalarCharacterRow(newRow)
          setCharacters((prev) =>
            prev.map((c) => (c.id === newRow.id ? { ...c, ...mapped } : c)),
          )
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [activeId, supabase])

  const scheduleScalarSync = useCallback(
    (characterId: string, dbPatch: Partial<DbCharacterRow>) => {
      const merged = {
        ...(pendingPatchesRef.current.get(characterId) ?? {}),
        ...dbPatch,
      }
      pendingPatchesRef.current.set(characterId, merged)
      setSyncStatus('saving')
      setSyncError(null)

      const existing = flushTimersRef.current.get(characterId)
      if (existing) clearTimeout(existing)

      const timer = setTimeout(async () => {
        const toSend = pendingPatchesRef.current.get(characterId)
        pendingPatchesRef.current.delete(characterId)
        flushTimersRef.current.delete(characterId)
        if (!toSend) return

        recentWriteAtRef.current.set(characterId, Date.now())
        try {
          await updateCharacterScalarFields(supabase, characterId, toSend)
          recentWriteAtRef.current.set(characterId, Date.now())
          if (pendingPatchesRef.current.size === 0) {
            setSyncStatus('idle')
          }
        } catch (err) {
          setSyncStatus('error')
          setSyncError(err instanceof Error ? err.message : 'Erro ao salvar alterações.')
        }
      }, 220)

      flushTimersRef.current.set(characterId, timer)
    },
    [supabase],
  )

  // Optimistic UI: atualiza estado imediatamente e sincroniza com Supabase em segundo plano
  const update: CharacterUpdater = useCallback(
    (key, value) => {
      const currentId = activeIdRef.current
      if (!currentId) return

      const currentChar = charactersRef.current.find((c) => c.id === currentId)
      if (!currentChar) return

      const prevField = currentChar[key]
      const nextField =
        typeof value === 'function'
          ? (value as (p: Character[typeof key]) => Character[typeof key])(prevField)
          : value

      if (prevField === nextField) return

      const nextList = charactersRef.current.map((c) =>
        c.id === currentId ? { ...c, [key]: nextField } : c,
      )
      charactersRef.current = nextList
      setCharacters(nextList)

      if (COLLECTION_KEYS.has(key)) {
        const collectionKey = key as CollectionKey
        setSyncStatus('saving')
        setSyncError(null)
        void syncCollectionDiff(
          supabase,
          currentId,
          collectionKey,
          prevField as Character[typeof collectionKey],
          nextField as Character[typeof collectionKey],
        )
          .then(() => {
            if (pendingPatchesRef.current.size === 0) setSyncStatus('idle')
          })
          .catch((err) => {
            setSyncStatus('error')
            setSyncError(err instanceof Error ? err.message : 'Erro ao sincronizar lista.')
          })
      } else {
        const dbPatch = characterKeyToDbColumns(key, nextField)
        if (dbPatch) {
          scheduleScalarSync(currentId, dbPatch)
        }
      }
    },
    [supabase, scheduleScalarSync],
  )

  const handleCreateCharacter = async (values: Record<string, string | number | undefined>) => {
    const name = str(values.name)
    if (!name) return

    setSyncStatus('saving')
    setSyncError(null)
    try {
      const created = await createCharacter(supabase, profile.id, {
        name,
        race: str(values.race),
        klass: str(values.klass),
        origin: str(values.origin),
        portrait: optStr(values.portrait),
        hpMax: Math.max(1, Number(values.hpMax) || 10),
        pdMax: Math.max(0, Number(values.pdMax) || 5),
        inviteCode: str(values.inviteCode),
      })
      const next = [...charactersRef.current, created]
      charactersRef.current = next
      setCharacters(next)
      setActiveId(created.id)
      setTab('overview')
      setCreateOpen(false)
      setSyncStatus('idle')
    } catch (err) {
      setSyncStatus('error')
      setSyncError(err instanceof Error ? err.message : 'Erro ao criar personagem.')
    }
  }

  const handleDeleteActiveCharacter = async () => {
    if (!activeCharacter) return
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir permanentemente a ficha de "${activeCharacter.name}"?`,
    )
    if (!confirmed) return

    const idToDelete = activeCharacter.id
    const prevChars = charactersRef.current
    const remaining = prevChars.filter((c) => c.id !== idToDelete)
    charactersRef.current = remaining
    setCharacters(remaining)
    setActiveId(remaining[0]?.id ?? null)

    try {
      await deleteCharacter(supabase, idToDelete)
    } catch (err) {
      charactersRef.current = prevChars
      setCharacters(prevChars)
      setActiveId(idToDelete)
      setSyncStatus('error')
      setSyncError(err instanceof Error ? err.message : 'Erro ao excluir personagem.')
    }
  }

  const handleJoinCampaign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeCharacter || !inviteCodeInput.trim()) return

    setCampaignBusy(true)
    setCampaignError(null)
    try {
      const linked = await joinCampaignByCode(supabase, activeCharacter.id, inviteCodeInput)
      setCharacters((prev) =>
        prev.map((c) =>
          c.id === activeCharacter.id
            ? {
                ...c,
                campaignId: linked.campaignId,
                campaignName: linked.campaignName,
                campaignInviteCode: linked.inviteCode,
              }
            : c,
        ),
      )
      setInviteCodeInput('')
      setCampaignModalOpen(false)
    } catch (err) {
      setCampaignError(err instanceof Error ? err.message : 'Código de campanha inválido.')
    } finally {
      setCampaignBusy(false)
    }
  }

  const handleLeaveCampaign = async () => {
    if (!activeCharacter) return
    setCampaignBusy(true)
    setCampaignError(null)
    try {
      await leaveCampaign(supabase, activeCharacter.id)
      setCharacters((prev) =>
        prev.map((c) =>
          c.id === activeCharacter.id
            ? {
                ...c,
                campaignId: null,
                campaignName: undefined,
                campaignInviteCode: undefined,
              }
            : c,
        ),
      )
      setCampaignModalOpen(false)
    } catch (err) {
      setCampaignError(err instanceof Error ? err.message : 'Erro ao sair da campanha.')
    } finally {
      setCampaignBusy(false)
    }
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await supabase.auth.signOut()
      router.push('/login')
      router.refresh()
    } finally {
      setLoggingOut(false)
    }
  }

  const openCreateModal = () => {
    setCreateKey((k) => k + 1)
    setCreateOpen(true)
  }

  return (
    <div className="bg-obsidian min-h-dvh pb-24 lg:pb-10">
      <TopNav
        tab={tab}
        onChange={setTab}
        profile={profile}
        characters={characters}
        activeCharacterId={activeId}
        onSelectCharacter={(id) => {
          setActiveId(id)
          if (tab === 'gm') setTab('overview')
        }}
        onCreateCharacter={openCreateModal}
        onDeleteCharacter={activeCharacter ? handleDeleteActiveCharacter : undefined}
        onOpenCampaignModal={() => {
          setCampaignError(null)
          setInviteCodeInput('')
          setCampaignModalOpen(true)
        }}
        onLogout={handleLogout}
        loggingOut={loggingOut}
        syncStatus={syncStatus}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">
        {syncError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-md border border-blood/60 bg-blood/15 px-4 py-2.5 text-xs text-[#ff8a92]"
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => {
                setSyncError(null)
                setSyncStatus('idle')
              }}
              className="underline hover:text-foreground"
            >
              Fechar
            </button>
          </div>
        )}

        {tab === 'gm' && isGm ? (
          <GmScreenTab profile={profile} initialCampaigns={initialCampaigns} />
        ) : activeCharacter ? (
          <>
            <h1 className="sr-only">Ficha de {activeCharacter.name}</h1>
            {tab === 'overview' && <OverviewTab key={activeCharacter.id} character={activeCharacter} update={update} />}
            {tab === 'identity' && <IdentityTab key={activeCharacter.id} character={activeCharacter} update={update} />}
            {tab === 'skills' && <SkillsTab key={activeCharacter.id} character={activeCharacter} update={update} />}
            {tab === 'abilities' && <AbilitiesTab key={activeCharacter.id} character={activeCharacter} update={update} />}
            {tab === 'spells' && <SpellsTab key={activeCharacter.id} character={activeCharacter} update={update} />}
            {tab === 'inventory' && <InventoryTab key={activeCharacter.id} character={activeCharacter} update={update} />}
          </>
        ) : (
          <EmptyCharacterState
            profile={profile}
            onCreate={openCreateModal}
            onOpenGmScreen={isGm ? () => setTab('gm') : undefined}
          />
        )}
      </main>

      <MobileNav tab={tab} onChange={setTab} isGm={isGm} />

      {createOpen && (
        <FormModal
          key={`create-char-${createKey}`}
          open
          title="Criar Novo Personagem"
          submitLabel="Criar Personagem"
          initial={{
            name: '',
            race: '',
            klass: '',
            origin: '',
            hpMax: 10,
            pdMax: 5,
            inviteCode: '',
            portrait: undefined,
          }}
          fields={[
            { key: 'name', label: 'Nome do Personagem', type: 'text', full: true, required: true, placeholder: 'Ex.: Aelyra Vanthorne' },
            { key: 'race', label: 'Raça', type: 'text', placeholder: 'Ex.: Meio-Elfa, Humano, Anão...' },
            { key: 'klass', label: 'Classe', type: 'text', placeholder: 'Ex.: Paladina, Mago, Ladino...' },
            { key: 'origin', label: 'Origem', type: 'text', placeholder: 'Ex.: Nobre Exilada, Soldado...' },
            { key: 'inviteCode', label: 'Código da Campanha (opcional)', type: 'text', placeholder: 'Ex.: A1B2C3' },
            { key: 'hpMax', label: 'PV Máximo Inicial', type: 'number', min: 1 },
            { key: 'pdMax', label: 'PD Máximo Inicial', type: 'number', min: 0 },
            { key: 'portrait', label: 'Retrato do Personagem', type: 'image', bucket: 'avatars' },
          ]}
          onClose={() => setCreateOpen(false)}
          onSave={handleCreateCharacter}
        />
      )}

      <Modal
        open={campaignModalOpen && activeCharacter !== null}
        onClose={() => setCampaignModalOpen(false)}
        title="Vincular à Campanha"
      >
        {activeCharacter && (
          <div className="flex flex-col gap-4">
            {activeCharacter.campaignName ? (
              <div className="rounded-md border border-primary/40 bg-primary/10 p-4">
                <p className="font-serif text-xs uppercase tracking-wider text-muted-foreground">
                  Mesa Atual de {activeCharacter.name}
                </p>
                <p className="mt-1 font-serif text-lg font-bold text-primary">
                  {activeCharacter.campaignName}
                </p>
                {activeCharacter.campaignInviteCode && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Código:{' '}
                    <code className="font-mono font-bold tracking-widest text-foreground">
                      {activeCharacter.campaignInviteCode}
                    </code>
                  </p>
                )}
                <div className="mt-4">
                  <GoldButton
                    variant="outline"
                    onClick={handleLeaveCampaign}
                    disabled={campaignBusy}
                    className="border-blood/60 text-[#ff7a82] hover:bg-blood/10"
                  >
                    <Unlink className="size-3.5" aria-hidden />
                    Sair desta Campanha
                  </GoldButton>
                </div>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Peça o <strong className="text-foreground">código de convite</strong> ao seu Mestre para vincular{' '}
                <strong className="text-primary">{activeCharacter.name}</strong> à mesa em tempo real.
              </p>
            )}

            {campaignError && (
              <p className="rounded-md border border-blood/60 bg-blood/15 px-3 py-2 text-xs text-[#ff8a92]">
                {campaignError}
              </p>
            )}

            <form onSubmit={handleJoinCampaign} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="join-invite-code"
                  className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {activeCharacter.campaignName ? 'Trocar para outra campanha' : 'Código de Convite'}
                </label>
                <input
                  id="join-invite-code"
                  type="text"
                  required
                  placeholder="Ex.: A1B2C3"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  className={`${inputCls} font-mono uppercase tracking-widest`}
                />
              </div>
              <div className="flex justify-end gap-2">
                <GoldButton variant="ghost" onClick={() => setCampaignModalOpen(false)}>
                  Fechar
                </GoldButton>
                <GoldButton type="submit" disabled={campaignBusy || !inviteCodeInput.trim()}>
                  {campaignBusy ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" aria-hidden />
                      Vinculando...
                    </>
                  ) : (
                    <>
                      <Link2 className="size-3.5" aria-hidden />
                      Vincular Ficha
                    </>
                  )}
                </GoldButton>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  )
}

function EmptyCharacterState({
  profile,
  onCreate,
  onOpenGmScreen,
}: {
  profile: Profile
  onCreate: () => void
  onOpenGmScreen?: () => void
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-10 sm:py-16">
      <Panel className="flex w-full flex-col items-center gap-5 px-6 py-10 text-center sm:px-10">
        <div className="flex size-16 items-center justify-center rounded-full border border-primary/50 bg-primary/10 shadow-[0_0_28px_-6px_rgb(200_162_83/0.6)]">
          <Swords className="size-8 text-primary" aria-hidden />
        </div>
        <div>
          <p className="font-serif text-xs uppercase tracking-[0.28em] text-primary/80">
            Bem-vindo, {profile.displayName}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
            <span className="gold-text">Sua Jornada Começa Aqui</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Você ainda não possui nenhum personagem registrado. Forje sua primeira ficha para salvar atributos, perícias, habilidades, grimório e inventário na nuvem.
          </p>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <GoldButton onClick={onCreate} className="h-11 px-6 text-sm">
            <Plus className="size-4" aria-hidden />
            Criar Meu Primeiro Personagem
          </GoldButton>
          {onOpenGmScreen && (
            <GoldButton variant="outline" onClick={onOpenGmScreen} className="h-11 px-5 text-sm">
              <Crown className="size-4" aria-hidden />
              Abrir Escudo do Mestre
            </GoldButton>
          )}
        </div>
      </Panel>
    </div>
  )
}
