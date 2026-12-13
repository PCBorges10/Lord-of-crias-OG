'use client'

import {
  Backpack,
  BookOpen,
  Crown,
  Link2,
  LogOut,
  Plus,
  ScrollText,
  Sparkles,
  Swords,
  Target,
  Trash2,
  User,
  type LucideIcon,
} from 'lucide-react'
import type { CharacterRecord, Profile } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'

export type TabKey = 'overview' | 'identity' | 'skills' | 'abilities' | 'spells' | 'inventory' | 'gm'

export const BASE_TABS: { key: TabKey; label: string; short: string; icon: LucideIcon }[] = [
  { key: 'overview', label: 'Visão Geral', short: 'Geral', icon: Swords },
  { key: 'identity', label: 'Identidade', short: 'Identidade', icon: ScrollText },
  { key: 'skills', label: 'Perícias', short: 'Perícias', icon: Target },
  { key: 'abilities', label: 'Habilidades', short: 'Hab.', icon: Sparkles },
  { key: 'spells', label: 'Magias', short: 'Magias', icon: BookOpen },
  { key: 'inventory', label: 'Inventário', short: 'Mochila', icon: Backpack },
]

const GM_TAB: { key: TabKey; label: string; short: string; icon: LucideIcon } = {
  key: 'gm',
  label: 'Escudo do Mestre',
  short: 'Mestre',
  icon: Crown,
}

export function getVisibleTabs(isGm: boolean) {
  return isGm ? [...BASE_TABS, GM_TAB] : BASE_TABS
}

export interface TopNavProps {
  tab: TabKey
  onChange: (t: TabKey) => void
  profile: Profile
  characters: CharacterRecord[]
  activeCharacterId: string | null
  onSelectCharacter: (id: string) => void
  onCreateCharacter: () => void
  onDeleteCharacter?: () => void
  onOpenCampaignModal: () => void
  onLogout: () => void
  loggingOut?: boolean
  syncStatus?: 'idle' | 'saving' | 'error'
}

export function TopNav({
  tab,
  onChange,
  profile,
  characters,
  activeCharacterId,
  onSelectCharacter,
  onCreateCharacter,
  onDeleteCharacter,
  onOpenCampaignModal,
  onLogout,
  loggingOut,
  syncStatus = 'idle',
}: TopNavProps) {
  const isGm = profile.role === 'gm'
  const tabs = getVisibleTabs(isGm)
  const activeCharacter = characters.find((c) => c.id === activeCharacterId) ?? null

  return (
    <>
      <div className="border-b border-primary/20 bg-[#0b0a09]/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-serif font-semibold text-foreground">
              {isGm ? (
                <Crown className="size-3.5 text-primary" aria-hidden />
              ) : (
                <User className="size-3.5 text-primary/80" aria-hidden />
              )}
              <span>{profile.displayName}</span>
            </span>
            <span className="rounded-full border border-primary/35 bg-primary/10 px-2 py-0.5 font-serif text-[10px] font-bold uppercase tracking-wider text-primary">
              {isGm ? 'Mestre' : 'Jogador'}
            </span>
            {syncStatus === 'saving' && (
              <span className="text-[11px] text-primary/80">Salvando...</span>
            )}
            {syncStatus === 'error' && (
              <span className="text-[11px] text-[#ff7a82]">Erro ao sincronizar</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {characters.length > 0 && (
              <div className="flex items-center gap-1.5">
                <label htmlFor="active-character-select" className="sr-only">
                  Personagem ativo
                </label>
                <select
                  id="active-character-select"
                  value={activeCharacterId ?? ''}
                  onChange={(e) => onSelectCharacter(e.target.value)}
                  className="max-w-44 rounded-md border border-primary/30 bg-card px-2.5 py-1 font-serif text-xs font-semibold text-foreground focus:border-primary focus:outline-none sm:max-w-56"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Nv. {c.level})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={onOpenCampaignModal}
                  title={
                    activeCharacter?.campaignName
                      ? `Vinculado à mesa: ${activeCharacter.campaignName}`
                      : 'Vincular personagem a uma campanha'
                  }
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-2 py-1 font-serif text-[11px] font-semibold uppercase tracking-wider transition',
                    activeCharacter?.campaignName
                      ? 'border-primary/50 bg-primary/10 text-primary hover:bg-primary/20'
                      : 'border-primary/25 text-muted-foreground hover:border-primary/50 hover:text-primary',
                  )}
                >
                  <Link2 className="size-3" aria-hidden />
                  <span className="hidden sm:inline">
                    {activeCharacter?.campaignName ? activeCharacter.campaignName : 'Mesa'}
                  </span>
                </button>

                {onDeleteCharacter && (
                  <button
                    type="button"
                    onClick={onDeleteCharacter}
                    aria-label="Excluir ficha ativa"
                    title="Excluir ficha ativa"
                    className="inline-flex size-7 items-center justify-center rounded-md border border-transparent text-muted-foreground transition hover:border-blood/40 hover:bg-blood/10 hover:text-[#ff5a64]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onCreateCharacter}
              className="inline-flex items-center gap-1 rounded-md border border-primary/45 bg-primary/10 px-2.5 py-1 font-serif text-[11px] font-semibold uppercase tracking-wider text-primary transition hover:bg-primary hover:text-primary-foreground"
            >
              <Plus className="size-3.5" aria-hidden />
              <span>Nova Ficha</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1 rounded-md border border-primary/25 px-2.5 py-1 font-serif text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition hover:border-blood/60 hover:bg-blood/10 hover:text-[#ff7a82] disabled:opacity-50"
            >
              <LogOut className="size-3.5" aria-hidden />
              <span>{loggingOut ? 'Saindo...' : 'Sair'}</span>
            </button>
          </div>
        </div>
      </div>

      <header className="border-b border-primary/25 bg-background/90 backdrop-blur lg:sticky lg:top-0 lg:z-30">
        <div className="mx-auto flex max-w-7xl items-end justify-center gap-4 px-4 pt-3 lg:h-20 lg:justify-between lg:px-8 lg:pt-0">
          <img
            src="/images/logo.png"
            alt="Lord of Crias RPG"
            className="h-14 w-auto shrink-0 self-center object-contain lg:h-16"
          />
          <nav aria-label="Seções da ficha" className="hidden lg:block">
            <ul className="flex items-end gap-1" role="tablist">
              {tabs.map(({ key, label, icon: Icon }) => {
                const active = key === tab
                return (
                  <li key={key}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onChange(key)}
                      className={cn(
                        'group relative flex items-center gap-2 whitespace-nowrap rounded-t-md border border-b-0 px-3.5 py-3 font-serif text-sm font-semibold tracking-wide transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        active
                          ? '-mb-px border-primary/60 bg-card pb-4 text-primary shadow-[0_-8px_24px_-12px_rgb(200_162_83/0.7)]'
                          : 'border-transparent text-muted-foreground hover:border-primary/20 hover:bg-card/50 hover:text-foreground',
                      )}
                    >
                      <Icon
                        className={cn(
                          'size-4',
                          active
                            ? 'text-primary drop-shadow-[0_0_6px_rgb(200_162_83/0.8)]'
                            : 'text-primary/50 group-hover:text-primary/80',
                        )}
                        aria-hidden
                      />
                      {label}
                      {active && (
                        <span
                          aria-hidden
                          className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary shadow-[0_0_10px_rgb(241_217_153)]"
                        />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>
      </header>
    </>
  )
}

export function MobileNav({
  tab,
  onChange,
  isGm = false,
}: {
  tab: TabKey
  onChange: (t: TabKey) => void
  isGm?: boolean
}) {
  const tabs = getVisibleTabs(isGm)

  return (
    <nav
      aria-label="Seções da ficha"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/30 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className={cn('grid', isGm ? 'grid-cols-7' : 'grid-cols-6')} role="tablist">
        {tabs.map(({ key, short, icon: Icon }) => {
          const active = key === tab
          return (
            <li key={key}>
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange(key)}
                className={cn(
                  'relative flex w-full flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {active && (
                  <span
                    aria-hidden
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary shadow-[0_0_8px_rgb(241_217_153)]"
                  />
                )}
                <Icon className="size-5" aria-hidden />
                {short}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
