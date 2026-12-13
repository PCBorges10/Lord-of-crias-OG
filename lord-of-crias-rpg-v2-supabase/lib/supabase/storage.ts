import { createClient } from './client'

export type StorageBucket = 'avatars' | 'assets'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

function getFileExtension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase()
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) {
    return fromName === 'jpeg' ? 'jpg' : fromName
  }
  if (file.type === 'image/png') return 'png'
  if (file.type === 'image/webp') return 'webp'
  if (file.type === 'image/gif') return 'gif'
  return 'jpg'
}

export async function uploadImageToStorage(file: File, bucket: StorageBucket = 'assets'): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione apenas arquivos de imagem (PNG, JPG, WebP ou GIF).')
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('A imagem deve ter no máximo 5 MB.')
  }

  const supabase = createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('Você precisa estar autenticado para enviar imagens.')
  }

  const ext = getFileExtension(file)
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  const filePath = `${user.id}/${uniqueId}.${ext}`

  const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })

  if (uploadError) {
    throw new Error(`Falha no upload: ${uploadError.message}`)
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath)
  return data.publicUrl
}
