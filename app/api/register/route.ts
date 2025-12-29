import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Service Role Key ile admin client oluştur (RLS bypass için)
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
    const { email, password, ad, soyad, paket_id } = body

    // Validasyon
    if (!email || !password || !ad || !soyad) {
      return NextResponse.json(
        { error: 'Email, şifre, ad ve soyad zorunludur' },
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
        { error: 'Sunucu yapılandırma hatası' },
        { status: 500 }
      )
    }

    // 1. Email zaten kayıtlı mı kontrol et (case-insensitive)
    const emailLower = email.toLowerCase().trim()
    
    const { data: existingUye, error: checkError } = await supabaseAdmin
      .from('uyeler')
      .select('id, email')
      .ilike('email', emailLower)
      .maybeSingle()

    if (existingUye) {
      return NextResponse.json(
        { error: 'Bu e-posta adresi zaten kayıtlı. Lütfen giriş yapın.' },
        { status: 400 }
      )
    }

    // 2. Kullanıcıyı oluştur
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (authError) {
      console.error('Auth error:', authError)
      
      // Email zaten kayıtlı hatası kontrolü
      const isAlreadyRegistered = 
        authError.message?.toLowerCase().includes('already registered') || 
        authError.message?.toLowerCase().includes('already exists') ||
        authError.message?.toLowerCase().includes('user already registered') ||
        authError.message?.toLowerCase().includes('email address has already been registered')
      
      if (isAlreadyRegistered) {
        return NextResponse.json(
          { error: 'Bu e-posta adresi zaten kayıtlı. Lütfen giriş yapın.' },
          { status: 400 }
        )
      }

      return NextResponse.json(
        { error: authError.message || 'Kullanıcı oluşturulamadı' },
        { status: 400 }
      )
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'Kullanıcı oluşturulamadı' },
        { status: 500 }
      )
    }

    const userId = authData.user.id

    // 3. Paket bilgilerini kontrol et (paket satın alma işlemi ödeme sayfasında yapılacak)
    if (paket_id) {
      const { data: paketData, error: paketError } = await supabaseAdmin
        .from('grup_ders_paketleri')
        .select('id')
        .eq('id', paket_id)
        .eq('aktif', true)
        .single()

      if (paketError || !paketData) {
        // Kullanıcıyı sil (rollback)
        await supabaseAdmin.auth.admin.deleteUser(userId)
        return NextResponse.json(
          { error: 'Paket bulunamadı veya aktif değil' },
          { status: 400 }
        )
      }
    }

    // 4. Uyeler tablosuna ekle (RLS bypass - service role kullanıyoruz)
    const { error: uyeError } = await supabaseAdmin
      .from('uyeler')
      .insert({
        id: userId,
        email: email,
        ad_soyad: `${ad} ${soyad}`.trim(),
        rol: 'uye'
      })

    if (uyeError) {
      console.error('Uye insert error:', uyeError)
      // Kullanıcıyı sil (rollback)
      await supabaseAdmin.auth.admin.deleteUser(userId)
      return NextResponse.json(
        { error: uyeError.message || 'Kullanıcı kaydı oluşturulamadı' },
        { status: 500 }
      )
    }

    // Paket satın alma işlemi ödeme sayfasında yapılacak

    return NextResponse.json({
      success: true,
      userId: userId,
      message: 'Kayıt başarılı'
    })

  } catch (err: any) {
    console.error('Register error:', err)
    return NextResponse.json(
      { error: err.message || 'Kayıt sırasında bir hata oluştu' },
      { status: 500 }
    )
  }
}

