import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Service Role Key ile admin client oluştur
const getSupabaseAdmin = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase environment variables are not configured')
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

export async function POST(request: NextRequest) {
  try {
    // Supabase admin client'ı oluştur
    let supabaseAdmin
    try {
      supabaseAdmin = getSupabaseAdmin()
    } catch (envError: any) {
      console.error('Environment variable error:', envError)
      return NextResponse.json(
        { error: 'Sunucu yapılandırma hatası: Supabase environment değişkenleri ayarlanmamış.' },
        { status: 500 }
      )
    }

    // 1. Tüm üyeleri çek
    const { data: uyeler, error: uyelerError } = await supabaseAdmin
      .from('uyeler')
      .select('id, ad_soyad, email, rol')
      .order('ad_soyad')

    if (uyelerError) {
      console.error('Uyeler fetch error:', uyelerError)
      return NextResponse.json(
        { error: `Üyeler çekilemedi: ${uyelerError.message}` },
        { status: 400 }
      )
    }

    if (!uyeler || uyeler.length === 0) {
      return NextResponse.json(
        { message: 'Üye bulunamadı', synced: 0, failed: 0, alreadyExists: 0 },
        { status: 200 }
      )
    }

    // 2. Auth'taki tüm kullanıcıları çek
    const { data: authUsers, error: authUsersError } = await supabaseAdmin.auth.admin.listUsers()

    if (authUsersError) {
      console.error('Auth users fetch error:', authUsersError)
      return NextResponse.json(
        { error: `Auth kullanıcıları çekilemedi: ${authUsersError.message}` },
        { status: 400 }
      )
    }

    const authUserIds = new Set(authUsers?.users?.map((u) => u.id) || [])

    // 3. Auth'ta olmayan üyeleri bul
    const missingUsers = uyeler.filter((uye) => !authUserIds.has(uye.id))

    if (missingUsers.length === 0) {
      return NextResponse.json(
        {
          message: 'Tüm üyeler Auth\'ta mevcut',
          synced: 0,
          failed: 0,
          alreadyExists: uyeler.length,
          total: uyeler.length,
        },
        { status: 200 }
      )
    }

    // 4. Eksik kullanıcıları Auth'a ekle
    const results = {
      synced: 0,
      failed: 0,
      errors: [] as Array<{ email: string; error: string }>,
      alreadyExists: uyeler.length - missingUsers.length,
      total: uyeler.length,
    }

    for (const uye of missingUsers) {
      try {
        // Varsayılan şifre: 123456
        const defaultPassword = '123456'

        // Auth'ta kullanıcı oluştur
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: uye.email || undefined,
          password: defaultPassword,
          email_confirm: true, // Email doğrulamasını atla
          user_metadata: {
            ad_soyad: uye.ad_soyad,
            rol: uye.rol,
          },
        })

        if (authError) {
          console.error(`Auth create error for ${uye.email}:`, authError)
          results.failed++
          results.errors.push({
            email: uye.email || 'N/A',
            error: authError.message,
          })
          continue
        }

        // Eğer oluşturulan kullanıcının ID'si uyeler tablosundaki ID ile eşleşmiyorsa güncelle
        if (authData.user && authData.user.id !== uye.id) {
          // uyeler tablosundaki ID'yi güncelle
          const { error: updateError } = await supabaseAdmin
            .from('uyeler')
            .update({ id: authData.user.id })
            .eq('id', uye.id)

          if (updateError) {
            console.error(`ID update error for ${uye.email}:`, updateError)
            // ID güncellenemezse, Auth kullanıcısını sil
            await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
            results.failed++
            results.errors.push({
              email: uye.email || 'N/A',
              error: `ID güncellenemedi: ${updateError.message}`,
            })
            continue
          }
        }

        results.synced++
      } catch (err: any) {
        console.error(`Error syncing user ${uye.email}:`, err)
        results.failed++
        results.errors.push({
          email: uye.email || 'N/A',
          error: err.message || 'Bilinmeyen hata',
        })
      }
    }

    return NextResponse.json(
      {
        message: `Senkronizasyon tamamlandı`,
        ...results,
      },
      { status: 200 }
    )
  } catch (err: any) {
    console.error('Sync users error:', err)
    return NextResponse.json(
      { error: `Senkronizasyon hatası: ${err.message}` },
      { status: 500 }
    )
  }
}

// GET endpoint - sadece kontrol için
export async function GET() {
  try {
    const supabaseAdmin = getSupabaseAdmin()

    // Tüm üyeleri çek
    const { data: uyeler, error: uyelerError } = await supabaseAdmin
      .from('uyeler')
      .select('id, ad_soyad, email, rol')
      .order('ad_soyad')

    if (uyelerError) {
      return NextResponse.json(
        { error: `Üyeler çekilemedi: ${uyelerError.message}` },
        { status: 400 }
      )
    }

    // Auth'taki tüm kullanıcıları çek
    const { data: authUsers, error: authUsersError } = await supabaseAdmin.auth.admin.listUsers()

    if (authUsersError) {
      return NextResponse.json(
        { error: `Auth kullanıcıları çekilemedi: ${authUsersError.message}` },
        { status: 400 }
      )
    }

    const authUserIds = new Set(authUsers?.users?.map((u) => u.id) || [])
    const missingUsers = uyeler.filter((uye) => !authUserIds.has(uye.id))

    return NextResponse.json(
      {
        total: uyeler.length,
        inAuth: uyeler.length - missingUsers.length,
        missing: missingUsers.length,
        missingUsers: missingUsers.map((u) => ({
          id: u.id,
          ad_soyad: u.ad_soyad,
          email: u.email,
          rol: u.rol,
        })),
      },
      { status: 200 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: `Kontrol hatası: ${err.message}` },
      { status: 500 }
    )
  }
}

