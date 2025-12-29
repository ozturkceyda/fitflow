'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type DersOturumu = {
  id: number
  ders_id: number | null
  tarih: string | null
  saat: string | null
  bitis_saati?: string | null
  baslangic_saati?: string | null
  pt_id?: string | null
  kapasite?: number | null
  dolu_kapasite?: number | null
  ders?: {
    id: number
    ad?: string | null
  } | null
  pt?: {
    id: string
    ad_soyad: string | null
  } | null
}

type Ders = {
  id: number
  ad?: string | null
  aciklama?: string | null
  varsayilan_kapasite?: number | null
  pt_id?: string | null
  baslangic_saati?: string | null
  bitis_saati?: string | null
  tarih?: string | null
}

type PT = {
  id: string
  ad_soyad: string | null
}

export default function GrupDersleriPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [oturumlar, setOturumlar] = useState<DersOturumu[]>([])
  const [dersler, setDersler] = useState<Ders[]>([])
  const [ptList, setPtList] = useState<PT[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showRezervasyonModal, setShowRezervasyonModal] = useState(false)
  const [selectedOturumId, setSelectedOturumId] = useState<number | null>(null)
  const [rezervasyonlar, setRezervasyonlar] = useState<any[]>([])
  const [loadingRezervasyonlar, setLoadingRezervasyonlar] = useState(false)
  const [formData, setFormData] = useState({
    ders_id: '',
    pt_id: '',
    tarih: '',
    baslangic_saati: '',
    bitis_saati: '',
    kapasite: '',
  })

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
      fetchOturumlar()
      fetchDersler()
      fetchPTList()
    }
  }, [user, role, loading, router])

  const fetchPTList = async () => {
    try {
      const { data, error: err } = await supabase
        .from('uyeler')
        .select('id, ad_soyad')
        .eq('rol', 'pt')
        .order('ad_soyad')

      if (err) {
        console.error('PT list fetch error:', err)
        return
      }

      if (data) {
        setPtList(data as PT[])
      }
    } catch (err) {
      console.error('PT list fetch error:', err)
    }
  }

  const fetchDersler = async () => {
    try {
      const { data, error: err } = await supabase
        .from('dersler')
        .select('id, ad, aciklama, varsayilan_kapasite, pt_id, baslangic_saati, bitis_saati, tarih')
        .order('id', { ascending: false })

      if (err) {
        console.error('Dersler fetch error:', err)
        setError('Dersler yüklenirken bir hata oluştu: ' + err.message)
        return
      }

      if (data && data.length > 0) {
        console.log('Fetched dersler:', data) // Debug için
        console.log('First ders sample:', data[0])
        console.log('Ders columns:', Object.keys(data[0]))
        // Verinin doğru geldiğini kontrol et
        data.forEach((d: any) => {
          console.log(`Ders ID: ${d.id}, Ad: "${d.ad}"`)
          if (!d.ad) {
            console.warn(`⚠️ Ders ID ${d.id} için ad kolonu boş!`)
          }
        })
        setDersler(data as Ders[])
      } else {
        console.warn('Dersler data boş geldi veya dizi boş')
        setDersler([])
      }
    } catch (err: any) {
      console.error('Dersler fetch error:', err)
      setError('Dersler yüklenirken bir hata oluştu: ' + (err.message || 'Bilinmeyen hata'))
    }
  }

  const fetchOturumlar = async () => {
    try {
      setLoadingData(true)
      setError(null)

      // Ders oturumlarını çek
      const { data: oturumlarData, error: oturumlarErr } = await supabase
        .from('ders_oturumlari')
        .select('*')
        .order('baslangic_saati', { ascending: false })

      if (oturumlarErr) {
        console.error('Ders oturumları fetch error:', oturumlarErr)
        throw oturumlarErr
      }

      if (!oturumlarData || oturumlarData.length === 0) {
        setOturumlar([])
        setLoadingData(false)
        return
      }

      // Ders ID'lerini topla
      const dersIds = [...new Set(oturumlarData.map((o: any) => o.ders_id).filter(Boolean))]

      // Dersleri çek
      let derslerData: any[] = []
      if (dersIds.length > 0) {
        const { data: dersData, error: dersErr } = await supabase
          .from('dersler')
          .select('*')
          .in('id', dersIds)

        if (!dersErr && dersData) {
          derslerData = dersData
        }
      }

      // PT ID'lerini topla
      const ptIds = [...new Set(oturumlarData.map((o: any) => o.pt_id).filter(Boolean))]
      
      // PT bilgilerini çek
      let ptMap = new Map()
      if (ptIds.length > 0) {
        const { data: ptData, error: ptErr } = await supabase
          .from('uyeler')
          .select('id, ad_soyad')
          .in('id', ptIds)

        if (!ptErr && ptData) {
          ptData.forEach((pt: any) => {
            ptMap.set(pt.id, { id: pt.id, ad_soyad: pt.ad_soyad })
          })
        }
      }

      // Dersleri map'e çevir
      const dersMap = new Map()
      derslerData.forEach((ders: any) => {
        const dersAdi = ders.ad || null
        console.log(`Mapping ders ${ders.id}: ad = "${dersAdi}"`)
        dersMap.set(ders.id, {
          id: ders.id,
          ad: dersAdi, // dersler tablosunda 'ad' kolonu kullanılıyor
        })
      })
      console.log('DersMap size:', dersMap.size)

      // Rezervasyon sayılarını hesapla
      const oturumIds = oturumlarData.map((o: any) => o.id)
      const { data: rezervasyonData } = await supabase
        .from('grup_rezervasyonlari')
        .select('oturum_id')
        .in('oturum_id', oturumIds)

      const rezervasyonMap = new Map()
      if (rezervasyonData) {
        rezervasyonData.forEach((rez: any) => {
          const count = rezervasyonMap.get(rez.oturum_id) || 0
          rezervasyonMap.set(rez.oturum_id, count + 1)
        })
      }

      // Oturumları formatla
      const formattedOturumlar = oturumlarData.map((oturum: any) => {
        // baslangic_saati ve bitis_saati'den tarih ve saat çıkar
        let tarih: string | null = null
        let saat: string | null = null
        let bitis_saati: string | null = null
        
        if (oturum.baslangic_saati) {
          try {
            const date = new Date(oturum.baslangic_saati)
            // Türkiye tarihini kullan
            const turkeyDate = new Date(date.getTime() + 3 * 60 * 60 * 1000)
            tarih = turkeyDate.toISOString().split('T')[0]
            // Türkiye saatini göster (UTC+3)
            const { hour, minute } = getTurkeyTime(date)
            saat = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
          } catch (e) {
            // Fallback
            tarih = oturum.tarih || oturum.oturum_tarihi || null
            saat = oturum.saat || oturum.oturum_saati || null
          }
        } else {
          tarih = oturum.tarih || oturum.oturum_tarihi || null
          saat = oturum.saat || oturum.oturum_saati || null
        }
        
        if (oturum.bitis_saati) {
          try {
            const date = new Date(oturum.bitis_saati)
            // Türkiye saatini göster (UTC+3)
            const { hour, minute } = getTurkeyTime(date)
            bitis_saati = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
          } catch (e) {
            bitis_saati = null
          }
        }

        const formattedOturum: DersOturumu = {
          id: oturum.id,
          ders_id: oturum.ders_id,
          tarih: tarih,
          saat: saat,
          bitis_saati: bitis_saati,
          baslangic_saati: oturum.baslangic_saati,
          pt_id: oturum.pt_id || null,
          kapasite: oturum.kapasite || null,
          dolu_kapasite: oturum.aktif_katilim || rezervasyonMap.get(oturum.id) || 0,
          ders: dersMap.get(oturum.ders_id) || null,
          pt: oturum.pt_id ? (ptMap.get(oturum.pt_id) || null) : null,
        }
        return formattedOturum
      })

      setOturumlar(formattedOturumlar as DersOturumu[])
    } catch (err: any) {
      console.error('Ders oturumları fetch error:', err)
      setError(err.message || 'Ders oturumları yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      // tarih, başlangıç ve bitiş saatlerini birleştirerek baslangic_saati ve bitis_saati oluştur
      let baslangic_saati: string | null = null
      let bitis_saati: string | null = null
      
      if (formData.tarih && formData.baslangic_saati) {
        // Grup dersleri saat validasyonu: 14:00-19:00 arası olmalı
        const [startHour, startMinute] = formData.baslangic_saati.split(':').map(Number)
        const startTimeInMinutes = startHour * 60 + startMinute
        const minTimeInMinutes = 14 * 60 // 14:00
        const maxTimeInMinutes = 19 * 60 // 19:00
        
        if (startTimeInMinutes < minTimeInMinutes || startTimeInMinutes >= maxTimeInMinutes) {
          throw new Error('Grup dersleri saatleri 14:00 ile 19:00 arasında olmalıdır.')
        }
        
        // Bitiş saati validasyonu
        if (formData.bitis_saati) {
          const [endHour, endMinute] = formData.bitis_saati.split(':').map(Number)
          const endTimeInMinutes = endHour * 60 + endMinute
          
          if (endTimeInMinutes < minTimeInMinutes || endTimeInMinutes > maxTimeInMinutes) {
            throw new Error('Grup dersleri saatleri 14:00 ile 19:00 arasında olmalıdır.')
          }
          
          if (endTimeInMinutes <= startTimeInMinutes) {
            throw new Error('Bitiş saati başlangıç saatinden sonra olmalıdır.')
          }
        }
        
        // tarih formatı: YYYY-MM-DD, saat formatı: HH:MM
        // Kullanıcının girdiği saati olduğu gibi UTC olarak kaydet (timezone dönüşümü yok)
        const [year, month, day] = formData.tarih.split('-').map(Number)
        
        // UTC olarak Date oluştur (girilen saat olduğu gibi kaydedilir)
        baslangic_saati = new Date(Date.UTC(year, month - 1, day, startHour, startMinute, 0, 0)).toISOString()
        
        // Bitiş saati varsa kullan, yoksa başlangıç saatine 1 saat ekle
        if (formData.bitis_saati) {
          const [endHour, endMinute] = formData.bitis_saati.split(':').map(Number)
          bitis_saati = new Date(Date.UTC(year, month - 1, day, endHour, endMinute, 0, 0)).toISOString()
        } else {
          // Varsayılan olarak 1 saat ekle
          const endDate = new Date(baslangic_saati)
          endDate.setUTCHours(endDate.getUTCHours() + 1)
          bitis_saati = endDate.toISOString()
        }
      }

      // Kapasite yoksa, seçilen dersin varsayılan kapasitesini kullan
      let finalKapasite: number | null = null
      if (formData.kapasite) {
        finalKapasite = parseInt(formData.kapasite)
      } else if (formData.ders_id) {
        const selectedDers = dersler.find(d => d.id.toString() === formData.ders_id)
        if (selectedDers?.varsayilan_kapasite) {
          finalKapasite = selectedDers.varsayilan_kapasite
        }
      }

      const insertData: any = {
        ders_id: formData.ders_id ? parseInt(formData.ders_id) : null,
        pt_id: formData.pt_id || null, // Eğitmen seçildiyse ekle
        baslangic_saati: baslangic_saati,
        bitis_saati: bitis_saati,
        kapasite: finalKapasite,
        // durum kolonunu eklemeyelim, eğer varsayılan değer varsa kullanılacak
        // Eğer mutlaka durum eklenmesi gerekiyorsa, constraint'e uygun değeri kullan
        aktif_katilim: 0, // başlangıçta 0
      }

      const { error: insertError } = await supabase.from('ders_oturumlari').insert(insertData)

      if (insertError) {
        throw insertError
      }

      // Formu sıfırla ve kapat
      setFormData({
        ders_id: '',
        pt_id: '',
        tarih: '',
        baslangic_saati: '',
        bitis_saati: '',
        kapasite: '',
      })
      setShowForm(false)

      // Listeyi yenile
      await fetchOturumlar()
    } catch (err: any) {
      console.error('Ders oturumu ekleme hatası:', err)
      setError(err.message || 'Ders oturumu eklenirken bir hata oluştu')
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

  const formatTime = (time: string | null) => {
    if (!time) return '-'
    return time
  }

  const handleDelete = async (oturumId: number) => {
    if (!confirm('Bu ders oturumunu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve tüm rezervasyonlar da silinecektir.')) {
      return
    }

    try {
      setError(null)
      
      // Önce rezervasyonları sil (foreign key constraint'i için)
      const { error: rezervasyonError } = await supabase
        .from('grup_rezervasyonlari')
        .delete()
        .eq('oturum_id', oturumId)

      if (rezervasyonError) {
        console.error('Rezervasyon silme hatası:', rezervasyonError)
        // Rezervasyon silme hatası olsa bile devam et
      }

      // Ders oturumunu sil
      const { error: deleteError } = await supabase
        .from('ders_oturumlari')
        .delete()
        .eq('id', oturumId)

      if (deleteError) {
        throw deleteError
      }

      // Listeyi yenile
      await fetchOturumlar()
    } catch (err: any) {
      console.error('Ders oturumu silme hatası:', err)
      setError(err.message || 'Ders oturumu silinirken bir hata oluştu')
    }
  }

  const fetchRezervasyonlar = async (oturumId: number) => {
    try {
      setLoadingRezervasyonlar(true)
      
      // Rezervasyonları çek
      const { data: rezervasyonData, error: rezervasyonErr } = await supabase
        .from('grup_rezervasyonlari')
        .select('id, uye_id, tarih, durum')
        .eq('oturum_id', oturumId)
        .order('tarih', { ascending: false })

      if (rezervasyonErr) {
        console.error('Rezervasyonlar fetch error:', rezervasyonErr)
        setError('Rezervasyonlar yüklenirken bir hata oluştu')
        return
      }

      if (!rezervasyonData || rezervasyonData.length === 0) {
        setRezervasyonlar([])
        setLoadingRezervasyonlar(false)
        return
      }

      // Üye ID'lerini topla
      const uyeIds = [...new Set(rezervasyonData.map((r: any) => r.uye_id).filter(Boolean))]
      
      // Üye bilgilerini çek
      const { data: uyeData, error: uyeErr } = await supabase
        .from('uyeler')
        .select('id, ad_soyad, email, telefon')
        .in('id', uyeIds)
        .eq('rol', 'uye')

      if (uyeErr) {
        console.error('Üyeler fetch error:', uyeErr)
        setError('Üye bilgileri yüklenirken bir hata oluştu')
        return
      }

      // Üyeleri map'e çevir
      const uyeMap = new Map()
      if (uyeData) {
        uyeData.forEach((uye: any) => {
          uyeMap.set(uye.id, uye)
        })
      }

      // Rezervasyonları üye bilgileriyle birleştir
      const formattedRezervasyonlar = rezervasyonData.map((rez: any) => ({
        ...rez,
        uye: uyeMap.get(rez.uye_id) || null,
      }))

      setRezervasyonlar(formattedRezervasyonlar)
    } catch (err: any) {
      console.error('Rezervasyonlar fetch error:', err)
      setError(err.message || 'Rezervasyonlar yüklenirken bir hata oluştu')
    } finally {
      setLoadingRezervasyonlar(false)
    }
  }

  const getDersAdi = (ders: { ad?: string | null } | Ders | null | undefined): string => {
    if (!ders) return '-'
    // Hem DersOturumu içindeki ders objesi hem de Ders tipi için çalışır
    return (ders as any).ad || 'Ders bilgisi yok'
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600">Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4 lg:px-6">
          <h1 className="text-xl font-bold text-white">FitFlow - Grup Dersleri</h1>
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
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Grup Dersleri
              </div>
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
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {/* Yeni Oturum Ekle Butonu */}
            <div className="mb-3 flex justify-end">
              <button
                onClick={() => setShowForm(!showForm)}
                className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
              >
                {showForm ? 'İptal' : '+ Yeni Ders Oturumu Ekle'}
              </button>
            </div>

            {/* Yeni Oturum Ekle Formu */}
            {showForm && (
              <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-white">Yeni Ders Oturumu Ekle</h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label htmlFor="ders_id" className="block text-xs font-medium text-gray-300">
                        Ders *
                      </label>
                      <select
                        id="ders_id"
                        required
                        value={formData.ders_id}
                        onChange={(e) => {
                          const selectedDersId = e.target.value
                          const selectedDers = dersler.find(d => d.id.toString() === selectedDersId)
                          setFormData({ 
                            ...formData, 
                            ders_id: selectedDersId,
                            // Ders seçildiğinde varsayılan kapasiteyi otomatik yükle
                            kapasite: selectedDers?.varsayilan_kapasite?.toString() || formData.kapasite,
                            // Ders seçildiğinde eğitmeni otomatik yükle
                            pt_id: selectedDers?.pt_id || formData.pt_id
                          })
                        }}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Ders Seçin</option>
                        {dersler.map((ders) => (
                          <option key={ders.id} value={ders.id}>
                            {ders.ad || `Ders ID: ${ders.id}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="pt_id" className="block text-xs font-medium text-gray-300">
                        Eğitmen (Opsiyonel)
                      </label>
                      <select
                        id="pt_id"
                        value={formData.pt_id}
                        onChange={(e) => setFormData({ ...formData, pt_id: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Eğitmen Seçin (Opsiyonel)</option>
                        {ptList.map((pt) => (
                          <option key={pt.id} value={pt.id}>
                            {pt.ad_soyad || pt.id}
                          </option>
                        ))}
                      </select>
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

                    <div>
                      <label htmlFor="baslangic_saati" className="block text-xs font-medium text-gray-300">
                        Başlangıç Saati *
                      </label>
                      <input
                        type="time"
                        id="baslangic_saati"
                        required
                        value={formData.baslangic_saati}
                        onChange={(e) => setFormData({ ...formData, baslangic_saati: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="bitis_saati" className="block text-xs font-medium text-gray-300">
                        Bitiş Saati (Opsiyonel)
                      </label>
                      <input
                        type="time"
                        id="bitis_saati"
                        value={formData.bitis_saati}
                        onChange={(e) => setFormData({ ...formData, bitis_saati: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                      <p className="mt-1 text-xs text-gray-400">Boş bırakılırsa otomatik olarak başlangıç saatine 1 saat eklenir</p>
                    </div>

                    <div>
                      <label htmlFor="kapasite" className="block text-xs font-medium text-gray-300">
                        Kapasite
                      </label>
                      <input
                        type="number"
                        id="kapasite"
                        min="1"
                        value={formData.kapasite}
                        onChange={(e) => setFormData({ ...formData, kapasite: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Maksimum katılımcı sayısı"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false)
                        setFormData({
                          ders_id: '',
                          pt_id: '',
                          tarih: '',
                          baslangic_saati: '',
                          bitis_saati: '',
                          kapasite: '',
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
                      {submitting ? 'Kaydediliyor...' : 'Oturum Ekle'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Oturumlar Tablosu */}
            <div className="rounded-lg bg-gray-900 border border-gray-800 shadow-sm">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-base font-semibold text-white">Ders Oturumları</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Ders
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Tarih
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Saat
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Eğitmen
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Kapasite
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Rezervasyon
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        İşlemler
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700 bg-gray-900">
                    {loadingData ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-4 text-center text-sm text-gray-400">
                          Yükleniyor...
                        </td>
                      </tr>
                    ) : oturumlar.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-4 text-center text-sm text-gray-400">
                          Henüz ders oturumu bulunmamaktadır.
                        </td>
                      </tr>
                    ) : (
                      oturumlar.map((oturum) => (
                        <tr key={oturum.id} className="hover:bg-gray-800">
                          <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-white">
                            {oturum.ders?.ad || (oturum.ders_id ? `Ders ID: ${oturum.ders_id}` : 'Ders bilgisi yok')}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {formatDate(oturum.tarih)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {oturum.saat && oturum.bitis_saati
                              ? `${formatTime(oturum.saat)} - ${formatTime(oturum.bitis_saati)}`
                              : formatTime(oturum.saat)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {oturum.pt?.ad_soyad || '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {oturum.kapasite || 'Sınırsız'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            <span
                              onClick={() => {
                                if (oturum.id && (oturum.dolu_kapasite || 0) > 0) {
                                  setSelectedOturumId(oturum.id)
                                  setShowRezervasyonModal(true)
                                  fetchRezervasyonlar(oturum.id)
                                }
                              }}
                              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold transition-colors ${
                                (oturum.dolu_kapasite || 0) > 0 ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                              } ${
                                oturum.kapasite && (oturum.dolu_kapasite || 0) >= oturum.kapasite
                                  ? 'bg-red-900/50 text-red-300 border border-red-700'
                                  : (oturum.dolu_kapasite || 0) > 0
                                  ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-700'
                                  : 'bg-green-900/50 text-green-300 border border-green-700'
                              }`}
                            >
                              {oturum.dolu_kapasite || 0} / {oturum.kapasite || '∞'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm">
                            <button
                              onClick={() => oturum.id && handleDelete(oturum.id)}
                              className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                            >
                              Sil
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Rezervasyon Detay Modal */}
      {showRezervasyonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
          <div className="w-full max-w-2xl rounded-lg bg-gray-900 border border-gray-800 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-700 px-6 py-4">
              <h3 className="text-base font-semibold text-white">Derse Katılan Üyeler</h3>
              <button
                onClick={() => {
                  setShowRezervasyonModal(false)
                  setSelectedOturumId(null)
                  setRezervasyonlar([])
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="max-h-96 overflow-y-auto px-6 py-4">
              {loadingRezervasyonlar ? (
                <p className="text-center text-gray-400">Yükleniyor...</p>
              ) : rezervasyonlar.length === 0 ? (
                <p className="text-center text-gray-400">Bu derse katılan üye bulunmamaktadır.</p>
              ) : (
                <div className="space-y-3">
                  {rezervasyonlar.map((rezervasyon) => (
                    <div
                      key={rezervasyon.id}
                      className="flex items-center justify-between rounded-lg border border-gray-700 p-4 hover:bg-gray-800"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-white">
                          {rezervasyon.uye?.ad_soyad || 'Üye bilgisi yok'}
                        </p>
                        {rezervasyon.uye?.email && (
                          <p className="text-sm text-gray-400">{rezervasyon.uye.email}</p>
                        )}
                        {rezervasyon.uye?.telefon && (
                          <p className="text-sm text-gray-400">{rezervasyon.uye.telefon}</p>
                        )}
                      </div>
                      <div className="text-right">
                        {rezervasyon.tarih && (
                          <p className="text-sm text-gray-400">
                            Rezervasyon: {formatDate(rezervasyon.tarih)}
                          </p>
                        )}
                        {rezervasyon.durum && (
                          <span
                            className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                              rezervasyon.durum === 'onaylandi'
                                ? 'bg-green-900/50 text-green-300 border border-green-700'
                                : rezervasyon.durum === 'iptal'
                                ? 'bg-red-900/50 text-red-300 border border-red-700'
                                : 'bg-yellow-900/50 text-yellow-300 border border-yellow-700'
                            }`}
                          >
                            {rezervasyon.durum === 'onaylandi'
                              ? 'Onaylandı'
                              : rezervasyon.durum === 'iptal'
                              ? 'İptal'
                              : rezervasyon.durum}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="border-t border-gray-700 px-6 py-4">
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setShowRezervasyonModal(false)
                    setSelectedOturumId(null)
                    setRezervasyonlar([])
                  }}
                  className="rounded-md bg-gray-600 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

