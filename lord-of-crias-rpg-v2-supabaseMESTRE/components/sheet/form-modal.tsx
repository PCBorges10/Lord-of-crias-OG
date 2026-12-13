'use client'

import { ImageIcon, Loader2, Upload } from 'lucide-react'
import { useId, useState } from 'react'
import { uploadImageToStorage, type StorageBucket } from '@/lib/supabase/storage'
import { cn } from '@/lib/utils'
import { GoldButton, Modal, inputCls } from './primitives'

export type FieldDef = {
  key: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'select' | 'image'
  options?: { value: string; label: string }[]
  step?: number
  min?: number
  full?: boolean
  required?: boolean
  placeholder?: string
  bucket?: StorageBucket
}

type Values = Record<string, string | number | undefined>

export function FormModal({
  open,
  title,
  fields,
  initial,
  onSave,
  onClose,
  submitLabel = 'Salvar',
}: {
  open: boolean
  title: string
  fields: FieldDef[]
  initial: Values
  onSave: (values: Values) => void
  onClose: () => void
  submitLabel?: string
}) {
  const [values, setValues] = useState<Values>(initial)
  const baseId = useId()
  const set = (key: string, v: string | number | undefined) => setValues((prev) => ({ ...prev, [key]: v }))

  return (
    <Modal open={open} onClose={onClose} title={title} className="max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave(values)
        }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {fields.map((f) => {
          const id = `${baseId}-${f.key}`
          const value = values[f.key]
          return (
            <div key={f.key} className={cn('flex flex-col gap-1.5', (f.full || f.type === 'textarea' || f.type === 'image') && 'sm:col-span-2')}>
              <label htmlFor={id} className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {f.label}
              </label>
              {f.type === 'textarea' && (
                <textarea
                  id={id}
                  rows={4}
                  value={(value as string) ?? ''}
                  onChange={(e) => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  className={cn(inputCls, 'resize-y leading-relaxed')}
                />
              )}
              {(f.type === 'text' || f.type === 'number') && (
                <input
                  id={id}
                  type={f.type}
                  step={f.step}
                  min={f.min}
                  required={f.required}
                  value={value ?? ''}
                  placeholder={f.placeholder}
                  onChange={(e) => set(f.key, f.type === 'number' ? (e.target.value === '' ? undefined : Number(e.target.value)) : e.target.value)}
                  className={inputCls}
                />
              )}
              {f.type === 'select' && (
                <select id={id} value={String(value ?? '')} onChange={(e) => set(f.key, e.target.value)} className={inputCls}>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}
              {f.type === 'image' && (
                <ImageField
                  id={id}
                  value={value as string | undefined}
                  bucket={f.bucket ?? 'assets'}
                  onChange={(v) => set(f.key, v)}
                />
              )}
            </div>
          )
        })}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <GoldButton variant="ghost" onClick={onClose}>
            Cancelar
          </GoldButton>
          <GoldButton type="submit">{submitLabel}</GoldButton>
        </div>
      </form>
    </Modal>
  )
}

function ImageField({
  id,
  value,
  bucket = 'assets',
  onChange,
}: {
  id: string
  value?: string
  bucket?: StorageBucket
  onChange: (v: string | undefined) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploading(true)
    setUploadError(null)
    try {
      const publicUrl = await uploadImageToStorage(file, bucket)
      onChange(publicUrl)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Erro ao enviar imagem.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-primary/30 bg-background">
          {value ? (
            <img src={value || '/placeholder.svg'} alt="Pré-visualização" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-5 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input
            id={id}
            type="url"
            placeholder="URL da imagem (opcional)"
            value={value?.startsWith('data:') ? '' : (value ?? '')}
            onChange={(e) => {
              setUploadError(null)
              onChange(e.target.value || undefined)
            }}
            disabled={uploading}
            className={inputCls}
          />
          <div className="flex items-center gap-2">
            <label
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-primary/40 px-3 py-1.5 font-serif text-xs uppercase tracking-wider text-primary hover:bg-primary/10',
                uploading && 'pointer-events-none opacity-60',
              )}
            >
              {uploading ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Upload className="size-3.5" aria-hidden />}
              {uploading ? 'Enviando...' : 'Enviar arquivo'}
              <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={handleFileChange} />
            </label>
            {value && !uploading && (
              <button
                type="button"
                onClick={() => {
                  setUploadError(null)
                  onChange(undefined)
                }}
                className="text-xs text-muted-foreground underline hover:text-primary"
              >
                Remover
              </button>
            )}
          </div>
        </div>
      </div>
      {uploadError && <p className="text-xs text-[#ff7a82]">{uploadError}</p>}
    </div>
  )
}
