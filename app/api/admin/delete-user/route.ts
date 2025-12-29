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

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'Kullanıcı ID gerekli' },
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
        { error: 'Sunucu yapılandırma hatası: Supabase environment değişkenleri ayarlanmamış.' },
        { status: 500 }
      )
    }

    // Önce veritabanından sil (foreign key constraint'ler nedeniyle önce bu yapılmalı)
    const { error: dbError } = await supabaseAdmin
      .from('uyeler')
      .delete()
      .eq('id', userId)

    if (dbError) {
      console.error('Database delete error:', dbError)
      return NextResponse.json(
        { error: `Veritabanından silme hatası: ${dbError.message}` },
        { status: 500 }
      )
    }

    // Sonra Auth'tan sil
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (authError) {
      console.error('Auth delete error:', authError)
      // Auth'tan silme başarısız olsa bile veritabanından silindi, bu yüzden uyarı ver ama başarılı dön
      console.warn(`⚠️ Kullanıcı veritabanından silindi ancak Auth'tan silinemedi: ${authError.message}`)
      // Yine de başarılı dön çünkü veritabanından silindi
    }

    return NextResponse.json({ 
      success: true,
      message: 'Kullanıcı başarıyla silindi'
    })
  } catch (err: any) {
    console.error('Delete user error:', err)
    return NextResponse.json(
      { error: err.message || 'Kullanıcı silinirken bir hata oluştu' },
      { status: 500 }
    )
  }
}

