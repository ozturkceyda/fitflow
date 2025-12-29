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
    const body = await request.json()
    const { ad_soyad, email, password, rol, dogum_tarihi, cinsiyet } = body

    // Validasyon
    if (!ad_soyad || !email || !password || !rol) {
      return NextResponse.json(
        { error: 'Tüm alanlar zorunludur' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Şifre en az 6 karakter olmalıdır' },
        { status: 400 }
      )
    }

    // Supabase admin client'ı oluştur
    let supabaseAdmin
    try {
      supabaseAdmin = getSupabaseAdmin()
    } catch (envError: any) {
      console.error('Environment variable error:', envError)
      return NextResponse.json(
        { error: 'Sunucu yapılandırma hatası: Supabase environment değişkenleri ayarlanmamış. Lütfen SUPABASE_SERVICE_ROLE_KEY değişkenini .env.local dosyasına ekleyin.' },
        { status: 500 }
      )
    }

    // Önce yeni kullanıcı oluşturmayı dene
    let userId: string | undefined
    let isNewUser = false

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Email doğrulamasını atla
    })

    if (authError) {
      // Email zaten kayıtlı hatası kontrolü
      const isAlreadyRegistered = 
        authError.message?.toLowerCase().includes('already registered') || 
        authError.message?.toLowerCase().includes('already exists') ||
        authError.message?.toLowerCase().includes('user already registered') ||
        authError.message?.toLowerCase().includes('email address has already been registered')

      if (isAlreadyRegistered) {
        // Email zaten kayıtlı - mevcut kullanıcıyı bul ve güncelle
        // Önce uyeler tablosundan email ile kontrol et (daha hızlı)
        const { data: uyeFromTable } = await supabaseAdmin
          .from('uyeler')
          .select('id')
          .eq('email', email)
          .single()

        if (uyeFromTable) {
          userId = uyeFromTable.id
        } else {
          // uyeler tablosunda yoksa, Auth'dan email ile bul
          // Sayfalama ile arama yap
          let found = false
          let page = 0
          const pageSize = 1000
          
          while (!found && page < 10) {
            const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers({
              page,
              perPage: pageSize
            })

            if (listError) {
              console.error('List users error:', listError)
              break
            }

            if (usersData?.users) {
              const existingUser = usersData.users.find(u => 
                u.email?.toLowerCase().trim() === email.toLowerCase().trim()
              )
              
              if (existingUser) {
                userId = existingUser.id
                found = true
                break
              }
            }

            // Eğer bu sayfada daha az kullanıcı varsa, son sayfadayız demektir
            if (!usersData?.users || usersData.users.length < pageSize) {
              break
            }

            page++
          }

          if (!found) {
            return NextResponse.json(
              { error: 'Email zaten kayıtlı ancak kullanıcı bulunamadı. Lütfen Supabase Auth\'ı kontrol edin.' },
              { status: 400 }
            )
          }
        }
        
        // userId'nin atandığından emin ol
        if (!userId) {
          return NextResponse.json(
            { error: 'Kullanıcı ID bulunamadı' },
            { status: 400 }
          )
        }
        
        // Şifreyi güncelle
        const { error: updatePasswordError } = await supabaseAdmin.auth.admin.updateUserById(
          userId,
          { password }
        )

        if (updatePasswordError) {
          console.error('Password update error:', updatePasswordError)
          // Şifre güncelleme hatası kritik değil, devam et
        }
      } else {
        // Başka bir hata - direkt döndür
        console.error('Auth create error:', authError)
        return NextResponse.json(
          { error: `Kullanıcı oluşturma hatası: ${authError.message}` },
          { status: 400 }
        )
      }
    } else {
      // Yeni kullanıcı başarıyla oluşturuldu
      if (!authData.user) {
        return NextResponse.json(
          { error: 'Kullanıcı oluşturulamadı' },
          { status: 500 }
        )
      }
      userId = authData.user.id
      isNewUser = true
    }

    // 2. public.uyeler tablosunda kayıt var mı kontrol et
    const { data: existingUye } = await supabaseAdmin
      .from('uyeler')
      .select('id')
      .eq('id', userId)
      .single()

    const updateData: any = {
      ad_soyad,
      email,
      rol,
    }

    // Doğum tarihi ve cinsiyet varsa ekle
    if (dogum_tarihi) {
      updateData.dogum_tarihi = dogum_tarihi
    } else {
      updateData.dogum_tarihi = null
    }
    if (cinsiyet) {
      updateData.cinsiyet = cinsiyet
    } else {
      updateData.cinsiyet = null
    }

    if (existingUye) {
      // Mevcut kaydı güncelle
      const { error: uyeError } = await supabaseAdmin
        .from('uyeler')
        .update(updateData)
        .eq('id', userId)

      if (uyeError) {
        console.error('Uye update error:', uyeError)
        return NextResponse.json(
          { error: `Üye güncelleme hatası: ${uyeError.message}` },
          { status: 400 }
        )
      }

      return NextResponse.json(
        { 
          success: true, 
          message: 'Üye başarıyla güncellendi',
          userId: userId 
        },
        { status: 200 }
      )
    } else {
      // Yeni kayıt ekle
      const insertData: any = {
        id: userId,
        ...updateData,
      }

      const { error: uyeError } = await supabaseAdmin
        .from('uyeler')
        .insert(insertData)

      if (uyeError) {
        // Eğer uyeler tablosuna ekleme başarısız olursa ve yeni kullanıcı oluşturulduysa, auth kullanıcısını sil
        if (isNewUser) {
          await supabaseAdmin.auth.admin.deleteUser(userId)
        }
        console.error('Uye insert error:', uyeError)
        return NextResponse.json(
          { error: `Üye kaydı hatası: ${uyeError.message}` },
          { status: 400 }
        )
      }

      return NextResponse.json(
        { 
          success: true, 
          message: 'Üye başarıyla oluşturuldu',
          userId: userId 
        },
        { status: 200 }
      )
    }
  } catch (error: any) {
    console.error('Create user API error:', error)
    return NextResponse.json(
      { error: error.message || 'Bir hata oluştu' },
      { status: 500 }
    )
  }
}

