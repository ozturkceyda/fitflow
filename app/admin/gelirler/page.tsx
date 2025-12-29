'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Gelir = {
  id: number
  uye_id?: string | null
  tutar: number | null
  tarih: string | null
  tur?: string | null
  aciklama?: string | null
  uye?: {
    ad_soyad: string | null
    email: string | null
  } | null
}

export default function GelirlerPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [gelirler, setGelirler] = useState<Gelir[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [uyeler, setUyeler] = useState<{ id: string; ad_soyad: string | null }[]>([])
  const [formData, setFormData] = useState({
    uye_id: '',
    tur: '',
    tutar: '',
    tarih: '',
    aciklama: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [selectedUyeId, setSelectedUyeId] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<string>('')

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
      return
    }

    if (user && role === 'admin') {
      fetchGelirler()
      fetchUyeler()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, role, loading])

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      router.push('/login')
    } catch (err: any) {
      console.error('Logout error:', err)
    }
  }

  const fetchUyeler = async () => {
    try {
      const { data, error: err } = await supabase
        .from('uyeler')
        .select('id, ad_soyad')
        .eq('rol', 'uye')
        .order('ad_soyad')

      if (err) {
        console.error('Uyeler fetch error:', err)
        return
      }

      if (data) {
        setUyeler(data)
      }
    } catch (err) {
      console.error('Uyeler fetch error:', err)
    }
  }

  const fetchGelirler = async () => {
    try {
      setLoadingData(true)
      setError(null)

      // Gelirleri çek - tüm kolonları çek (tarih filtresi yok, tüm gelirler gösteriliyor)
      const { data: gelirlerData, error: gelirlerErr } = await supabase
        .from('gelirler')
        .select('*')
        .order('tarih', { ascending: false })
        .order('created_at', { ascending: false })

      if (gelirlerErr) {
        console.error('Gelirler fetch error:', gelirlerErr)
        throw gelirlerErr
      }

      if (!gelirlerData || gelirlerData.length === 0) {
        console.log('No gelirler data found')
        setGelirler([])
        setLoadingData(false)
        return
      }

      // Tablodaki kolonları görmek için log
      console.log('Gelirler sample data:', gelirlerData[0])
      console.log('Gelirler columns:', Object.keys(gelirlerData[0] || {}))

      // Eğer uye_id varsa, üye bilgilerini çek
      const uyeIds = [...new Set(gelirlerData.map((g: any) => g.uye_id).filter(Boolean))]
      
      let uyeMap = new Map()
      if (uyeIds.length > 0) {
        const { data: uyelerData, error: uyelerErr } = await supabase
          .from('uyeler')
          .select('id, ad_soyad, email')
          .in('id', uyeIds)
          // Rol filtresi kaldırıldı - tüm üyeleri çek (uye, pt, admin)

        if (uyelerErr) {
          console.error('Uyeler fetch error:', uyelerErr)
        } else if (uyelerData) {
          uyelerData.forEach((uye: any) => {
            uyeMap.set(uye.id, { ad_soyad: uye.ad_soyad, email: uye.email })
          })
        }
      }

      // uye_id olmayan kayıtlar için paket adından üye bulma
      // "Grup Dersi Paketi" türündeki kayıtlar için açıklama alanından paket adını çıkar
      const uyeIdOlmayanKayitlar = gelirlerData.filter((g: any) => !g.uye_id && (g.tur === 'Grup Dersi Paketi' || g.tur === 'Paket Satın Alma') && g.aciklama)
      
      if (uyeIdOlmayanKayitlar.length > 0) {
        // Açıklama alanından paket adlarını çıkar ve normalize et
        const paketAdlariMap = new Map<string, any[]>() // paket adı -> kayıtlar
        
        uyeIdOlmayanKayitlar.forEach((kayit: any) => {
          let aciklama = kayit.aciklama || ''
          // Önekleri kaldır
          aciklama = aciklama
            .replace(/^Paket Satın Alındı\s*-\s*/i, '')
            .replace(/^Grup Dersi Paketi Satın Alındı\s*-\s*/i, '')
            .trim()
          
          // "Paketi Paketi" tekrarını düzelt
          if (aciklama.includes('Paketi Paketi')) {
            aciklama = aciklama.replace(/\s+Paketi\s*$/, '').trim()
          }
          
          if (aciklama) {
            if (!paketAdlariMap.has(aciklama)) {
              paketAdlariMap.set(aciklama, [])
            }
            paketAdlariMap.get(aciklama)!.push(kayit)
          }
        })

        // Paket adlarından paket ID'lerini bul
        const paketAdlari = Array.from(paketAdlariMap.keys())
        if (paketAdlari.length > 0) {
          const { data: paketlerData } = await supabase
            .from('grup_ders_paketleri')
            .select('id, ad')
            .in('ad', paketAdlari)

          if (paketlerData && paketlerData.length > 0) {
            const paketIdMap = new Map<string, number>()
            paketlerData.forEach((p: any) => {
              paketIdMap.set(p.ad, p.id)
            })

            // Her paket için üyeleri bul
            const bulunanUyeIds = new Set<string>()
            for (const [paketAdi, kayitlar] of paketAdlariMap.entries()) {
              const paketId = paketIdMap.get(paketAdi)
              if (paketId) {
                // Bu paketi satın alan tüm üyeleri bul
                const { data: uyePaketleriData } = await supabase
                  .from('uye_paketleri')
                  .select('uye_id, baslangic_tarihi, paket_id')
                  .eq('paket_id', paketId)
                  .eq('aktif', true)
                  .order('baslangic_tarihi', { ascending: false })

                if (uyePaketleriData && uyePaketleriData.length > 0) {
                  // Her kayıt için tarih ve paket ID'sine göre eşleşen üyeyi bul
                  kayitlar.forEach((kayit: any) => {
                    // Tarih eşleşen üyeyi bul
                    const eslesenUye = uyePaketleriData.find((up: any) => {
                      const kayitTarihi = kayit.tarih ? new Date(kayit.tarih).toISOString().split('T')[0] : null
                      const paketTarihi = up.baslangic_tarihi ? new Date(up.baslangic_tarihi).toISOString().split('T')[0] : null
                      return kayitTarihi === paketTarihi
                    })

                    if (eslesenUye) {
                      const uyeId = eslesenUye.uye_id
                      kayit.uye_id = uyeId
                      bulunanUyeIds.add(uyeId)
                    } else if (uyePaketleriData.length === 1) {
                      // Eğer sadece bir üye varsa, onu kullan
                      const uyeId = uyePaketleriData[0].uye_id
                      kayit.uye_id = uyeId
                      bulunanUyeIds.add(uyeId)
                    }
                  })
                }
              }
            }

            // Bulunan üye ID'lerini çek
            if (bulunanUyeIds.size > 0) {
              const { data: ekUyelerData } = await supabase
                .from('uyeler')
                .select('id, ad_soyad, email')
                .in('id', Array.from(bulunanUyeIds))

              if (ekUyelerData) {
                ekUyelerData.forEach((uye: any) => {
                  uyeMap.set(uye.id, { ad_soyad: uye.ad_soyad, email: uye.email })
                })
              }
            }
          }
        }
      }

      // Gelirleri formatla
      const formattedData = gelirlerData.map((gelir: any) => {
        // Açıklama alanını temizle ve standartlaştır
        let aciklama = gelir.aciklama || null
        if (aciklama) {
          // "Paket Satın Alındı - " veya "Grup Dersi Paketi Satın Alındı - " öneklerini kaldır
          aciklama = aciklama
            .replace(/^Paket Satın Alındı\s*-\s*/i, '')
            .replace(/^Grup Dersi Paketi Satın Alındı\s*-\s*/i, '')
            .trim()
          
          // "Paketi Paketi" tekrarını düzelt
          if (aciklama.includes('Paketi Paketi')) {
            aciklama = aciklama.replace(/\s+Paketi\s*$/, '').trim()
          }
        }
        
        return {
        id: gelir.id,
        uye_id: gelir.uye_id || null,
        tutar: gelir.tutar,
        tarih: gelir.tarih,
        tur: gelir.tur || gelir.kategori || null,
          aciklama: aciklama,
        uye: gelir.uye_id ? (uyeMap.get(gelir.uye_id) || null) : null,
        }
      })

      console.log('Formatted gelirler data:', formattedData)
      setGelirler(formattedData as Gelir[])
    } catch (err: any) {
      console.error('Gelirler fetch error:', err)
      setError(err.message || 'Gelirler yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  // Form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const insertData: any = {
        tutar: parseFloat(formData.tutar),
        tarih: formData.tarih,
        tur: formData.tur || null,
      }

      // Eğer üye seçildiyse ekle
      if (formData.uye_id) {
        insertData.uye_id = formData.uye_id
      }

      // Eğer aciklama kolonu varsa ekle
      if (formData.aciklama) {
        insertData.aciklama = formData.aciklama
      }

      const { error: insertError } = await supabase.from('gelirler').insert(insertData)

      if (insertError) {
        throw insertError
      }

      // Formu sıfırla ve kapat
      setFormData({
        uye_id: '',
        tur: '',
        tutar: '',
        tarih: '',
        aciklama: '',
      })
      setShowForm(false)
      
      // Listeyi yenile
      await fetchGelirler()
    } catch (err: any) {
      console.error('Gelir ekleme hatası:', err)
      setError(err.message || 'Gelir eklenirken bir hata oluştu')
    } finally {
      setSubmitting(false)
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

  const formatTutar = (tutar: number | null) => {
    if (!tutar) return '-'
    return `${tutar.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`
  }

  // Filtrelenmiş gelirleri hesapla
  const filteredGelirler = gelirler.filter((gelir) => {
    // Üye filtresi
    if (selectedUyeId && gelir.uye_id !== selectedUyeId) {
      return false
    }

    // Kategori filtresi
    if (selectedCategory) {
      if (selectedCategory === 'PT Seans Ödemesi') {
        // PT Seansı veya PT Seans Ödemesi
        if (gelir.tur !== 'PT Seans Ödemesi' && gelir.tur !== 'PT Seansı') {
          return false
        }
      } else if (selectedCategory === 'Paket Satın Alma') {
        // Paket satın alma ile ilgili tüm türleri kontrol et
        const paketTurleri = [
          'Paket Satın Alma',
          'Grup Dersi Paketi',
          'Grup Dersi Paketi Satın Alındı',
        ]
        if (!gelir.tur || !paketTurleri.some((tur) => gelir.tur === tur)) {
          return false
        }
      } else if (selectedCategory === gelir.tur) {
        // Diğer kategoriler için direkt eşleşme
        return true
      } else {
        return false
      }
    }

    return true
  })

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
          <h1 className="text-xl font-bold text-white">FitFlow - Gelirler</h1>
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
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Gelirler
              </div>
              <Link
                href="/admin/giderler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Giderler
              </Link>
              <Link
                href="/admin/pt-seanslari"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                PT Seansları
              </Link>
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

            {/* Yeni Gelir Ekle Butonu */}
            <div className="mb-3 flex justify-end">
              <button
                onClick={() => setShowForm(!showForm)}
                className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
              >
                {showForm ? 'İptal' : 'Yeni Gelir Ekle'}
              </button>
            </div>

            {/* Yeni Gelir Ekle Formu */}
            {showForm && (
              <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-white">Yeni Gelir Ekle</h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label htmlFor="uye_id" className="block text-xs font-medium text-gray-300">
                        Üye (Opsiyonel)
                      </label>
                      <select
                        id="uye_id"
                        value={formData.uye_id}
                        onChange={(e) => setFormData({ ...formData, uye_id: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Üye Seçin (Opsiyonel)</option>
                        {uyeler.map((uye) => (
                          <option key={uye.id} value={uye.id}>
                            {uye.ad_soyad || uye.id}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="tur" className="block text-xs font-medium text-gray-300">
                        Gelir Türü *
                      </label>
                      <select
                        id="tur"
                        required
                        value={formData.tur}
                        onChange={(e) => setFormData({ ...formData, tur: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Tür Seçin</option>
                        <option value="Üyelik Ödemesi">Üyelik Ödemesi</option>
                        <option value="PT Seans Ödemesi">PT Seans Ödemesi</option>
                        <option value="Paket Satın Alma">Paket Satın Alma</option>
                        <option value="Ders Ödemesi">Ders Ödemesi</option>
                        <option value="Ekstra Hizmet">Ekstra Hizmet</option>
                        <option value="Diğer">Diğer</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="tutar" className="block text-xs font-medium text-gray-300">
                        Tutar (₺) *
                      </label>
                      <input
                        type="number"
                        id="tutar"
                        required
                        step="0.01"
                        min="0"
                        value={formData.tutar}
                        onChange={(e) => setFormData({ ...formData, tutar: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="0.00"
                      />
                    </div>

                    <div>
                      <label htmlFor="tarih" className="block text-xs font-medium text-gray-300">
                        Tarih *
                      </label>
                      <input
                        type="date"
                        id="tarih"
                        required
                        value={formData.tarih}
                        onChange={(e) => setFormData({ ...formData, tarih: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label htmlFor="aciklama" className="block text-xs font-medium text-gray-300">
                        Açıklama (Opsiyonel)
                      </label>
                      <textarea
                        id="aciklama"
                        rows={2}
                        value={formData.aciklama}
                        onChange={(e) => setFormData({ ...formData, aciklama: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Gelir hakkında açıklama..."
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false)
                        setFormData({
                          uye_id: '',
                          tur: '',
                          tutar: '',
                          tarih: '',
                          aciklama: '',
                        })
                      }}
                      className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="rounded-lg bg-gray-900 border border-gray-800 p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Gelirler</h2>
              </div>

              {/* Filtreler */}
              <div className="mb-3 flex gap-3">
                <div className="flex-1">
                  <label htmlFor="filter_uye" className="block text-xs font-medium text-gray-300 mb-1">
                    Üye Filtresi
                  </label>
                  <select
                    id="filter_uye"
                    value={selectedUyeId}
                    onChange={(e) => setSelectedUyeId(e.target.value)}
                    className="block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  >
                    <option value="">Tüm Üyeler</option>
                    {uyeler.map((uye) => (
                      <option key={uye.id} value={uye.id}>
                        {uye.ad_soyad || uye.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label htmlFor="filter_category" className="block text-xs font-medium text-gray-300 mb-1">
                    Kategori Filtresi
                  </label>
                  <select
                    id="filter_category"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  >
                    <option value="">Tüm Kategoriler</option>
                    <option value="PT Seans Ödemesi">PT Seans Ödemesi</option>
                        <option value="Paket Satın Alma">Paket Satın Alma</option>
                  </select>
                </div>
              </div>

              {loadingData ? (
                <p className="text-gray-400">Yükleniyor...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-800">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Üye
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Tür
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Tutar
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Tarih
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Açıklama
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700 bg-gray-900">
                      {filteredGelirler.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-4 text-center text-sm text-gray-400">
                            {gelirler.length === 0 ? 'Henüz gelir bulunmuyor' : 'Seçilen filtreye uygun gelir bulunmuyor'}
                          </td>
                        </tr>
                      ) : (
                        filteredGelirler.map((gelir) => (
                          <tr key={gelir.id} className="hover:bg-gray-800 transition-colors">
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-white">
                              {gelir.uye?.ad_soyad || '-'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {gelir.tur || '-'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-green-400">
                              {formatTutar(gelir.tutar)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-400">
                              {formatDate(gelir.tarih)}
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-400 max-w-xs truncate">
                              {gelir.aciklama || '-'}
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

