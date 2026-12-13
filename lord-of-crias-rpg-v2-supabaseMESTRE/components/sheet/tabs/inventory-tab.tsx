'use client'

import { Backpack, Coins, Gem, Pencil, Plus, Trash2, Weight } from 'lucide-react'
import { useState } from 'react'
import { RARITIES, RARITY_BY_KEY, carryCapacity, modifier } from '@/lib/rpg/rules'
import type { Character, CharacterUpdater, Item, RarityKey } from '@/lib/rpg/types'
import { cn } from '@/lib/utils'
import { FormModal } from '../form-modal'
import { GoldButton, IconButton, Panel, SectionTitle, Stepper, inputCls } from '../primitives'
import { optStr, str, useCollectionEditor } from '../use-editor'

type CoinKey = 'po' | 'pp' | 'pc'
type Wallet = Character['coins']
const COIN_VALUE: Record<CoinKey, number> = { po: 100, pp: 10, pc: 1 }
const COINS: { key: CoinKey; label: string; name: string; color: string }[] = [
  { key: 'po', label: 'PO', name: 'Peças de Ouro', color: '#e0b84f' },
  { key: 'pp', label: 'PP', name: 'Peças de Prata', color: '#c3c9d1' },
  { key: 'pc', label: 'PC', name: 'Peças de Cobre', color: '#c27a45' },
]

const totalPc = (w: Wallet) => w.po * 100 + w.pp * 10 + w.pc
const normalize = (pc: number): Wallet => ({ po: Math.floor(pc / 100), pp: Math.floor((pc % 100) / 10), pc: pc % 10 })

function adjustCoins(w: Wallet, coin: CoinKey, delta: number): Wallet {
  if (delta >= 0 || w[coin] + delta >= 0) return { ...w, [coin]: w[coin] + delta }
  const cost = -delta * COIN_VALUE[coin]
  if (totalPc(w) < cost) return w
  const missing = (-delta - w[coin]) * COIN_VALUE[coin]
  const higher = COINS.filter((c) => COIN_VALUE[c.key] > COIN_VALUE[coin])
  const higherValue = higher.reduce((sum, c) => sum + w[c.key] * COIN_VALUE[c.key], 0)
  if (higherValue < missing) return normalize(totalPc(w) - cost)
  let rest = higherValue - missing
  const next: Wallet = { ...w, [coin]: 0 }
  for (const c of higher) {
    next[c.key] = Math.floor(rest / COIN_VALUE[c.key])
    rest -= next[c.key] * COIN_VALUE[c.key]
  }
  next[coin] += rest / COIN_VALUE[coin]
  return next
}

const kg = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

export function InventoryTab({ character, update }: { character: Character; update: CharacterUpdater }) {
  const [rarityFilter, setRarityFilter] = useState<RarityKey | 'todas'>('todas')
  const editor = useCollectionEditor<Item>(
    (fn) => update('items', fn),
    (i) => ({ name: i?.name, description: i?.description, weight: i?.weight ?? 0, quantity: i?.quantity ?? 1, rarity: i?.rarity ?? 'comum', image: i?.image }),
    (v) => ({
      name: str(v.name) || 'Novo Item',
      description: str(v.description),
      weight: Math.max(0, Number(v.weight) || 0),
      quantity: Math.max(1, Math.floor(Number(v.quantity) || 1)),
      rarity: (RARITY_BY_KEY[v.rarity as RarityKey] ? v.rarity : 'comum') as RarityKey,
      image: optStr(v.image),
    }),
  )

  const capacity = carryCapacity(modifier(character.attributes.for))
  const load = character.items.reduce((sum, i) => sum + i.weight * i.quantity, 0)
  const ratio = load / capacity
  const loadTone = ratio >= 1 ? 'over' : ratio >= 0.75 ? 'warn' : 'ok'
  const items = character.items.filter((i) => rarityFilter === 'todas' || i.rarity === rarityFilter)

  const setQty = (id: string, quantity: number) => update('items', (list) => list.map((i) => (i.id === id ? { ...i, quantity } : i)))

  return (
    <div className="flex flex-col gap-6">
      <div className="sticky top-0 z-20 -mx-4 bg-background/90 px-4 py-2 backdrop-blur lg:top-20 lg:mx-0 lg:px-0">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <WalletPanel coins={character.coins} onChange={(c) => update('coins', c)} />
          <Panel className="flex flex-col justify-center gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-serif text-base font-semibold text-primary">
                <Weight className="size-4" aria-hidden />
                Carga
              </h2>
              <span
                className={cn(
                  'text-sm font-bold tabular-nums',
                  loadTone === 'over' ? 'text-[#ff5a64]' : loadTone === 'warn' ? 'text-[#f0a030]' : 'text-foreground',
                )}
              >
                {kg(load)} / {kg(capacity)} kg
              </span>
            </div>
            <div
              role="meter"
              aria-label="Carga carregada"
              aria-valuenow={Number(load.toFixed(2))}
              aria-valuemin={0}
              aria-valuemax={capacity}
              className="h-3 overflow-hidden rounded-full border border-primary/30 bg-background"
            >
              <div
                className={cn(
                  'h-full rounded-full transition-[width] duration-300',
                  loadTone === 'over'
                    ? 'bg-blood shadow-[0_0_12px_rgb(179_32_42/0.9)]'
                    : loadTone === 'warn'
                      ? 'bg-[#f0a030] shadow-[0_0_10px_rgb(240_160_48/0.7)]'
                      : 'bg-primary',
                )}
                style={{ width: `${Math.min(100, ratio * 100)}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {loadTone === 'over'
                ? 'Sobrecarregado! Seu deslocamento é reduzido.'
                : loadTone === 'warn'
                  ? 'Próximo do limite de carga.'
                  : `Capacidade = máx(10, mod. FOR × 10) kg`}
            </p>
          </Panel>
        </div>
      </div>

      <section>
        <SectionTitle
          icon={<Backpack className="size-5" aria-hidden />}
          action={
            <GoldButton onClick={editor.openNew}>
              <Plus className="size-3.5" aria-hidden />
              Novo Item
            </GoldButton>
          }
        >
          Mochila
        </SectionTitle>

        <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]" role="group" aria-label="Filtrar por raridade">
          <FilterChip active={rarityFilter === 'todas'} onClick={() => setRarityFilter('todas')} color="#c8a253">
            Todas
          </FilterChip>
          {RARITIES.map((r) => (
            <FilterChip key={r.key} active={rarityFilter === r.key} onClick={() => setRarityFilter(r.key)} color={r.color}>
              {r.label}
            </FilterChip>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">Nenhum item encontrado.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onQty={(q) => setQty(item.id, q)}
                onEdit={() => editor.openEdit(item)}
                onDelete={() => editor.remove(item.id)}
              />
            ))}
          </ul>
        )}
      </section>

      {editor.isOpen && (
        <FormModal
          key={editor.modalKey}
          open
          title={editor.isNew ? 'Novo Item' : 'Editar Item'}
          initial={editor.initial}
          onClose={editor.close}
          onSave={editor.save}
          fields={[
            { key: 'name', label: 'Nome', type: 'text', required: true, full: true },
            { key: 'rarity', label: 'Raridade', type: 'select', options: RARITIES.map((r) => ({ value: r.key, label: r.label })) },
            { key: 'weight', label: 'Peso unitário (kg)', type: 'number', step: 0.1, min: 0 },
            { key: 'quantity', label: 'Quantidade', type: 'number', min: 1 },
            { key: 'description', label: 'Descrição', type: 'textarea' },
            { key: 'image', label: 'Imagem', type: 'image' },
          ]}
        />
      )}
    </div>
  )
}

function WalletPanel({ coins, onChange }: { coins: Wallet; onChange: (w: Wallet) => void }) {
  const [amount, setAmount] = useState('')
  const [coin, setCoin] = useState<CoinKey>('po')
  const total = totalPc(coins)
  const n = Math.max(0, Math.floor(Number(amount) || 0))

  return (
    <Panel className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-serif text-base font-semibold text-primary">
          <Coins className="size-4" aria-hidden />
          Bolsa
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">
            Total: <span className="font-semibold text-foreground">{(total / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} PO</span>
          </span>
          <GoldButton variant="ghost" className="px-2 py-1" onClick={() => onChange(normalize(total))} title="Converte moedas menores nas maiores">
            Consolidar
          </GoldButton>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {COINS.map((c) => (
          <div key={c.key} className="flex flex-col items-center gap-1.5 rounded-md border border-primary/15 bg-background/40 p-2">
            <span className="flex items-center gap-1.5 text-xs font-bold" style={{ color: c.color }}>
              <span aria-hidden className="size-3 rounded-full border" style={{ backgroundColor: c.color, borderColor: 'rgb(0 0 0 / 0.4)' }} />
              <abbr title={c.name} className="no-underline">
                {c.label}
              </abbr>
            </span>
            <div className="flex items-center">
              <IconButton label={`Remover 1 ${c.label}`} className="size-7" onClick={() => onChange(adjustCoins(coins, c.key, -1))} disabled={total < COIN_VALUE[c.key]}>
                −
              </IconButton>
              <input
                aria-label={c.name}
                type="number"
                min={0}
                value={coins[c.key]}
                onChange={(e) => onChange({ ...coins, [c.key]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                className="w-12 bg-transparent text-center text-base font-bold tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
              <IconButton label={`Adicionar 1 ${c.label}`} className="size-7" onClick={() => onChange(adjustCoins(coins, c.key, 1))}>
                +
              </IconButton>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="coin-amount" className="sr-only">
          Quantidade de moedas
        </label>
        <input
          id="coin-amount"
          type="number"
          min={0}
          placeholder="Qtd."
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={cn(inputCls, 'w-20 py-1.5')}
        />
        <label htmlFor="coin-type" className="sr-only">
          Tipo de moeda
        </label>
        <select id="coin-type" value={coin} onChange={(e) => setCoin(e.target.value as CoinKey)} className={cn(inputCls, 'w-20 py-1.5')}>
          {COINS.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <GoldButton variant="outline" className="py-1.5" disabled={!n} onClick={() => { onChange(adjustCoins(coins, coin, n)); setAmount('') }}>
          Receber
        </GoldButton>
        <GoldButton
          variant="outline"
          className="py-1.5"
          disabled={!n || total < n * COIN_VALUE[coin]}
          onClick={() => {
            onChange(adjustCoins(coins, coin, -n))
            setAmount('')
          }}
        >
          Gastar
        </GoldButton>
      </div>
    </Panel>
  )
}

function FilterChip({ active, onClick, color, children }: { active: boolean; onClick: () => void; color: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn('shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition', active ? 'text-background' : 'bg-transparent hover:bg-card')}
      style={{ borderColor: color, color: active ? '#0e0d0c' : color, backgroundColor: active ? color : undefined }}
    >
      {children}
    </button>
  )
}

function ItemCard({ item, onQty, onEdit, onDelete }: { item: Item; onQty: (q: number) => void; onEdit: () => void; onDelete: () => void }) {
  const rarity = RARITY_BY_KEY[item.rarity]
  const ancestral = item.rarity === 'ancestral'
  return (
    <li
      className={cn('relative flex flex-col overflow-hidden rounded-lg border-2 bg-card', ancestral && 'border-double border-4', rarity.className)}
      style={rarity.className ? undefined : { borderColor: rarity.color, boxShadow: `0 0 22px -10px ${rarity.color}` }}
    >
      {ancestral && (
        <span aria-hidden className="pointer-events-none absolute inset-0 z-10 font-serif text-xs" style={{ color: rarity.color }}>
          <span className="absolute left-1.5 top-1">ᚠ</span>
          <span className="absolute right-1.5 top-1">ᚱ</span>
          <span className="absolute bottom-1 left-1.5">ᛟ</span>
          <span className="absolute bottom-1 right-1.5">ᛗ</span>
        </span>
      )}
      <div className="relative aspect-[4/3] overflow-hidden bg-background">
        {item.image ? (
          <img src={item.image || '/placeholder.svg'} alt={item.name} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center" style={{ background: `radial-gradient(circle, ${rarity.color}26, transparent 70%)` }}>
            <Gem className="size-10" style={{ color: rarity.color }} aria-hidden />
          </div>
        )}
        <span
          className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
          style={{ backgroundColor: rarity.color, color: '#0e0d0c' }}
        >
          {rarity.label}
        </span>
        <div className="absolute right-1 top-1 flex rounded-md bg-background/80 backdrop-blur">
          <IconButton label={`Editar ${item.name}`} onClick={onEdit} className="size-7">
            <Pencil className="size-3.5" />
          </IconButton>
          <IconButton label={`Excluir ${item.name}`} onClick={onDelete} className="size-7 hover:text-[#ff5a64]">
            <Trash2 className="size-3.5" />
          </IconButton>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="font-serif text-sm font-bold leading-snug" style={{ color: rarity.color }}>
          {item.name}
        </h3>
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="text-xs tabular-nums text-muted-foreground">
            {kg(item.weight)} kg{item.quantity > 1 && <> × {item.quantity} = <span className="font-semibold text-foreground">{kg(item.weight * item.quantity)} kg</span></>}
          </span>
          <Stepper label={`Quantidade de ${item.name}`} value={item.quantity} min={1} onChange={onQty} className="[&_button]:size-7 [&_input]:w-8" />
        </div>
      </div>
    </li>
  )
}
