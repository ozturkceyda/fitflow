'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

// Türkiye saati için yardımcı fonksiyon (UTC+3)
const getTurkeyTime = (date: Date): { hour: number; minute: number } => {
  // UTC saatine 3 saat ekle (Türkiye saati UTC+3)
  const turkeyTime = new Date(date.getTime() + 3 * 60 * 60 * 1000)
  return {
    hour: turkeyTime.getUTCHours(),
    minute: turkeyTime.getUTCMinutes(),
  }
}

type PTSeansWithDetails = {
  id: number
  pt_id: string
  uye_id: string
  tarih: string | null
  saat: string | null
  baslangic_saati?: string | null
  bitis_saati?: string | null
  pt: {
    ad_soyad: string | null
    email: string | null
  } | null
  uye: {
    ad_soyad: string | null
    email: string | null
  } | null
}

type PT = {
  id: string
  ad_soyad: string | null
  seans_sayisi: number
}

export default function PTSeanslariPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [seanslar, setSeanslar] = useState<PTSeansWithDetails[]>([])
  const [filteredSeanslar, setFilteredSeanslar] = useState<PTSeansWithDetails[]>([])
  const [ptList, setPtList] = useState<PT[]>([])
  const [selectedPT, setSelectedPT] = useState<string>('all')
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      router.push('/login')
    } catch (err: any) {
      console.error('Logout error:', err)
    }
  }

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
      return
    }

    if (user && role === 'admin') {
      fetchPTSeanslari()
      fetchPTList()
    }
  }, [user, role, loading, router])

  useEffect(() => {
    if (selectedPT === 'all') {
      setFilteredSeanslar(seanslar)
    } else {
      setFilteredSeanslar(seanslar.filter((s) => s.pt_id === selectedPT))
    }
  }, [selectedPT, seanslar])

  const fetchPTList = async () => {
    try {
      // Tüm PT'leri çek ve her birinin seans sayısını hesapla
      const { data: ptData, error: ptErr } = await supabase
        .from('uyeler')
        .select('id, ad_soyad')
        .eq('rol', 'pt')
        .order('ad_soyad')

      if (ptErr) {
        console.error('PT list fetch error:', ptErr)
        return
      }

      if (!ptData || ptData.length === 0) {
        setPtList([])
        return
      }

      // Her PT için seans sayısını hesapla
      const ptListWithCounts = await Promise.all(
        ptData.map(async (pt: any) => {
          const { count } = await supabase
            .from('pt_seanslari')
            .select('*', { count: 'exact', head: true })
            .eq('pt_id', pt.id)

          return {
            id: pt.id,
            ad_soyad: pt.ad_soyad,
            seans_sayisi: count || 0,
          }
        })
      )

      setPtList(ptListWithCounts as PT[])
    } catch (err) {
      console.error('PT list fetch error:', err)
    }
  }

  const fetchPTSeanslari = async () => {
    try {
      setLoadingData(true)
      setError(null)

      // Önce PT seanslarını çek - baslangic_saati ve bitis_saati dahil
      const { data: seanslarData, error: seanslarErr } = await supabase
        .from('pt_seanslari')
        .select('*')
        .order('baslangic_saati', { ascending: false })

      if (seanslarErr) {
        console.error('PT Seansları fetch error:', seanslarErr)
        throw seanslarErr
      }

      if (!seanslarData || seanslarData.length === 0) {
        console.log('No PT seansları data found')
        setSeanslar([])
        setLoadingData(false)
        return
      }

      // Tablodaki kolonları görmek için log
      console.log('PT Seansları sample data:', seanslarData[0])
      console.log('PT Seansları columns:', Object.keys(seanslarData[0] || {}))

      // Tüm benzersiz pt_id ve uye_id'leri topla
      const ptIds = [...new Set(seanslarData.map((s: any) => s.pt_id))]
      const uyeIds = [...new Set(seanslarData.map((s: any) => s.uye_id))]

      // PT'leri ve üyeleri paralel çek
      const [ptResult, uyeResult] = await Promise.all([
        supabase
          .from('uyeler')
          .select('id, ad_soyad, email')
          .in('id', ptIds)
          .eq('rol', 'pt'),
        supabase
          .from('uyeler')
          .select('id, ad_soyad, email')
          .in('id', uyeIds)
          .eq('rol', 'uye'),
      ])

      if (ptResult.error) {
        console.error('PT fetch error:', ptResult.error)
        throw ptResult.error
      }

      if (uyeResult.error) {
        console.error('Uye fetch error:', uyeResult.error)
        throw uyeResult.error
      }

      // PT'leri ve üyeleri map'e çevir (hızlı erişim için)
      const ptMap = new Map()
      if (ptResult.data) {
        ptResult.data.forEach((pt: any) => {
          ptMap.set(pt.id, { ad_soyad: pt.ad_soyad, email: pt.email })
        })
      }

      const uyeMap = new Map()
      if (uyeResult.data) {
        uyeResult.data.forEach((uye: any) => {
          uyeMap.set(uye.id, { ad_soyad: uye.ad_soyad, email: uye.email })
        })
      }

      // Seansları PT ve üye bilgileriyle birleştir
      // baslangic_saati'den tarih ve saat bilgilerini çıkar
      const formattedData = seanslarData.map((seans: any) => {
        let tarih: string | null = null
        let saat: string | null = null

        if (seans.baslangic_saati) {
          try {
            const date = new Date(seans.baslangic_saati)
            // Türkiye tarihini kullan
            const turkeyDate = new Date(date.getTime() + 3 * 60 * 60 * 1000)
            tarih = turkeyDate.toISOString().split('T')[0]
            // Türkiye saatini göster (UTC+3)
            const { hour, minute } = getTurkeyTime(date)
            saat = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
          } catch (e) {
            tarih = seans.tarih || null
            saat = seans.saat || null
          }
        } else {
          tarih = seans.tarih || seans.seans_tarihi || seans.baslangic_tarihi || seans.created_at || null
          saat = seans.saat || seans.seans_saati || null
        }

        return {
          id: seans.id,
          pt_id: seans.pt_id,
          uye_id: seans.uye_id,
          tarih: tarih,
          saat: saat,
          baslangic_saati: seans.baslangic_saati,
          bitis_saati: seans.bitis_saati,
          pt: ptMap.get(seans.pt_id) || null,
          uye: uyeMap.get(seans.uye_id) || null,
        }
      })

      console.log('Formatted PT seansları data:', formattedData)
      setSeanslar(formattedData as PTSeansWithDetails[])
    } catch (err: any) {
      console.error('PT Seansları fetch error:', err)
      setError(err.message || 'PT seansları yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  const formatDate = (date: string | null) => {
    if (!date) return '-'
    try {
      return new Date(date).toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    } catch {
      return date
    }
  }

  const formatTime = (time: string | null, baslangicSaati?: string | null) => {
    if (baslangicSaati) {
      try {
        const date = new Date(baslangicSaati)
        // Türkiye saatini göster (UTC+3)
        const { hour: baslangicHour, minute: baslangicMinute } = getTurkeyTime(date)
        const baslangic = `${baslangicHour}:${baslangicMinute}`
        
        // Bitiş saati (1 saat sonra) - Türkiye saati
        const bitisDate = new Date(date.getTime() + 60 * 60 * 1000)
        const { hour: bitisHour, minute: bitisMinute } = getTurkeyTime(bitisDate)
        const bitis = `${String(bitisHour).padStart(2, '0')}:${String(bitisMinute).padStart(2, '0')}`
        
        return `${baslangic} - ${bitis}`
      } catch {
        return time || '-'
      }
    }
    if (!time) return '-'
    return time
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-gray-400">Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4 lg:px-6">
          <h1 className="text-xl font-bold text-white">FitFlow - PT Seansları</h1>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-4 lg:px-6">
        <div className="flex gap-3">
          {/* Sidebar */}
          <aside className="w-64 flex-shrink-0">
            <nav className="space-y-1 rounded-lg bg-gray-900 p-3 shadow-sm border border-gray-800">
              <Link
                href="/admin"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Dashboard
              </Link>
              <Link
                href="/admin/uyeler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Üyeler
              </Link>
              <Link
                href="/admin/gelirler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Gelirler
              </Link>
              <Link
                href="/admin/giderler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Giderler
              </Link>
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                PT Seansları
              </div>
              <Link
                href="/admin/dersler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Dersler
              </Link>
              <Link
                href="/admin/grup-dersleri"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Grup Dersleri
              </Link>
              <Link
                href="/admin/paketler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Paketler
              </Link>
              <Link
                href="/admin/raporlar"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Raporlar
              </Link>
              <Link
                href="/admin/olcumler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Ölçümler
              </Link>
              <button
                onClick={handleLogout}
                className="mt-4 w-full rounded-md bg-red-600 px-3 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              >
                Çıkış Yap
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {error && (
              <div className="mb-3 rounded-md bg-red-900/30 border border-red-800 p-3">
                <p className="text-sm text-red-300">Bağlantı hatası: {error}</p>
              </div>
            )}

            <div className="rounded-lg bg-gray-900 border border-gray-800 p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">PT Seansları</h2>
                
                {/* PT Filtreleme */}
                <div className="flex items-center gap-3">
                  <label htmlFor="pt-filter" className="text-xs font-medium text-gray-300">
                    Hoca Seç:
                  </label>
                  <select
                    id="pt-filter"
                    value={selectedPT}
                    onChange={(e) => setSelectedPT(e.target.value)}
                    className="rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  >
                    <option value="all">Tüm Hocalar</option>
                    {ptList.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.ad_soyad} ({pt.seans_sayisi} seans)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* PT İstatistikleri */}
              {ptList.length > 0 && (
                <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
                  {ptList.map((pt) => (
                    <div
                      key={pt.id}
                      className={`rounded-lg border p-3 ${
                        selectedPT === pt.id
                          ? 'border-purple-500 bg-purple-900/30'
                          : 'border-gray-700 bg-gray-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-white">{pt.ad_soyad}</p>
                          <p className="text-xs text-gray-400">Toplam Seans</p>
                        </div>
                        <div className="text-xl font-bold text-purple-400">{pt.seans_sayisi}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {loadingData ? (
                <p className="text-gray-400">Yükleniyor...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-800">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          PT Adı
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Üye Adı
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Tarih
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Saat
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700 bg-gray-900">
                      {filteredSeanslar.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-4 text-center text-sm text-gray-400">
                            {selectedPT === 'all'
                              ? 'Henüz PT seansı bulunmuyor'
                              : 'Seçilen hocanın seansı bulunmuyor'}
                          </td>
                        </tr>
                      ) : (
                        filteredSeanslar.map((seans) => (
                          <tr key={seans.id} className="hover:bg-gray-800 transition-colors">
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-white">
                              {seans.pt?.ad_soyad || seans.pt_id}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-white">
                              {seans.uye?.ad_soyad || seans.uye_id}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-400">
                              {formatDate(seans.tarih)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-400">
                              {formatTime(seans.saat, seans.baslangic_saati)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

