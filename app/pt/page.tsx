'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'

type PTSeansi = {
  id: string
  pt_id: string
  uye_id: string
  tarih?: string | null
  saat?: string | null
  durum?: string | null
  ucret?: number | null
  iptal_gerekcesi?: string | null
  uye?: {
    ad_soyad: string
  }
}

type GrupDersi = {
  id: number
  ders_id: number | null
  tarih?: string | null
  saat?: string | null
  bitis_saati?: string | null
  kapasite?: number | null
  dolu_kapasite?: number | null
  ders?: {
    id: number
    ad?: string | null
  } | null
}

// Türkiye saatini hesaplayan helper function
const getTurkeyTime = (date: Date) => {
  // UTC+3 (Türkiye saati)
  const turkeyOffset = 3 * 60 * 60 * 1000
  const turkeyTime = new Date(date.getTime() + turkeyOffset)
  return {
    hour: turkeyTime.getUTCHours(),
    minute: turkeyTime.getUTCMinutes()
  }
}

export default function PTPage() {
  const { user, role, loading } = useAuth('pt')
  const router = useRouter()
  const [seanslar, setSeanslar] = useState<PTSeansi[]>([])
  const [grupDersleri, setGrupDersleri] = useState<GrupDersi[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loadingData, setLoadingData] = useState(false)
  const [loadingGrupDersleri, setLoadingGrupDersleri] = useState(false)
  const [updatingSeans, setUpdatingSeans] = useState<string | null>(null)
  const [showIptalModal, setShowIptalModal] = useState(false)
  const [iptalSeansId, setIptalSeansId] = useState<string | null>(null)
  const [iptalGerekcesi, setIptalGerekcesi] = useState('')
  const [activeTab, setActiveTab] = useState<'seanslar' | 'grup-dersleri' | 'uyeler'>('seanslar')
  const [uyeler, setUyeler] = useState<{ id: string; ad_soyad: string | null; email: string | null }[]>([])
  const [loadingUyeler, setLoadingUyeler] = useState(false)
  const [selectedUyeId, setSelectedUyeId] = useState<string | null>(null)
  const [uyeninOlcumleri, setUyeninOlcumleri] = useState<any[]>([])
  const [loadingOlcumler, setLoadingOlcumler] = useState(false)
  const [showOlcumModal, setShowOlcumModal] = useState(false)
  const [ptAdi, setPtAdi] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [loading, user, router])

  useEffect(() => {
    if (user && role === 'pt') {
      // Supabase yapılandırmasını kontrol et
      if (!isSupabaseConfigured()) {
        setError('Supabase yapılandırması eksik. Lütfen .env.local dosyasını kontrol edin.')
        return
      }
      
      fetchPTAdi()
      fetchSeanslar()
      fetchGrupDersleri()
      if (activeTab === 'uyeler') {
        fetchUyeler()
      }
    }
  }, [user, role, activeTab])

  const fetchPTAdi = async () => {
    if (!user) return

    try {
      const { data, error: err } = await supabase
        .from('uyeler')
        .select('ad_soyad')
        .eq('id', user.id)
        .single()

      if (err) {
        console.error('PT adı fetch error:', err)
        // Network hatası kontrolü
        if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
          console.error('Bağlantı hatası - PT adı yüklenemedi')
        }
        return
      }

      if (data) {
        setPtAdi(data.ad_soyad)
      }
    } catch (err: any) {
      console.error('PT adı fetch error:', err)
      // Network hatası kontrolü
      if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
        console.error('Bağlantı hatası - PT adı yüklenemedi')
      }
    }
  }

  const fetchSeanslar = async () => {
    if (!user) return

    setLoadingData(true)
    setError(null)

    try {
      // PT seanslarını çek (pt_id = auth.uid())
      // Tüm kolonları çek çünkü saat kolonu olmayabilir
      const { data, error: err } = await supabase
        .from('pt_seanslari')
        .select(`
          *,
          uyeler:uye_id (
            ad_soyad
          )
        `)
        .eq('pt_id', user.id)
        .order('baslangic_saati', { ascending: false })

      if (err) {
        console.error('Supabase query error:', err)
        // Network hatası kontrolü
        if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
          throw new Error('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
        }
        throw err
      }

      // Veriyi düzenle - baslangic_saati'den tarih ve saat bilgilerini çıkar
      const formattedData = (data || []).map((seans: any) => {
        let tarih: string | null = null
        let saat: string | null = null

        // Ana kaynak: baslangic_saati; yedek: seans_tarihi/baslangic_tarihi/created_at
        const primaryDate =
          seans?.baslangic_saati ||
          seans?.seans_tarihi ||
          seans?.baslangic_tarihi ||
          seans?.created_at ||
          null

        if (primaryDate) {
          try {
            const d = new Date(primaryDate)
            if (!isNaN(d.getTime())) {
              // Türkiye saati (UTC+3)
              const turkey = new Date(d.getTime() + 3 * 60 * 60 * 1000)
              tarih = turkey.toISOString().split('T')[0]
              const hour = String(turkey.getUTCHours()).padStart(2, '0')
              const minute = String(turkey.getUTCMinutes()).padStart(2, '0')
              saat = `${hour}:${minute}`
            }
          } catch {
            /* ignore */
          }
        }

        if (!tarih) {
          tarih = seans?.seans_tarihi || seans?.baslangic_tarihi || seans?.created_at || null
        }
        if (!saat) {
          saat = seans?.saat || seans?.seans_saati || null
        }

        return {
          id: seans.id,
          pt_id: seans.pt_id,
          uye_id: seans.uye_id,
          tarih: tarih,
          saat: saat,
          durum: seans.durum || seans.onay_durumu || 'rezerve',
          ucret: seans.ucret || null,
          iptal_gerekcesi: seans.iptal_gerekcesi || seans.gerekce || seans.iptal_nedeni || null,
          uye: seans.uyeler ? { ad_soyad: seans.uyeler.ad_soyad } : undefined,
        }
      })

      setSeanslar(formattedData)
    } catch (err: any) {
      console.error('PT seansları fetch error:', err)
      // Daha açıklayıcı hata mesajları
      if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
        setError('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
      } else if (err.message?.includes('JWT') || err.message?.includes('token')) {
        setError('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.')
      } else {
        setError(err.message || 'Seanslar yüklenirken bir hata oluştu')
      }
    } finally {
      setLoadingData(false)
    }
  }

  const fetchGrupDersleri = async () => {
    if (!user) return

    setLoadingGrupDersleri(true)
    setError(null)

    try {
      // Bu PT'nin eğitmen olduğu grup derslerini çek
      const { data, error: err } = await supabase
        .from('ders_oturumlari')
        .select(`
          *,
          dersler:ders_id (
            id,
            ad
          )
        `)
        .eq('pt_id', user.id)
        .order('baslangic_saati', { ascending: false })

      if (err) {
        console.error('Supabase query error:', err)
        // Network hatası kontrolü
        if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
          throw new Error('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
        }
        throw err
      }

      if (!data || data.length === 0) {
        setGrupDersleri([])
        setLoadingGrupDersleri(false)
        return
      }

      // Rezervasyon sayılarını hesapla
      const oturumIds = data.map((o: any) => o.id)
      console.log('PT Panel - Oturum ID\'leri:', oturumIds)
      
      // grup_rezervasyonlari tablosundan rezervasyonları çek
      let rezervasyonData: any[] = []
      
      if (oturumIds.length > 0) {
        const { data: directData, error: directError } = await supabase
          .from('grup_rezervasyonlari')
          .select('oturum_id, durum')
          .in('oturum_id', oturumIds)
        
        if (directError) {
          console.error('PT Panel - Rezervasyon sorgu hatası:', directError)
          // RLS hatası olabilir, bu durumda boş bırak
        } else {
          rezervasyonData = directData || []
        }
      }
      
      console.log('PT Panel - Tüm rezervasyonlar:', rezervasyonData)
      console.log('PT Panel - Rezervasyon sayısı:', rezervasyonData?.length || 0)

      const rezervasyonMap = new Map()
      if (rezervasyonData && rezervasyonData.length > 0) {
        // İptal edilmemiş rezervasyonları say (durum null veya 'iptal' olmayanlar)
        const aktifRezervasyonlar = rezervasyonData.filter((rez: any) => {
          const durum = rez.durum
          const isAktif = !durum || durum !== 'iptal'
          console.log(`PT Panel - Rezervasyon oturum_id: ${rez.oturum_id}, durum: ${durum}, aktif: ${isAktif}`)
          return isAktif
        })
        console.log('PT Panel - Aktif rezervasyonlar:', aktifRezervasyonlar)
        
        aktifRezervasyonlar.forEach((rez: any) => {
          const oturumId = rez.oturum_id
          const count = rezervasyonMap.get(oturumId) || 0
          rezervasyonMap.set(oturumId, count + 1)
          console.log(`PT Panel - Oturum ${oturumId} için rezervasyon sayısı: ${count + 1}`)
        })
      }
      
      console.log('PT Panel - Rezervasyon Map:', Array.from(rezervasyonMap.entries()))
      console.log('PT Panel - Her oturum için rezervasyon sayısı:')
      data.forEach((oturum: any) => {
        const count = rezervasyonMap.get(oturum.id) || 0
        console.log(`  Oturum ${oturum.id}: ${count} rezervasyon`)
      })

      // Veriyi düzenle
      const formattedData = data.map((oturum: any) => {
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
            tarih = null
            saat = null
          }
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
        
        return {
          id: oturum.id,
          ders_id: oturum.ders_id,
          tarih: tarih,
          saat: saat,
          bitis_saati: bitis_saati,
          kapasite: oturum.kapasite || null,
          dolu_kapasite: rezervasyonMap.get(oturum.id) || 0,
          ders: oturum.dersler ? {
            id: oturum.dersler.id,
            ad: oturum.dersler.ad || null
          } : null,
        }
      })

      setGrupDersleri(formattedData)
    } catch (err: any) {
      console.error('Grup dersleri fetch error:', err)
      // Daha açıklayıcı hata mesajları
      if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
        setError('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
      } else if (err.message?.includes('JWT') || err.message?.includes('token')) {
        setError('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.')
      } else {
        setError(err.message || 'Grup dersleri yüklenirken bir hata oluştu')
      }
    } finally {
      setLoadingGrupDersleri(false)
    }
  }

  const handleIptalClick = (seansId: string) => {
    setIptalSeansId(seansId)
    setIptalGerekcesi('')
    setShowIptalModal(true)
  }

  const handleIptalOnayla = async () => {
    if (!iptalSeansId) return

    if (!iptalGerekcesi.trim()) {
      setError('Lütfen iptal gerekçesini giriniz.')
      return
    }

    await handleSeansDurum(iptalSeansId, 'iptal', iptalGerekcesi.trim())
    setShowIptalModal(false)
    setIptalSeansId(null)
    setIptalGerekcesi('')
  }

  const handleSeansDurum = async (seansId: string, yeniDurum: string, gerekce?: string) => {
    setUpdatingSeans(seansId)
    setError(null)

    try {
      // Önce seans bilgilerini çek (ücret ve üye bilgisi için)
      const { data: seansData, error: seansFetchError } = await supabase
        .from('pt_seanslari')
        .select('uye_id, ucret, durum, baslangic_saati')
        .eq('id', seansId)
        .single()

      if (seansFetchError || !seansData) {
        throw seansFetchError || new Error('Seans bulunamadı')
      }

      const updateData: any = { durum: yeniDurum }
      
      // Eğer iptal ediliyorsa ve gerekçe varsa ekle
      if (yeniDurum === 'iptal' && gerekce) {
        updateData.iptal_gerekcesi = gerekce
      }

      const { error: updateError } = await supabase
        .from('pt_seanslari')
        .update(updateData)
        .eq('id', seansId)

      if (updateError) {
        throw updateError
      }

      // Seans onaylandığında gelir ekle
      if (yeniDurum === 'onaylandi' && seansData.uye_id && seansData.ucret) {
        const seansTarih = seansData.baslangic_saati 
          ? new Date(seansData.baslangic_saati).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0]

        const { error: gelirError } = await supabase
          .from('gelirler')
          .insert({
            uye_id: seansData.uye_id,
            tutar: seansData.ucret,
            tarih: seansTarih,
            tur: 'PT Seans Ödemesi',
            aciklama: `PT Seansı Rezervasyonu - Seans ID: ${seansId}`,
          })

        if (gelirError) {
          console.error('Gelir kaydı oluşturma hatası:', gelirError)
          // Network hatası kontrolü
          if (gelirError.message?.includes('fetch') || gelirError.message?.includes('network') || gelirError.message?.includes('Failed to fetch')) {
            setError('Bağlantı hatası. Seans onaylandı ancak gelir kaydı oluşturulamadı. Lütfen manuel olarak ekleyin.')
          } else {
            // Gelir eklenemese bile seans durumu güncellendi, kullanıcıya uyarı ver
            setError('Seans onaylandı ancak gelir kaydı oluşturulamadı. Lütfen manuel olarak ekleyin.')
          }
        }
      }

      // Seans iptal edildiğinde, eğer daha önce onaylanmışsa (gelir eklenmişse), gelir kaydını sil
      if (yeniDurum === 'iptal' && seansData.durum === 'onaylandi') {
        // Bu seansa ait gelir kaydını bul ve sil
        const { data: gelirKayitlari, error: gelirFetchError } = await supabase
          .from('gelirler')
          .select('id')
          .eq('uye_id', seansData.uye_id)
          .eq('tur', 'PT Seans Ödemesi')
          .like('aciklama', `%Seans ID: ${seansId}%`)

        if (gelirFetchError) {
          console.error('Gelir kayıtları sorgu hatası:', gelirFetchError)
          // Network hatası kontrolü
          if (gelirFetchError.message?.includes('fetch') || gelirFetchError.message?.includes('network') || gelirFetchError.message?.includes('Failed to fetch')) {
            setError('Bağlantı hatası. Seans iptal edildi ancak gelir kaydı silinemedi. Lütfen manuel olarak silin.')
          }
        } else if (gelirKayitlari && gelirKayitlari.length > 0) {
          // İlk eşleşen gelir kaydını sil (genellikle tek bir kayıt olmalı)
          const { error: gelirSilmeError } = await supabase
            .from('gelirler')
            .delete()
            .eq('id', gelirKayitlari[0].id)

          if (gelirSilmeError) {
            console.error('İptal edilen seansın gelir kaydı silinirken hata:', gelirSilmeError)
            // Network hatası kontrolü
            if (gelirSilmeError.message?.includes('fetch') || gelirSilmeError.message?.includes('network') || gelirSilmeError.message?.includes('Failed to fetch')) {
              setError('Bağlantı hatası. Seans iptal edildi ancak gelir kaydı silinemedi. Lütfen manuel olarak silin.')
            } else {
              // Hata olsa bile devam et, kullanıcıya bilgi ver
              setError('Seans iptal edildi ancak gelir kaydı silinemedi. Lütfen manuel olarak silin.')
            }
          }
        }
      }

      // Listeyi yenile
      await fetchSeanslar()
    } catch (err: any) {
      console.error('Seans durumu güncelleme hatası:', err)
      const errorMessage = err.message || 'Seans durumu güncellenirken bir hata oluştu'
      // Daha açıklayıcı hata mesajları
      if (errorMessage.includes('fetch') || errorMessage.includes('network') || errorMessage.includes('Failed to fetch')) {
        setError('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve tekrar deneyin.')
      } else if (errorMessage.includes('JWT') || errorMessage.includes('token')) {
        setError('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.')
      } else if (errorMessage.includes('check constraint')) {
        setError('Durum değeri geçersiz. Lütfen Supabase constraint ayarlarını kontrol edin.')
      } else {
        setError(errorMessage)
      }
    } finally {
      setUpdatingSeans(null)
    }
  }

  const fetchUyeler = async () => {
    if (!user) return

    setLoadingUyeler(true)
    setError(null)

    try {
      // Tüm üyeleri çek
      const { data, error: err } = await supabase
        .from('uyeler')
        .select('id, ad_soyad, email')
        .eq('rol', 'uye')
        .order('ad_soyad')

      if (err) {
        console.error('Supabase query error:', err)
        // Network hatası kontrolü
        if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
          throw new Error('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
        }
        throw err
      }

      setUyeler(data || [])
    } catch (err: any) {
      console.error('Üyeler fetch error:', err)
      // Daha açıklayıcı hata mesajları
      if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
        setError('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
      } else if (err.message?.includes('JWT') || err.message?.includes('token')) {
        setError('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.')
      } else {
        setError(err.message || 'Üyeler yüklenirken bir hata oluştu')
      }
    } finally {
      setLoadingUyeler(false)
    }
  }

  const fetchUyeninOlcumleri = async (uyeId: string) => {
    setLoadingOlcumler(true)
    setError(null)

    try {
      console.log('Ölçümler çekiliyor, uyeId:', uyeId)
      
      const { data, error: err } = await supabase
        .from('olcumler')
        .select('*')
        .eq('uye_id', uyeId)
        .order('tarih', { ascending: false })

      console.log('Ölçümler sorgu sonucu:', { data, error: err })

      if (err) {
        console.error('Ölçümler fetch error detayı:', err)
        // Network hatası kontrolü
        if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
          throw new Error('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
        }
        throw err
      }

      console.log('Çekilen ölçüm sayısı:', data?.length || 0)
      if (data && data.length > 0) {
        console.log('İlk ölçüm örneği:', data[0])
      }

      setUyeninOlcumleri(data || [])
    } catch (err: any) {
      console.error('Ölçümler fetch error:', err)
      // Daha açıklayıcı hata mesajları
      if (err.message?.includes('fetch') || err.message?.includes('network') || err.message?.includes('Failed to fetch')) {
        setError('Bağlantı hatası. İnternet bağlantınızı kontrol edin ve sayfayı yenileyin.')
      } else if (err.message?.includes('JWT') || err.message?.includes('token')) {
        setError('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.')
      } else if (err.message?.includes('permission') || err.message?.includes('policy') || err.message?.includes('RLS')) {
        setError('Ölçümleri görüntüleme yetkiniz yok. Lütfen Supabase RLS politikalarını kontrol edin.')
      } else {
        setError(err.message || 'Ölçümler yüklenirken bir hata oluştu')
      }
    } finally {
      setLoadingOlcumler(false)
    }
  }

  const handleUyeClick = async (uyeId: string) => {
    setSelectedUyeId(uyeId)
    setShowOlcumModal(true)
    await fetchUyeninOlcumleri(uyeId)
  }

  const formatDate = (date: string | null | undefined) => {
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
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-white">FitFlow - PT Paneli</h1>
            {ptAdi && (
              <p className="text-lg text-white">
                Merhaba <span className="font-semibold">{ptAdi}</span>
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="w-64 flex-shrink-0">
            <nav className="space-y-1 rounded-lg bg-gray-900 p-4 shadow-sm border border-gray-800">
              <button
                onClick={() => setActiveTab('seanslar')}
                className={`w-full rounded-md px-4 py-2 text-left text-sm font-medium transition-colors ${
                  activeTab === 'seanslar'
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-purple-600/20 hover:text-purple-400'
                }`}
              >
                Seanslarım
              </button>
              <button
                onClick={() => setActiveTab('uyeler')}
                className={`w-full rounded-md px-4 py-2 text-left text-sm font-medium transition-colors ${
                  activeTab === 'uyeler'
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-purple-600/20 hover:text-purple-400'
                }`}
              >
                Üyelerim
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            <div className="rounded-lg bg-gray-900 p-6 shadow-sm border border-gray-800">
              {/* Tab Navigation - Sadece seanslar ve grup dersleri için */}
              {(activeTab === 'seanslar' || activeTab === 'grup-dersleri') && (
                <div className="mb-4 border-b border-gray-700">
                  <nav className="-mb-px flex space-x-8">
                    <button
                      onClick={() => setActiveTab('seanslar')}
                      className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${
                        activeTab === 'seanslar'
                          ? 'border-purple-500 text-purple-400'
                          : 'border-transparent text-gray-400 hover:border-gray-600 hover:text-gray-300'
                      }`}
                    >
                      PT Seanslarım
                    </button>
                    <button
                      onClick={() => setActiveTab('grup-dersleri')}
                      className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${
                        activeTab === 'grup-dersleri'
                          ? 'border-purple-500 text-purple-400'
                          : 'border-transparent text-gray-400 hover:border-gray-600 hover:text-gray-300'
                      }`}
                    >
                      Grup Derslerim
                    </button>
                  </nav>
                </div>
              )}

              {activeTab === 'uyeler' ? (
                <>
                  <h2 className="mb-4 text-xl font-semibold text-white">Üyelerim</h2>

                  {error && (
                    <div className="mb-4 rounded-md bg-red-900/30 border border-red-800 p-3">
                      <p className="text-sm text-red-300">{error}</p>
                    </div>
                  )}

                  {loadingUyeler ? (
                    <p className="text-gray-400">Yükleniyor...</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-700">
                        <thead className="bg-gray-800">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              Ad Soyad
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              Email
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              İşlemler
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700 bg-gray-900">
                          {uyeler.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="px-6 py-4 text-center text-sm text-gray-400">
                                Henüz üye bulunmuyor
                              </td>
                            </tr>
                          ) : (
                            uyeler.map((uye) => (
                              <tr key={uye.id} className="hover:bg-gray-800 transition-colors">
                                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-white">
                                  {uye.ad_soyad || '-'}
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-400">
                                  {uye.email || '-'}
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-sm">
                                  <button
                                    onClick={() => handleUyeClick(uye.id)}
                                    className="rounded-md bg-purple-600 px-3 py-1 text-xs font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                                  >
                                    Ölçümleri Görüntüle
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : activeTab === 'seanslar' ? (
                <>
                  <h2 className="mb-4 text-xl font-semibold text-white">PT Seanslarım</h2>

              {error && (
                <div className="mb-4 rounded-md bg-red-900/30 border border-red-800 p-3">
                  <p className="text-sm text-red-300">{error}</p>
                </div>
              )}

              {loadingData ? (
                <p className="text-gray-400">Yükleniyor...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-800">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Üye
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Tarih
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Saat
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Ücret
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Durum
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          İşlemler
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700 bg-gray-900">
                      {seanslar.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-6 py-4 text-center text-sm text-gray-400">
                            Henüz seans bulunmuyor
                          </td>
                        </tr>
                      ) : (
                        seanslar.map((seans) => (
                          <tr key={seans.id} className="hover:bg-gray-800">
                            <td className="whitespace-nowrap px-6 py-4 text-sm text-white">
                              {seans.uye?.ad_soyad || seans.uye_id}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-400">
                              {formatDate(seans.tarih) || '-'}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-400">
                              {seans.saat || '-'}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-white">
                              {seans.ucret ? `${seans.ucret.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺` : '-'}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-sm">
                              <div className="flex flex-col gap-1">
                                <span
                                  className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                    seans.durum === 'approved' || seans.durum === 'onaylandi' || seans.durum === 'onaylandı'
                                      ? 'bg-green-900/50 text-green-300 border border-green-700'
                                      : seans.durum === 'cancelled' || seans.durum === 'iptal' || seans.durum === 'iptal_edildi'
                                      ? 'bg-red-900/50 text-red-300 border border-red-700'
                                      : seans.durum === 'rezerve'
                                      ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-700'
                                      : 'bg-gray-800 text-gray-300 border border-gray-700'
                                  }`}
                                >
                                  {seans.durum === 'approved' || seans.durum === 'onaylandi' || seans.durum === 'onaylandı'
                                    ? 'Onaylandı'
                                    : seans.durum === 'cancelled' || seans.durum === 'iptal' || seans.durum === 'iptal_edildi'
                                    ? 'İptal Edildi'
                                    : seans.durum === 'rezerve'
                                    ? 'Rezerve'
                                    : seans.durum || 'Beklemede'}
                                </span>
                                {seans.durum === 'iptal' && seans.iptal_gerekcesi && (
                                  <span className="text-xs text-gray-400 italic" title={seans.iptal_gerekcesi}>
                                    {seans.iptal_gerekcesi.length > 30 
                                      ? `${seans.iptal_gerekcesi.substring(0, 30)}...` 
                                      : seans.iptal_gerekcesi}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-400 max-w-xs">
                              {seans.durum === 'iptal' || seans.durum === 'iptal_edildi' || seans.durum === 'cancelled' ? (
                                seans.iptal_gerekcesi ? (
                                  <span className="text-xs" title={seans.iptal_gerekcesi}>
                                    {seans.iptal_gerekcesi.length > 50 
                                      ? `${seans.iptal_gerekcesi.substring(0, 50)}...` 
                                      : seans.iptal_gerekcesi}
                                  </span>
                                ) : (
                                  <span className="text-gray-500">Gerekçe belirtilmemiş</span>
                                )
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-sm">
                              {seans.durum === 'rezerve' || !seans.durum ? (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleSeansDurum(seans.id, 'onaylandi')}
                                    disabled={updatingSeans === seans.id}
                                    className="rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50"
                                  >
                                    {updatingSeans === seans.id ? 'İşleniyor...' : 'Onayla'}
                                  </button>
                                  <button
                                    onClick={() => handleIptalClick(seans.id)}
                                    disabled={updatingSeans === seans.id}
                                    className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50"
                                  >
                                    İptal Et
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-gray-500">İşlem yapılamaz</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
                </>
              ) : (
                <>
                  <h2 className="mb-4 text-xl font-semibold text-white">Grup Derslerim</h2>

                  {error && (
                    <div className="mb-4 rounded-md bg-red-900/30 border border-red-800 p-3">
                      <p className="text-sm text-red-300">{error}</p>
                    </div>
                  )}

                  {loadingGrupDersleri ? (
                    <p className="text-gray-400">Yükleniyor...</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-700">
                        <thead className="bg-gray-800">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              Ders
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              Tarih
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              Saat
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              Kapasite
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                              Rezervasyon
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700 bg-gray-900">
                          {grupDersleri.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-400">
                                Henüz grup dersi bulunmuyor
                              </td>
                            </tr>
                          ) : (
                            grupDersleri.map((ders) => (
                              <tr key={ders.id} className="hover:bg-gray-800">
                                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-white">
                                  {ders.ders?.ad || '-'}
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-400">
                                  {formatDate(ders.tarih)}
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-400">
                                  {ders.saat && ders.bitis_saati
                                    ? `${ders.saat} - ${ders.bitis_saati}`
                                    : ders.saat || '-'}
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-400">
                                  {ders.kapasite || '-'}
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-400">
                                  {ders.dolu_kapasite || 0} / {ders.kapasite || '-'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Ölçümler Modal */}
      {showOlcumModal && selectedUyeId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-4xl max-h-[90vh] rounded-lg bg-gray-900 border border-gray-800 p-6 shadow-xl overflow-y-auto">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {uyeler.find((u) => u.id === selectedUyeId)?.ad_soyad || 'Üye'} - Ölçümler
              </h3>
              <button
                onClick={() => {
                  setShowOlcumModal(false)
                  setSelectedUyeId(null)
                  setUyeninOlcumleri([])
                }}
                className="rounded-md text-gray-400 hover:text-gray-300 focus:outline-none"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {loadingOlcumler ? (
              <p className="text-gray-400">Yükleniyor...</p>
            ) : uyeninOlcumleri.length === 0 ? (
              <p className="text-gray-400">Bu üye için henüz ölçüm kaydı bulunmuyor.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead className="bg-gray-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Tarih
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Kilo (kg)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Boy (cm)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        VKİ
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Yağ Oranı (%)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Kas Kütlesi (kg)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Su Oranı (%)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Bel Çevresi (cm)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Göğüs Çevresi (cm)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Kalça Çevresi (cm)
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Notlar
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700 bg-gray-900">
                    {uyeninOlcumleri.map((olcum) => (
                      <tr key={olcum.id} className="hover:bg-gray-800">
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-white">
                          {formatDate(olcum.tarih)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.kilo ? olcum.kilo.toFixed(2) : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.boy ? olcum.boy.toFixed(1) : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.vki ? olcum.vki.toFixed(2) : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.yag_orani ? `${olcum.yag_orani.toFixed(1)}%` : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.kas_kutlesi ? olcum.kas_kutlesi.toFixed(2) : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.su_orani ? `${olcum.su_orani.toFixed(1)}%` : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.bel_cevresi ? olcum.bel_cevresi.toFixed(1) : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.gogus_cevresi ? olcum.gogus_cevresi.toFixed(1) : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                          {olcum.kalca_cevresi ? olcum.kalca_cevresi.toFixed(1) : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400 max-w-xs">
                          {olcum.notlar ? (
                            <span title={olcum.notlar}>
                              {olcum.notlar.length > 30 ? `${olcum.notlar.substring(0, 30)}...` : olcum.notlar}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* İptal Gerekçesi Modal */}
      {showIptalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-md rounded-lg bg-gray-900 border border-gray-800 p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-white">Seansı İptal Et</h3>
            <p className="mb-4 text-sm text-gray-300">
              Lütfen seansı neden iptal ettiğinizi belirtiniz.
            </p>
            <div className="mb-4">
              <label htmlFor="iptal_gerekcesi" className="block text-sm font-medium text-gray-300">
                İptal Gerekçesi <span className="text-red-500">*</span>
              </label>
              <textarea
                id="iptal_gerekcesi"
                rows={4}
                value={iptalGerekcesi}
                onChange={(e) => setIptalGerekcesi(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 shadow-sm focus:border-red-500 focus:outline-none focus:ring-red-500"
                placeholder="Örn: Üye müsait değil, randevu çakışması, vb."
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowIptalModal(false)
                  setIptalSeansId(null)
                  setIptalGerekcesi('')
                }}
                className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Vazgeç
              </button>
              <button
                onClick={handleIptalOnayla}
                disabled={updatingSeans === iptalSeansId || !iptalGerekcesi.trim()}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50"
              >
                {updatingSeans === iptalSeansId ? 'İşleniyor...' : 'İptal Et'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

