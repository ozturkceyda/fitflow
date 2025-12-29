'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

type Stats = {
  toplamUye: number
  toplamGelir: number
  toplamGider?: number
  toplamPTSeans: number
  toplamDers: number
}

type MonthlyRevenue = {
  ay: string
  gelir: number
  gider: number
}

type GelirKaynagi = {
  name: string
  value: number
}

type GiderTuru = {
  name: string
  value: number
}

type MevsimselDers = {
  mevsim: string
  ders_adi: string
  sayi: number
}

type YogunGun = {
  gun: string
  grup_ders: number
  pt_seans: number
  toplam: number
}

type YogunSaat = {
  saat: string
  grup_ders: number
  pt_seans: number
  toplam: number
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7300']

// Mevsim belirleme fonksiyonu
const getMevsim = (date: Date): string => {
  const month = date.getMonth() + 1 // 1-12
  if (month === 12 || month === 1 || month === 2) return 'Kış'
  if (month >= 3 && month <= 5) return 'İlkbahar'
  if (month >= 6 && month <= 8) return 'Yaz'
  return 'Sonbahar'
}

export default function AdminPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const pathname = usePathname()
  const [stats, setStats] = useState<Stats>({
    toplamUye: 0,
    toplamGelir: 0,
    toplamPTSeans: 0,
    toplamDers: 0,
  })
  const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenue[]>([])
  const [gelirKaynaklari, setGelirKaynaklari] = useState<GelirKaynagi[]>([])
  const [giderTurleri, setGiderTurleri] = useState<GiderTuru[]>([])
  const [mevsimselDersler, setMevsimselDersler] = useState<MevsimselDers[]>([])
  const [yogunGunler, setYogunGunler] = useState<YogunGun[]>([])
  const [yogunSaatler, setYogunSaatler] = useState<YogunSaat[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [adminAdi, setAdminAdi] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [loading, user, router])

  useEffect(() => {
    if (user && role === 'admin') {
      fetchAdminAdi()
      fetchDashboardData()
    }
  }, [user, role])

  const fetchAdminAdi = async () => {
    if (!user) return

    try {
      const { data, error: err } = await supabase
        .from('uyeler')
        .select('ad_soyad')
        .eq('id', user.id)
        .single()

      if (err) {
        console.error('Admin adı fetch error:', err)
        return
      }

      if (data) {
        setAdminAdi(data.ad_soyad)
      }
    } catch (err: any) {
      console.error('Admin adı fetch error:', err)
    }
  }

  const fetchDashboardData = async () => {
    try {
      setLoadingData(true)
      setError(null)

      console.log('Dashboard verileri çekiliyor...')

      // Tüm verileri paralel çek
      const [
        uyelerRes,
        gelirlerRes,
        giderlerRes,
        ptSeanslarRes,
        derslerRes,
      ] = await Promise.all([
        supabase.from('uyeler').select('id, rol').eq('rol', 'uye'),
        supabase.from('gelirler').select('tutar, tarih, tur'),
        supabase.from('giderler').select('tutar, tarih, tur'),
        supabase.from('pt_seanslari').select('id'),
        supabase.from('dersler').select('*'),
      ])
      
      console.log('Veri çekme sonuçları:', {
        uyeler: uyelerRes.data?.length || 0,
        gelirler: gelirlerRes.data?.length || 0,
        giderler: giderlerRes.data?.length || 0,
        ptSeanslar: ptSeanslarRes.data?.length || 0,
        dersler: derslerRes.data?.length || 0,
      })

      // Hata kontrolü - kritik olmayan hatalar için boş veri kullan
      const errors: string[] = []
      
      // Verileri güvenli şekilde al
      const uyelerData = uyelerRes.error ? [] : (uyelerRes.data || [])
      const gelirlerData = gelirlerRes.error ? [] : (gelirlerRes.data || [])
      const giderlerData = giderlerRes.error ? [] : (giderlerRes.data || [])
      const ptSeanslarData = ptSeanslarRes.error ? [] : (ptSeanslarRes.data || [])
      const derslerData = derslerRes.error ? [] : (derslerRes.data || [])
      
      if (uyelerRes.error) {
        console.error('Uyeler error:', uyelerRes.error)
        errors.push(`Üyeler: ${uyelerRes.error.message}`)
      }
      if (gelirlerRes.error) {
        console.error('Gelirler error:', gelirlerRes.error)
        errors.push(`Gelirler: ${gelirlerRes.error.message}`)
      }
      if (giderlerRes.error) {
        console.error('Giderler error:', giderlerRes.error)
        errors.push(`Giderler: ${giderlerRes.error.message}`)
      }
      if (ptSeanslarRes.error) {
        console.error('PT Seansları error:', ptSeanslarRes.error)
        errors.push(`PT Seansları: ${ptSeanslarRes.error.message}`)
      }
      if (derslerRes.error) {
        console.error('Dersler error:', derslerRes.error)
        errors.push(`Dersler: ${derslerRes.error.message}`)
      }
      
      // Hataları göster ama dashboard'u boş bırakma
      if (errors.length > 0) {
        console.warn('Dashboard veri çekme hataları:', errors)
        setError(`Bazı veriler yüklenemedi: ${errors.join(', ')}`)
      }
      
      // Ders oturumları ve grup rezervasyonları için ek sorgular
      // NOT: ders_oturumlari tablosunda tarih/saat yerine baslangic_saati/bitis_saati kullanılıyor
      const dersOturumlariRes = await supabase
        .from('ders_oturumlari')
        .select('id, ders_id, baslangic_saati, bitis_saati')
      
      const grupRezervasyonlariRes = await supabase
        .from('grup_rezervasyonlari')
        .select('id, oturum_id, uye_id, tarih')
      
      // PT seansları için detaylı veri çek (yoğun saatler için)
      const ptSeanslariDetayRes = await supabase
        .from('pt_seanslari')
        .select('id, baslangic_saati, bitis_saati')
      
      // Debug log
      console.log('Ders oturumları:', dersOturumlariRes.data?.length || 0)
      console.log('Grup rezervasyonları:', grupRezervasyonlariRes.data?.length || 0)
      if (dersOturumlariRes.error) {
        console.error('Ders oturumları error:', dersOturumlariRes.error)
        // Hata varsa da devam et, dashboard'u boş bırakma
      }
      if (grupRezervasyonlariRes.error) {
        console.error('Grup rezervasyonları error:', grupRezervasyonlariRes.error)
        // Hata varsa da devam et
      }

      // İstatistikleri hesapla
      const toplamUye = uyelerRes.data?.length || 0

      // Toplam gelir hesapla (gelirler tablosundan)
      const toplamGelir = (gelirlerRes.data || []).reduce((sum: number, g: any) => {
        return sum + (parseFloat(g.tutar) || 0)
      }, 0)

      // Toplam gider hesapla
      const toplamGider = (giderlerRes.data || []).reduce((sum: number, g: any) => {
        return sum + (parseFloat(g.tutar) || 0)
      }, 0)

      console.log('Gelirler verisi:', gelirlerRes.data?.length || 0, 'kayıt')
      console.log('Gelirler örnek:', gelirlerRes.data?.slice(0, 3))
      console.log('Toplam gelir:', toplamGelir)
      console.log('Toplam gider:', toplamGider)

      const toplamPTSeans = ptSeanslarRes.data?.length || 0
      const toplamDers = derslerRes.data?.length || 0

      setStats({
        toplamUye,
        toplamGelir,
        toplamGider,
        toplamPTSeans,
        toplamDers,
      })

      // Gelir kaynaklarına göre dağılım (sadece Paket Satın Alma ve PT Seans Ödemesi)
      const gelirKaynakMap = new Map<string, number>()
      if (gelirlerData.length > 0) {
        gelirlerData.forEach((gelir: any) => {
          const tur = gelir.tur || 'Diğer'
          const tutar = parseFloat(gelir.tutar) || 0
          gelirKaynakMap.set(tur, (gelirKaynakMap.get(tur) || 0) + tutar)
        })
        const allowed = ['Paket Satın Alma', 'PT Seans Ödemesi']
        const gelirKaynakData: GelirKaynagi[] = Array.from(gelirKaynakMap.entries())
          .map(([name, value]) => ({ name, value }))
          .filter((g) => allowed.includes(g.name))
          .sort((a, b) => b.value - a.value)
        setGelirKaynaklari(gelirKaynakData)
      } else {
        setGelirKaynaklari([])
      }

      // Gider türlerine göre dağılım
      const giderTurMap = new Map<string, number>()
      if (giderlerData.length > 0) {
        giderlerData.forEach((gider: any) => {
          const tur = gider.tur || 'Diğer'
          const tutar = parseFloat(gider.tutar) || 0
          giderTurMap.set(tur, (giderTurMap.get(tur) || 0) + tutar)
        })
        const giderTurData: GiderTuru[] = Array.from(giderTurMap.entries())
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5) // En çok gider olan 5 tür
        setGiderTurleri(giderTurData)
      } else {
        setGiderTurleri([])
      }

      // Aylık gelir ve gider grafiği için veri hazırla
      const revenueByMonth = new Map<string, { ay: string; gelir: number; gider: number }>()
      
      if (gelirlerData.length > 0) {
        gelirlerData.forEach((gelir: any) => {
          if (gelir.tarih) {
            try {
              const date = new Date(gelir.tarih)
              if (!isNaN(date.getTime())) {
                const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
                const monthName = date.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
                
                if (!revenueByMonth.has(monthKey)) {
                  revenueByMonth.set(monthKey, { ay: monthName, gelir: 0, gider: 0 })
                }
                const current = revenueByMonth.get(monthKey)
                if (current) {
                  current.gelir += parseFloat(gelir.tutar) || 0
                }
              }
            } catch (e) {
              console.error('Gelir tarih parse hatası:', gelir.tarih, e)
            }
          }
        })
      }

      if (giderlerData.length > 0) {
        giderlerData.forEach((gider: any) => {
          if (gider.tarih) {
            try {
              const date = new Date(gider.tarih)
              if (!isNaN(date.getTime())) {
                const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
                const monthName = date.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
                
                if (!revenueByMonth.has(monthKey)) {
                  revenueByMonth.set(monthKey, { ay: monthName, gelir: 0, gider: 0 })
                }
                const current = revenueByMonth.get(monthKey)
                if (current) {
                  current.gider += parseFloat(gider.tutar) || 0
                }
              }
            } catch (e) {
              console.error('Gider tarih parse hatası:', gider.tarih, e)
            }
          }
        })
      }

      // Son 6 ayı al (veya tüm ayları eğer 6 aydan az veri varsa)
      const monthlyData: MonthlyRevenue[] = []
      const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
      const now = new Date()
      
      // Eğer veri varsa, tüm ayları göster (son 12 ay)
      const allMonthKeys = Array.from(revenueByMonth.keys()).sort()
      const monthCount = allMonthKeys.length > 0 ? Math.min(12, allMonthKeys.length) : 6
      
      for (let i = monthCount - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        const monthName = months[date.getMonth()] + ' ' + date.getFullYear()
        
        const existing = revenueByMonth.get(monthKey)
        monthlyData.push({
          ay: monthName,
          gelir: existing ? existing.gelir : 0,
          gider: existing ? existing.gider : 0,
        })
      }

      console.log('Aylık gelir-gider verisi:', monthlyData)
      console.log('RevenueByMonth map:', Array.from(revenueByMonth.entries()))
      setMonthlyRevenue(monthlyData)

      // Mevsimsel ders analizi
      console.log('Mevsimsel analiz için kontrol:', {
        dersOturumlari: dersOturumlariRes.data?.length || 0,
        grupRezervasyonlari: grupRezervasyonlariRes.data?.length || 0,
        dersler: derslerRes.data?.length || 0,
      })

      if (dersOturumlariRes.data && grupRezervasyonlariRes.data && derslerRes.data) {
        // Ders ID'lerini ders adlarıyla eşleştir
        const dersMap = new Map()
        derslerRes.data.forEach((ders: any) => {
          // Farklı kolon isimlerini dene
          const dersAdi = ders.ders_adi || ders.ad || ders.adi || ders.isim || ders.name || ders.baslik || `Ders ${ders.id}`
          dersMap.set(ders.id, dersAdi)
        })

        // Oturum ID'lerini ders ID'leriyle eşleştir
        const oturumDersMap = new Map()
        dersOturumlariRes.data.forEach((oturum: any) => {
          oturumDersMap.set(oturum.id, dersMap.get(oturum.ders_id) || 'Bilinmeyen Ders')
        })

        // Mevsimsel ders sayılarını hesapla
        const mevsimselMap = new Map<string, Map<string, number>>()
        
        grupRezervasyonlariRes.data.forEach((rezervasyon: any) => {
          const dersAdi = oturumDersMap.get(rezervasyon.oturum_id) || 'Bilinmeyen Ders'
          
          // Tarih bilgisini al (rezervasyon tarihi veya oturum tarihi)
          let tarih: Date | null = null
          if (rezervasyon.tarih) {
            tarih = new Date(rezervasyon.tarih)
          } else {
            // Oturum tarihini bul - baslangic_saati'den tarih çıkar
            const oturum = dersOturumlariRes.data?.find((o: any) => o.id === rezervasyon.oturum_id)
            if (oturum?.baslangic_saati) {
              try {
                tarih = new Date(oturum.baslangic_saati)
              } catch (e) {
                // Tarih parse edilemezse null bırak
              }
            }
          }

          if (tarih && !isNaN(tarih.getTime())) {
            const mevsim = getMevsim(tarih)
            const key = `${mevsim}-${dersAdi}`
            
            if (!mevsimselMap.has(mevsim)) {
              mevsimselMap.set(mevsim, new Map())
            }
            const dersMap = mevsimselMap.get(mevsim)!
            dersMap.set(dersAdi, (dersMap.get(dersAdi) || 0) + 1)
          }
        })

        // Veriyi formatla
        const mevsimselData: MevsimselDers[] = []
        mevsimselMap.forEach((dersMap, mevsim) => {
          dersMap.forEach((sayi, dersAdi) => {
            mevsimselData.push({
              mevsim,
              ders_adi: dersAdi,
              sayi,
            })
          })
        })

        // Mevsim sırasına göre sırala
        const mevsimSirasi = ['Kış', 'İlkbahar', 'Yaz', 'Sonbahar']
        mevsimselData.sort((a, b) => {
          const mevsimIndexA = mevsimSirasi.indexOf(a.mevsim)
          const mevsimIndexB = mevsimSirasi.indexOf(b.mevsim)
          if (mevsimIndexA !== mevsimIndexB) {
            return mevsimIndexA - mevsimIndexB
          }
          return b.sayi - a.sayi // Aynı mevsimde sayıya göre sırala
        })

        console.log('Mevsimsel ders verisi:', mevsimselData)
        setMevsimselDersler(mevsimselData)
      } else {
        setMevsimselDersler([])
      }

      // Yoğun Günler Analizi
      const gunMap = new Map<string, { grup_ders: number; pt_seans: number }>()
      const gunIsimleri = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
      
      // Grup dersleri için gün analizi
      if (dersOturumlariRes.data) {
        dersOturumlariRes.data.forEach((oturum: any) => {
          if (oturum.baslangic_saati) {
            try {
              const tarih = new Date(oturum.baslangic_saati)
              if (!isNaN(tarih.getTime())) {
                const gunIndex = tarih.getDay()
                const gunAdi = gunIsimleri[gunIndex]
                
                if (!gunMap.has(gunAdi)) {
                  gunMap.set(gunAdi, { grup_ders: 0, pt_seans: 0 })
                }
                const gunData = gunMap.get(gunAdi)!
                gunData.grup_ders += 1
              }
            } catch (e) {
              console.error('Grup ders tarih parse hatası:', oturum.baslangic_saati, e)
            }
          }
        })
      }
      
      // PT seansları için gün analizi
      if (ptSeanslariDetayRes.data) {
        ptSeanslariDetayRes.data.forEach((seans: any) => {
          if (seans.baslangic_saati) {
            try {
              const tarih = new Date(seans.baslangic_saati)
              if (!isNaN(tarih.getTime())) {
                const gunIndex = tarih.getDay()
                const gunAdi = gunIsimleri[gunIndex]
                
                if (!gunMap.has(gunAdi)) {
                  gunMap.set(gunAdi, { grup_ders: 0, pt_seans: 0 })
                }
                const gunData = gunMap.get(gunAdi)!
                gunData.pt_seans += 1
              }
            } catch (e) {
              console.error('PT seans tarih parse hatası:', seans.baslangic_saati, e)
            }
          }
        })
      }
      
      // Yoğun günler verisini formatla (Pazartesi'den başlayarak)
      const yogunGunlerData: YogunGun[] = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'].map((gun) => {
        const data = gunMap.get(gun) || { grup_ders: 0, pt_seans: 0 }
        return {
          gun,
          grup_ders: data.grup_ders,
          pt_seans: data.pt_seans,
          toplam: data.grup_ders + data.pt_seans,
        }
      })
      setYogunGunler(yogunGunlerData)
      
      // Yoğun Saatler Analizi
      const saatMap = new Map<number, { grup_ders: number; pt_seans: number }>()
      
      // Grup dersleri için saat analizi
      if (dersOturumlariRes.data) {
        dersOturumlariRes.data.forEach((oturum: any) => {
          if (oturum.baslangic_saati) {
            try {
              const tarih = new Date(oturum.baslangic_saati)
              if (!isNaN(tarih.getTime())) {
                const saat = tarih.getUTCHours()
                
                if (!saatMap.has(saat)) {
                  saatMap.set(saat, { grup_ders: 0, pt_seans: 0 })
                }
                const saatData = saatMap.get(saat)!
                saatData.grup_ders += 1
              }
            } catch (e) {
              console.error('Grup ders saat parse hatası:', oturum.baslangic_saati, e)
            }
          }
        })
      }
      
      // PT seansları için saat analizi
      if (ptSeanslariDetayRes.data) {
        ptSeanslariDetayRes.data.forEach((seans: any) => {
          if (seans.baslangic_saati) {
            try {
              const tarih = new Date(seans.baslangic_saati)
              if (!isNaN(tarih.getTime())) {
                const saat = tarih.getUTCHours()
                
                if (!saatMap.has(saat)) {
                  saatMap.set(saat, { grup_ders: 0, pt_seans: 0 })
                }
                const saatData = saatMap.get(saat)!
                saatData.pt_seans += 1
              }
            } catch (e) {
              console.error('PT seans saat parse hatası:', seans.baslangic_saati, e)
            }
          }
        })
      }
      
      // Yoğun saatler verisini formatla (7-19 arası)
      const yogunSaatlerData: YogunSaat[] = []
      for (let saat = 7; saat <= 19; saat++) {
        const data = saatMap.get(saat) || { grup_ders: 0, pt_seans: 0 }
        yogunSaatlerData.push({
          saat: `${saat.toString().padStart(2, '0')}:00`,
          grup_ders: data.grup_ders,
          pt_seans: data.pt_seans,
          toplam: data.grup_ders + data.pt_seans,
        })
      }
      setYogunSaatler(yogunSaatlerData)

      setLoadingData(false)
    } catch (err: any) {
      console.error('Dashboard data fetch error:', err)
      setError(err.message || 'Veri yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070910] text-gray-100">
        <p className="text-gray-300">Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#070910] text-gray-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-800 to-purple-600 shadow">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-white">FitFlow - Admin Dashboard</h1>
            {adminAdi && (
              <p className="text-lg text-white/90">
                Merhaba <span className="font-semibold text-white">{adminAdi}</span>
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="w-72 flex-shrink-0">
            <nav className="space-y-2 rounded-lg bg-[#0f172a] p-5 shadow-sm border border-gray-800">
              {[
                { href: '/admin', label: 'Dashboard' },
                { href: '/admin/uyeler', label: 'Üyeler' },
                { href: '/admin/gelirler', label: 'Gelirler' },
                { href: '/admin/giderler', label: 'Giderler' },
                { href: '/admin/pt-seanslari', label: 'PT Seansları' },
                { href: '/admin/dersler', label: 'Dersler' },
                { href: '/admin/grup-dersleri', label: 'Grup Dersleri' },
                { href: '/admin/paketler', label: 'Paketler' },
                { href: '/admin/raporlar', label: 'Raporlar' },
                { href: '/admin/olcumler', label: 'Ölçümler' },
              ].map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== '/admin' && pathname?.startsWith(item.href + '/'))

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`block w-full rounded-md px-5 py-3 text-left text-base font-medium transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-purple-700 to-purple-500 text-white'
                        : 'text-gray-200 hover:bg-gray-800'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {error && (
              <div className="mb-4 rounded-md bg-red-50 p-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {loadingData ? (
              <div className="space-y-6">
                {/* Loading Skeleton - İstatistik Kartları */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 animate-pulse">
                      <div className="mb-2 h-4 w-24 bg-gray-200 rounded"></div>
                      <div className="h-8 w-16 bg-gray-300 rounded"></div>
                    </div>
                  ))}
                </div>
                {/* Loading Skeleton - Grafikler */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {[1, 2].map((i) => (
                    <div key={i} className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 animate-pulse">
                      <div className="mb-4 h-6 w-48 bg-gray-200 rounded"></div>
                      <div className="h-[300px] bg-gray-100 rounded"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* İstatistik Kartları */}
                <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
                  <div className="group rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-medium opacity-90">Toplam Üye</div>
                      <div className="rounded-full bg-white/20 p-2">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                      </div>
                    </div>
                    <div className="text-3xl font-bold">{stats.toplamUye}</div>
                  </div>
                  
                  <div className="group rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 p-6 text-white shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-medium opacity-90">Toplam Gelir</div>
                      <div className="rounded-full bg-white/20 p-2">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    </div>
                    <div className="text-3xl font-bold">
                      {stats.toplamGelir.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                  
                  <div className="group rounded-xl bg-gradient-to-br from-red-500 to-red-600 p-6 text-white shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-medium opacity-90">Toplam Gider</div>
                      <div className="rounded-full bg-white/20 p-2">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                    </div>
                    <div className="text-3xl font-bold">
                      {(stats.toplamGider || 0).toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                  
                  <div className="group rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 p-6 text-white shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-medium opacity-90">PT Seansları</div>
                      <div className="rounded-full bg-white/20 p-2">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                      </div>
                    </div>
                    <div className="text-3xl font-bold">{stats.toplamPTSeans}</div>
                  </div>
                  
                  <div className="group rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 p-6 text-white shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-medium opacity-90">Net Kar</div>
                      <div className="rounded-full bg-white/20 p-2">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                      </div>
                    </div>
                    <div className={`text-3xl font-bold ${(stats.toplamGelir - (stats.toplamGider || 0)) >= 0 ? 'text-green-200' : 'text-red-200'}`}>
                      {(stats.toplamGelir - (stats.toplamGider || 0)).toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                </div>

                {/* Grafikler - İlk Satır */}
                <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Gelir-Gider Karşılaştırma */}
                  <div className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 transition-all hover:shadow-xl">
                    <h3 className="mb-4 text-lg font-semibold text-gray-100 flex items-center gap-2">
                      <div className="h-1 w-1 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"></div>
                      Gelir vs Gider (Son 6 Ay)
                    </h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={monthlyRevenue}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis 
                          dataKey="ay" 
                          angle={-45} 
                          textAnchor="end" 
                          height={80}
                          tick={{ fill: '#e5e7eb', fontSize: 12 }}
                        />
                        <YAxis 
                          tick={{ fill: '#e5e7eb', fontSize: 12 }}
                          tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                        />
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: '#0f172a', color: '#e5e7eb',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                          }}
                          formatter={(value: number) => [`${value.toLocaleString('tr-TR')} ₺`, '']}
                          labelStyle={{ fontWeight: 'bold', color: '#111827' }}
                        />
                        <Legend 
                          wrapperStyle={{ paddingTop: '20px' }}
                          iconType="line"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="gelir" 
                          stroke="#10b981" 
                          strokeWidth={3}
                          dot={{ fill: '#10b981', r: 5 }}
                          activeDot={{ r: 7 }}
                          name="Gelir (₺)"
                          animationDuration={1000}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="gider" 
                          stroke="#ef4444" 
                          strokeWidth={3}
                          dot={{ fill: '#ef4444', r: 5 }}
                          activeDot={{ r: 7 }}
                          name="Gider (₺)"
                          animationDuration={1000}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Gelir Kaynakları */}
                  <div className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 transition-all hover:shadow-xl">
                    <h3 className="mb-4 text-lg font-semibold text-gray-100 flex items-center gap-2">
                      <div className="h-1 w-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"></div>
                      Gelir Kaynakları
                    </h3>
                    {gelirKaynaklari.length === 0 ? (
                      <div className="flex h-[300px] items-center justify-center text-gray-500">
                        <p>Henüz gelir verisi yok</p>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={gelirKaynaklari} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis 
                            type="number" 
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                            tickFormatter={(value) => `${(value / 1000).toFixed(0)}K ₺`}
                          />
                          <YAxis 
                            dataKey="name" 
                            type="category" 
                            width={140}
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: '#0f172a', color: '#e5e7eb',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                            }}
                            formatter={(value: number) => [`${value.toLocaleString('tr-TR')} ₺`, '']}
                          />
                          <Bar 
                            dataKey="value" 
                            fill="#10b981" 
                            name="Gelir (₺)"
                            radius={[0, 8, 8, 0]}
                            animationDuration={1000}
                          >
                            {gelirKaynaklari.map((entry, index) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={`hsl(${140 + index * 20}, 70%, ${50 + index * 5}%)`}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                </div>

                {/* Grafikler - İkinci Satır */}
                <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Gider Türleri */}
                  <div className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 transition-all hover:shadow-xl">
                    <h3 className="mb-4 text-lg font-semibold text-gray-100 flex items-center gap-2">
                      <div className="h-1 w-1 rounded-full bg-gradient-to-r from-red-500 to-orange-500"></div>
                      Gider Türleri
                    </h3>
                    {giderTurleri.length === 0 ? (
                      <div className="flex h-[300px] items-center justify-center text-gray-500">
                        <p>Henüz gider verisi yok</p>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={giderTurleri} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis 
                            type="number" 
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                            tickFormatter={(value) => `${(value / 1000).toFixed(0)}K ₺`}
                          />
                          <YAxis 
                            dataKey="name" 
                            type="category" 
                            width={140}
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: '#0f172a', color: '#e5e7eb',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                            }}
                            formatter={(value: number) => [`${value.toLocaleString('tr-TR')} ₺`, '']}
                          />
                          <Bar 
                            dataKey="value" 
                            fill="#ef4444" 
                            name="Gider (₺)"
                            radius={[0, 8, 8, 0]}
                            animationDuration={1000}
                          >
                            {giderTurleri.map((entry, index) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={`hsl(${0 + index * 15}, 70%, ${50 + index * 5}%)`}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Grafikler - Üçüncü Satır */}
                <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

                  {/* Aylık Gelir-Gider Bar Grafiği */}
                  <div className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 transition-all hover:shadow-xl">
                    <h3 className="mb-4 text-lg font-semibold text-gray-100 flex items-center gap-2">
                      <div className="h-1 w-1 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"></div>
                      Aylık Gelir-Gider Karşılaştırması
                    </h3>
                    {monthlyRevenue.length === 0 ? (
                      <div className="flex h-[300px] items-center justify-center text-gray-500">
                        <p>Henüz gelir veya gider verisi yok</p>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={monthlyRevenue}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis 
                            dataKey="ay" 
                            angle={-45} 
                            textAnchor="end" 
                            height={80}
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                          />
                          <YAxis 
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                            tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: '#0f172a', color: '#e5e7eb',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                            }}
                            formatter={(value: number) => [`${value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`, '']}
                          />
                          <Legend 
                            wrapperStyle={{ paddingTop: '20px' }}
                            iconType="square"
                          />
                          <Bar 
                            dataKey="gelir" 
                            fill="#10b981" 
                            name="Gelir (₺)"
                            radius={[8, 8, 0, 0]}
                            animationDuration={1000}
                          />
                          <Bar 
                            dataKey="gider" 
                            fill="#ef4444" 
                            name="Gider (₺)"
                            radius={[8, 8, 0, 0]}
                            animationDuration={1000}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Yoğun Günler ve Saatler Grafikleri */}
                <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Yoğun Günler */}
                  <div className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 transition-all hover:shadow-xl">
                    <h3 className="mb-4 text-lg font-semibold text-gray-100 flex items-center gap-2">
                      <div className="h-1 w-1 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"></div>
                      Yoğun Günler
                    </h3>
                    {yogunGunler.length === 0 ? (
                      <div className="flex h-[300px] items-center justify-center text-gray-500">
                        <p>Henüz veri yok</p>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={yogunGunler}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis 
                            dataKey="gun" 
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                          />
                          <YAxis 
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: '#0f172a', color: '#e5e7eb',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                            }}
                          />
                          <Legend 
                            wrapperStyle={{ paddingTop: '20px' }}
                            iconType="square"
                          />
                          <Bar 
                            dataKey="grup_ders" 
                            fill="#8b5cf6" 
                            name="Grup Dersleri"
                            radius={[8, 8, 0, 0]}
                            animationDuration={1000}
                          />
                          <Bar 
                            dataKey="pt_seans" 
                            fill="#ec4899" 
                            name="PT Seansları"
                            radius={[8, 8, 0, 0]}
                            animationDuration={1000}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  {/* Yoğun Saatler */}
                  <div className="rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 transition-all hover:shadow-xl">
                    <h3 className="mb-4 text-lg font-semibold text-gray-100 flex items-center gap-2">
                      <div className="h-1 w-1 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500"></div>
                      Yoğun Saatler
                    </h3>
                    {yogunSaatler.length === 0 ? (
                      <div className="flex h-[300px] items-center justify-center text-gray-500">
                        <p>Henüz veri yok</p>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={yogunSaatler}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis 
                            dataKey="saat" 
                            angle={-45} 
                            textAnchor="end" 
                            height={80}
                            tick={{ fill: '#e5e7eb', fontSize: 11 }}
                          />
                          <YAxis 
                            tick={{ fill: '#e5e7eb', fontSize: 12 }}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: '#0f172a', color: '#e5e7eb',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                            }}
                          />
                          <Legend 
                            wrapperStyle={{ paddingTop: '20px' }}
                            iconType="square"
                          />
                          <Bar 
                            dataKey="grup_ders" 
                            fill="#3b82f6" 
                            name="Grup Dersleri"
                            radius={[8, 8, 0, 0]}
                            animationDuration={1000}
                          />
                          <Bar 
                            dataKey="pt_seans" 
                            fill="#06b6d4" 
                            name="PT Seansları"
                            radius={[8, 8, 0, 0]}
                            animationDuration={1000}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Mevsimsel Ders Analizi */}
                {mevsimselDersler && mevsimselDersler.length > 0 && (
                  <div className="mt-6 rounded-xl bg-[#0f172a] p-6 shadow-lg border border-gray-800 transition-all hover:shadow-xl">
                    <h3 className="mb-4 text-lg font-semibold text-gray-100">
                      Mevsimlere Göre Grup Dersleri Tercihi
                    </h3>
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart
                        data={mevsimselDersler}
                        margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis
                          dataKey="mevsim"
                          angle={-45}
                          textAnchor="end"
                          height={100}
                          interval={0}
                          tick={{ fill: '#e5e7eb', fontSize: 12 }}
                        />
                        <YAxis 
                          tick={{ fill: '#e5e7eb', fontSize: 12 }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a', color: '#e5e7eb',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                          }}
                          formatter={(value: number, name: string, props: any) => [
                            `${value} rezervasyon`,
                            props.payload.ders_adi,
                          ]}
                          labelFormatter={(label) => `Mevsim: ${label}`}
                        />
                        <Legend 
                          wrapperStyle={{ paddingTop: '20px' }}
                          iconType="square"
                        />
                        <Bar 
                          dataKey="sayi" 
                          fill="#8884d8" 
                          name="Rezervasyon Sayısı"
                          radius={[8, 8, 0, 0]}
                          animationDuration={1000}
                        >
                          {mevsimselDersler.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                    <div className="mt-4 text-sm text-gray-400">
                      <p className="font-medium mb-2">Mevsimsel Dağılım:</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {['Kış', 'İlkbahar', 'Yaz', 'Sonbahar'].map((mevsim) => {
                          const mevsimToplam = mevsimselDersler
                            .filter((d) => d.mevsim === mevsim)
                            .reduce((sum, d) => sum + d.sayi, 0)
                          const enCokDers = mevsimselDersler
                            .filter((d) => d.mevsim === mevsim)
                            .sort((a, b) => b.sayi - a.sayi)[0]
                          return (
                            <div key={mevsim} className="p-2 bg-gray-50 rounded">
                              <div className="font-semibold text-gray-100">{mevsim}</div>
                              <div className="text-xs text-gray-400">
                                Toplam: {mevsimToplam} rezervasyon
                              </div>
                              {enCokDers && (
                                <div className="text-xs text-blue-600 mt-1">
                                  En çok: {enCokDers.ders_adi} ({enCokDers.sayi})
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
