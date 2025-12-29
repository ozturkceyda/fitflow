'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

type Role = 'admin' | 'pt' | 'uye'

export function useAuth(requiredRole?: Role) {
  const [user, setUser] = useState<any>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Kullanıcı oturumunu kontrol et
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()

        if (authError || !authUser) {
          router.push('/login')
          return
        }

        // Kullanıcının rolünü al
        const { data: uyeData, error: uyeError } = await supabase
          .from('uyeler')
          .select('rol')
          .eq('id', authUser.id)
          .single()

        if (uyeError || !uyeData) {
          router.push('/login')
          return
        }

        const userRole = uyeData.rol as Role

        // Rol kontrolü
        if (requiredRole && userRole !== requiredRole) {
          // Yanlış role sahipse, kendi rolüne göre yönlendir
          if (userRole === 'admin') {
            router.push('/admin')
          } else if (userRole === 'pt') {
            router.push('/pt')
          } else if (userRole === 'uye') {
            router.push('/uye')
          } else {
            router.push('/login')
          }
          return
        }

        setUser(authUser)
        setRole(userRole)
      } catch (err) {
        console.error('Auth check error:', err)
        router.push('/login')
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [requiredRole, router])

  return { user, role, loading }
}



