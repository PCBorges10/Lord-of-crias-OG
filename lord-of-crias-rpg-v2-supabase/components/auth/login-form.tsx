'use client'

import { AlertCircle, CheckCircle2, Crown, Eye, EyeOff, Loader2, LogIn, Swords, UserPlus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { GoldButton, Panel, inputCls } from '@/components/sheet/primitives'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

type Mode = 'login' | 'signup'
type Role = 'player' | 'gm'

function translateAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
    return 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.'
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Este e-mail já está cadastrado. Alterne para "Entrar" para acessar sua conta.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada.'
  }
  if (lower.includes('password should be at least') || lower.includes('weak password')) {
    return 'A senha deve ter pelo menos 6 caracteres.'
  }
  if (lower.includes('unable to validate email address') || lower.includes('invalid email')) {
    return 'Informe um endereço de e-mail válido.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.'
  }
  return message
}

export function LoginForm() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('login')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('player')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setNotice(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)

    const cleanEmail = email.trim()
    if (!cleanEmail || !password) {
      setError('Preencha e-mail e senha para continuar.')
      return
    }

    if (mode === 'signup') {
      if (!displayName.trim()) {
        setError('Informe seu nome de exibição (apelido).')
        return
      }
      if (password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres.')
        return
      }
    }

    setLoading(true)
    try {
      const supabase = createClient()

      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })
        if (signInError) {
          setError(translateAuthError(signInError.message))
          return
        }
        router.push('/')
        router.refresh()
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              display_name: displayName.trim(),
              role,
            },
          },
        })

        if (signUpError) {
          setError(translateAuthError(signUpError.message))
          return
        }

        // Quando identidades retornam vazias, o e-mail já está em uso (proteção contra enumeração)
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setError('Este e-mail já está cadastrado. Tente entrar na sua conta.')
          return
        }

        if (data.session) {
          router.push('/')
          router.refresh()
        } else {
          setNotice(
            'Conta criada! Verifique seu e-mail para confirmar o cadastro antes de entrar no reino.',
          )
          setMode('login')
          setPassword('')
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? translateAuthError(err.message)
          : 'Erro inesperado ao conectar ao servidor.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-obsidian flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/images/logo.png"
            alt="Lord of Crias RPG"
            className="h-24 w-auto object-contain drop-shadow-[0_0_24px_rgb(200_162_83/0.4)] sm:h-28"
          />
          <div className="mt-3 flex items-center gap-3 text-primary/60" aria-hidden>
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-primary/60" />
            <span className="font-serif text-[11px] font-semibold uppercase tracking-[0.3em] text-primary/90">
              Portal do Aventureiro
            </span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-primary/60" />
          </div>
        </div>

        <Panel className="p-6 sm:p-7">
          <div
            className="mb-6 grid grid-cols-2 rounded-md border border-primary/30 bg-background/70 p-1"
            role="tablist"
            aria-label="Modo de autenticação"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={cn(
                'flex items-center justify-center gap-2 rounded py-2 font-serif text-xs font-semibold uppercase tracking-wider transition',
                mode === 'login'
                  ? 'bg-primary text-primary-foreground shadow-[0_0_16px_-4px_rgb(200_162_83/0.8)]'
                  : 'text-muted-foreground hover:text-primary',
              )}
            >
              <LogIn className="size-3.5" aria-hidden />
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={cn(
                'flex items-center justify-center gap-2 rounded py-2 font-serif text-xs font-semibold uppercase tracking-wider transition',
                mode === 'signup'
                  ? 'bg-primary text-primary-foreground shadow-[0_0_16px_-4px_rgb(200_162_83/0.8)]'
                  : 'text-muted-foreground hover:text-primary',
              )}
            >
              <UserPlus className="size-3.5" aria-hidden />
              Criar Conta
            </button>
          </div>

          <div className="mb-5 text-center">
            <h1 className="font-serif text-xl font-bold tracking-wide">
              <span className="gold-text">
                {mode === 'login' ? 'Retorne à Campanha' : 'Forje sua Lenda'}
              </span>
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {mode === 'login'
                ? 'Entre com suas credenciais para acessar suas fichas.'
                : 'Crie seu perfil de Jogador ou Mestre para sincronizar suas fichas.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-md border border-blood/60 bg-blood/15 px-3.5 py-2.5 text-xs leading-relaxed text-[#ff8a92]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#ff5a64]" aria-hidden />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-md border border-primary/50 bg-primary/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#f1d999]"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {mode === 'signup' && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-display-name"
                  className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Nome de Exibição (Apelido)
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  autoComplete="nickname"
                  required
                  placeholder="Ex.: Sir Aldric, Mestre Kael..."
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={loading}
                  className={inputCls}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-email"
                className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                placeholder="aventureiro@reino.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className={inputCls}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-password"
                className="font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Senha
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  placeholder={mode === 'signup' ? 'Mínimo 6 caracteres' : '••••••••'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className={cn(inputCls, 'pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition hover:text-primary"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 font-serif text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Papel Inicial
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={role === 'player'}
                    disabled={loading}
                    onClick={() => setRole('player')}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition',
                      role === 'player'
                        ? 'border-primary bg-primary/15 text-primary shadow-[0_0_20px_-8px_rgb(200_162_83/0.8)]'
                        : 'border-primary/25 bg-background/50 text-muted-foreground hover:border-primary/50 hover:text-foreground',
                    )}
                  >
                    <Swords className="size-5" aria-hidden />
                    <span className="font-serif text-sm font-bold tracking-wide">Jogador</span>
                    <span className="text-[11px] leading-snug opacity-80">
                      Cria e controla suas próprias fichas
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={role === 'gm'}
                    disabled={loading}
                    onClick={() => setRole('gm')}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition',
                      role === 'gm'
                        ? 'border-primary bg-primary/15 text-primary shadow-[0_0_20px_-8px_rgb(200_162_83/0.8)]'
                        : 'border-primary/25 bg-background/50 text-muted-foreground hover:border-primary/50 hover:text-foreground',
                    )}
                  >
                    <Crown className="size-5" aria-hidden />
                    <span className="font-serif text-sm font-bold tracking-wide">Mestre</span>
                    <span className="text-[11px] leading-snug opacity-80">
                      Acesso ao Escudo do Mestre em tempo real
                    </span>
                  </button>
                </div>
              </fieldset>
            )}

            <GoldButton type="submit" disabled={loading} className="mt-2 h-11 w-full text-sm">
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  {mode === 'login' ? 'Entrando...' : 'Criando Conta...'}
                </>
              ) : mode === 'login' ? (
                <>
                  <LogIn className="size-4" aria-hidden />
                  Entrar no Reino
                </>
              ) : (
                <>
                  <UserPlus className="size-4" aria-hidden />
                  Criar Conta
                </>
              )}
            </GoldButton>
          </form>
        </Panel>

        <p className="mt-5 text-center font-serif text-[11px] tracking-widest text-muted-foreground/70">
          LORD OF CRIAS RPG • FICHA DIGITAL
        </p>
      </div>
    </div>
  )
}
