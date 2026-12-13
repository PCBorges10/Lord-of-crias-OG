'use client'

import { Minus, Plus, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const inputCls =
  'w-full rounded-md border border-primary/25 bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/60'

export function Corners({ className }: { className?: string }) {
  const base = 'pointer-events-none absolute size-3 border-primary/70'
  return (
    <span aria-hidden className={className}>
      <span className={cn(base, 'left-1.5 top-1.5 border-l border-t')} />
      <span className={cn(base, 'right-1.5 top-1.5 border-r border-t')} />
      <span className={cn(base, 'bottom-1.5 left-1.5 border-b border-l')} />
      <span className={cn(base, 'bottom-1.5 right-1.5 border-b border-r')} />
    </span>
  )
}

export function Panel({
  children,
  className,
  as: Tag = 'section',
  ...rest
}: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cn(
        'relative rounded-lg border border-primary/30 bg-card p-5 shadow-[0_20px_40px_-24px_rgb(0_0_0/0.9)]',
        className,
      )}
      {...rest}
    >
      <Corners />
      {children}
    </Tag>
  )
}

export function SectionTitle({
  children,
  icon,
  action,
  className,
}: {
  children: ReactNode
  icon?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-4 flex flex-wrap items-center justify-between gap-3', className)}>
      <h2 className="flex items-center gap-2 font-serif text-lg font-semibold tracking-wide text-primary">
        {icon}
        {children}
      </h2>
      {action}
    </div>
  )
}

export function GoldButton({
  children,
  className,
  variant = 'solid',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'solid' | 'outline' | 'ghost' }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 font-serif text-xs font-semibold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        variant === 'solid' && 'bg-primary text-primary-foreground hover:bg-[#d9b66a]',
        variant === 'outline' && 'border border-primary/50 text-primary hover:bg-primary/10',
        variant === 'ghost' && 'text-muted-foreground hover:bg-primary/10 hover:text-primary',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function IconButton({
  label,
  children,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Stepper({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  label,
  className,
}: {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  label: string
  className?: string
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  return (
    <div className={cn('inline-flex items-center rounded-md border border-primary/30 bg-background/60', className)}>
      <IconButton label={`Diminuir ${label}`} onClick={() => onChange(clamp(value - 1))} disabled={value <= min}>
        <Minus className="size-3.5" />
      </IconButton>
      <input
        aria-label={label}
        type="number"
        inputMode="numeric"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(clamp(Number(e.target.value) || 0))}
        className="w-12 bg-transparent text-center font-sans text-sm font-semibold tabular-nums text-foreground focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <IconButton label={`Aumentar ${label}`} onClick={() => onChange(clamp(value + 1))} disabled={value >= max}>
        <Plus className="size-3.5" />
      </IconButton>
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-label={title}
      className={cn(
        'm-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border border-primary/40 bg-card p-0 text-foreground shadow-2xl',
        className,
      )}
    >
      {open && (
        <div className="relative max-h-[85dvh] overflow-y-auto p-6">
          <Corners />
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="font-serif text-xl font-semibold text-balance text-primary">{title}</h2>
            <IconButton label="Fechar" onClick={onClose}>
              <X className="size-4" />
            </IconButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function Thumb({ src, alt, className, fallback }: { src?: string; alt: string; className?: string; fallback: ReactNode }) {
  return (
    <div className={cn('flex shrink-0 items-center justify-center overflow-hidden bg-background', className)}>
      {src ? <img src={src || '/placeholder.svg'} alt={alt} className="size-full object-cover" /> : fallback}
    </div>
  )
}
