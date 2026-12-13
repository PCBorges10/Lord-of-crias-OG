import type { Metadata } from 'next'
import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = {
  title: 'Entrar — Lord of Crias RPG',
  description: 'Acesse sua conta ou crie um perfil de Jogador ou Mestre em Lord of Crias RPG.',
}

export default function LoginPage() {
  return <LoginForm />
}
