import { redirect } from 'next/navigation'
import { SheetApp } from '@/components/sheet/sheet-app'
import { ensureProfile, fetchGmCampaigns, fetchUserCharacters } from '@/lib/rpg/db'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function Page() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <main className="bg-obsidian flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-lg rounded-lg border border-primary/40 bg-card p-8 text-center">
          <img
            src="/images/logo.png"
            alt="Lord of Crias RPG"
            className="mx-auto mb-4 h-20 w-auto object-contain"
          />
          <h1 className="font-serif text-2xl font-bold text-primary">Configuração do Supabase Pendente</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Defina as variáveis <code className="text-primary">NEXT_PUBLIC_SUPABASE_URL</code> e{' '}
            <code className="text-primary">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> no arquivo{' '}
            <code className="text-foreground">.env.local</code> (ou nas configurações da Vercel) e reinicie a aplicação.
          </p>
        </div>
      </main>
    )
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const profile = await ensureProfile(supabase, user)
  const [characters, campaigns] = await Promise.all([
    fetchUserCharacters(supabase, user.id).catch(() => []),
    profile.role === 'gm' ? fetchGmCampaigns(supabase, user.id).catch(() => []) : Promise.resolve([]),
  ])

  return (
    <SheetApp
      profile={profile}
      initialCharacters={characters}
      initialCampaigns={campaigns}
    />
  )
}
