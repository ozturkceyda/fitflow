import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Environment variable kontrolü ve debug
if (typeof window !== 'undefined') {
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl === '' || supabaseAnonKey === '') {
    console.error('⚠️ Supabase environment variables are missing! Please create .env.local file with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY')
  } else {
    console.log('✅ Supabase URL loaded:', supabaseUrl.substring(0, 30) + '...')
    console.log('✅ Supabase Key loaded:', supabaseAnonKey.substring(0, 20) + '...')
  }
}

// Build sırasında environment variable'lar yoksa placeholder değerlerle client oluştur
// Runtime'da gerçek kullanım sırasında kontrol edilecek
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    global: {
      fetch: (url, options = {}) => {
        // Timeout için AbortController kullan
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 saniye timeout
        
        return fetch(url, {
          ...options,
          signal: controller.signal,
        })
          .then((response) => {
            clearTimeout(timeoutId)
            return response
          })
          .catch((error) => {
            clearTimeout(timeoutId)
            // Network hatalarını daha iyi yakala
            if (error.name === 'AbortError' || error.name === 'TimeoutError') {
              throw new Error('İstek zaman aşımına uğradı. Lütfen tekrar deneyin.')
            }
            if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError') || error.message?.includes('Network request failed')) {
              throw new Error('Bağlantı hatası. İnternet bağlantınızı kontrol edin.')
            }
            throw error
          })
      },
    },
  }
)

// Helper function to check if Supabase is configured
export function isSupabaseConfigured(): boolean {
  return !!(supabaseUrl && supabaseAnonKey && supabaseUrl !== '' && supabaseAnonKey !== '')
}

