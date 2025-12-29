import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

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

export async function GET() {
  try {
    const supabaseAdmin = getSupabaseAdmin()

    // Tüm verileri paralel çek
    // Grup dersi için dersler tablosundaki ders sayısını kullan
    const [uyelerRes, antrenorlerRes, derslerRes, paketlerRes] = await Promise.all([
      supabaseAdmin.from('uyeler').select('id', { count: 'exact', head: true }).eq('rol', 'uye'),
      supabaseAdmin.from('uyeler').select('id', { count: 'exact', head: true }).eq('rol', 'pt'),
      supabaseAdmin.from('dersler').select('id', { count: 'exact', head: true }),
      supabaseAdmin.from('grup_ders_paketleri').select('id', { count: 'exact', head: true }).eq('aktif', true)
    ])

    // Hataları kontrol et
    if (uyelerRes.error) {
      console.error('Üyeler fetch error:', uyelerRes.error)
    }
    if (antrenorlerRes.error) {
      console.error('Antrenörler fetch error:', antrenorlerRes.error)
    }
    if (derslerRes.error) {
      console.error('Dersler fetch error:', derslerRes.error)
    }
    if (paketlerRes.error) {
      console.error('Paketler fetch error:', paketlerRes.error)
    }

    return NextResponse.json({
      success: true,
      stats: {
        uyeSayisi: uyelerRes.count || 0,
        antrenorSayisi: antrenorlerRes.count || 0,
        dersSayisi: derslerRes.count || 0,
        paketSayisi: paketlerRes.count || 0
      }
    })
  } catch (error: any) {
    console.error('Stats API error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Stats çekilirken hata oluştu' },
      { status: 500 }
    )
  }
}

