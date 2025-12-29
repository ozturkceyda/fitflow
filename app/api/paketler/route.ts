import { NextResponse } from 'next/server'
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

export async function GET() {
  try {
    const supabaseAdmin = getSupabaseAdmin()

    // Aktif paketleri çek (RLS bypass)
    const { data, error } = await supabaseAdmin
      .from('grup_ders_paketleri')
      .select('*')
      .eq('aktif', true)
      .order('fiyat', { ascending: true })

    if (error) {
      console.error('Paketler fetch error:', error)
      return NextResponse.json(
        { error: 'Paketler yüklenirken bir hata oluştu' },
        { status: 500 }
      )
    }

    return NextResponse.json({ paketler: data || [] })
  } catch (err: any) {
    console.error('Paketler API error:', err)
    return NextResponse.json(
      { error: err.message || 'Paketler yüklenirken bir hata oluştu' },
      { status: 500 }
    )
  }
}








