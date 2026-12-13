'use client'

import { useState } from 'react'
import { uid } from '@/lib/rpg/rules'

type Values = Record<string, string | number | undefined>

export function useCollectionEditor<T extends { id: string }>(
  setList: (fn: (prev: T[]) => T[]) => void,
  toValues: (item?: T) => Values,
  fromValues: (values: Values, prev?: T) => Omit<T, 'id'>,
) {
  const [editing, setEditing] = useState<{ item?: T; key: string } | null>(null)

  return {
    isOpen: editing !== null,
    isNew: editing !== null && !editing.item,
    modalKey: editing?.key ?? 'closed',
    initial: toValues(editing?.item),
    openNew: () => setEditing({ key: uid() }),
    openEdit: (item: T) => setEditing({ item, key: item.id + uid() }),
    close: () => setEditing(null),
    save: (values: Values) => {
      const prev = editing?.item
      const data = fromValues(values, prev)
      setList((list) =>
        prev ? list.map((i) => (i.id === prev.id ? ({ ...data, id: prev.id } as T) : i)) : [...list, { ...data, id: uid() } as T],
      )
      setEditing(null)
    },
    remove: (id: string) => setList((list) => list.filter((i) => i.id !== id)),
  }
}

export const str = (v: Values[string]) => (v === undefined ? '' : String(v)).trim()
export const num = (v: Values[string], fallback = 0) => {
  const n = Number(v)
  return Number.isFinite(n) && v !== '' && v !== undefined ? n : fallback
}
export const optStr = (v: Values[string]) => str(v) || undefined
