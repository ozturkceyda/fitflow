'use client'

import { useEffect, useState, useRef } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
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
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

type RaporTipi = 'gunluk' | 'haftalik' | 'aylik'

type GelirGiderData = {
  tarih: string
  gelir: number
  gider: number
  kar: number
}

type DersAnalizi = {
  ders_adi: string
  rezervasyon_sayisi: number
  toplam_gelir: number
}

type UyeAktivitesi = {
  uye_adi: string
  pt_seans_sayisi: number
  grup_dersi_sayisi: number
  toplam_harcama: number
}

type PTPerformans = {
  pt_adi: string
  seans_sayisi: number
  toplam_gelir: number
  onaylanan_seans: number
  iptal_seans: number
}

type AylikEnCokKazandiranUye = {
  ay: string
  uye_id: string
  uye_adi: string
  toplam_gelir: number
  pt_seans_sayisi: number
  pt_seans_gelir: number
  grup_ders_sayisi: number
  grup_ders_gelir: number
  diger_gelir: number
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d']

export default function RaporlarPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [raporTipi, setRaporTipi] = useState<RaporTipi>('aylik')
  const [baslangicTarihi, setBaslangicTarihi] = useState<string>('')
  const [bitisTarihi, setBitisTarihi] = useState<string>('')
  const [loadingData, setLoadingData] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Rapor verileri
  const [gelirGiderData, setGelirGiderData] = useState<GelirGiderData[]>([])
  const [dersAnalizi, setDersAnalizi] = useState<DersAnalizi[]>([])
  const [uyeAktivitesi, setUyeAktivitesi] = useState<UyeAktivitesi[]>([])
  const [ptPerformans, setPTPerformans] = useState<PTPerformans[]>([])
  const [aylikEnCokKazandiranUyeler, setAylikEnCokKazandiranUyeler] = useState<AylikEnCokKazandiranUye[]>([])
  const [toplamGelir, setToplamGelir] = useState(0)
  const [toplamGider, setToplamGider] = useState(0)
  const [showKampanyaModal, setShowKampanyaModal] = useState(false)
  const [selectedKampanyaUye, setSelectedKampanyaUye] = useState<AylikEnCokKazandiranUye | null>(null)
  const [kampanyaAyar, setKampanyaAyar] = useState({
    indirim_orani: '20',
    bedava_seans: '1',
    hediye_aciklama: '',
  })
  const [creatingKampanya, setCreatingKampanya] = useState(false)
  const raporRef = useRef<HTMLDivElement>(null)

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
      // Varsayılan tarih aralığını ayarla
      const bugun = new Date()
      const ayBaslangic = new Date(bugun.getFullYear(), bugun.getMonth(), 1)
      setBitisTarihi(bugun.toISOString().split('T')[0])
      setBaslangicTarihi(ayBaslangic.toISOString().split('T')[0])
    }
  }, [user, role, loading, router])

  useEffect(() => {
    if (baslangicTarihi && bitisTarihi) {
      fetchRaporlar()
    }
  }, [baslangicTarihi, bitisTarihi, raporTipi])

  const fetchRaporlar = async () => {
    setLoadingData(true)
    setError(null)

    try {
      // Tarih aralığını belirle
      const startDate = baslangicTarihi
      const endDate = bitisTarihi

      // Gelir-Gider verilerini çek
      const [gelirlerRes, giderlerRes] = await Promise.all([
        supabase
          .from('gelirler')
          .select('tutar, tarih')
          .gte('tarih', startDate)
          .lte('tarih', endDate),
        supabase
          .from('giderler')
          .select('tutar, tarih')
          .gte('tarih', startDate)
          .lte('tarih', endDate),
      ])

      if (gelirlerRes.error) {
        console.error('Gelirler fetch error:', gelirlerRes.error)
      }
      if (giderlerRes.error) {
        console.error('Giderler fetch error:', giderlerRes.error)
      }

      const gelirler = gelirlerRes.data || []
      const giderler = giderlerRes.data || []

      console.log('Gelirler count:', gelirler.length, 'Giderler count:', giderler.length)
      console.log('Sample giderler:', giderler.slice(0, 3))

      // Tarihe göre grupla
      const gelirMap = new Map<string, number>()
      const giderMap = new Map<string, number>()

      gelirler.forEach((g: any) => {
        const tarih = g.tarih ? g.tarih.split('T')[0] : null
        if (tarih) {
          gelirMap.set(tarih, (gelirMap.get(tarih) || 0) + Number(g.tutar || 0))
        }
      })

      giderler.forEach((g: any) => {
        const tarih = g.tarih ? g.tarih.split('T')[0] : null
        if (tarih) {
          giderMap.set(tarih, (giderMap.get(tarih) || 0) + Number(g.tutar || 0))
        }
      })

      console.log('GelirMap entries:', Array.from(gelirMap.entries()).slice(0, 5))
      console.log('GiderMap entries:', Array.from(giderMap.entries()).slice(0, 5))

      // Tüm tarihleri birleştir ve sırala
      const tumTarihler = new Set([...gelirMap.keys(), ...giderMap.keys()])
      const gelirGiderList: GelirGiderData[] = Array.from(tumTarihler)
        .sort()
        .map((tarih) => ({
          tarih: new Date(tarih).toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
          }),
          gelir: gelirMap.get(tarih) || 0,
          gider: giderMap.get(tarih) || 0,
          kar: (gelirMap.get(tarih) || 0) - (giderMap.get(tarih) || 0),
        }))

      console.log('GelirGiderData sample:', gelirGiderList.slice(0, 5))

      setGelirGiderData(gelirGiderList)

      // Toplam hesapla
      const toplamGelirHesapla = gelirler.reduce((sum, g: any) => sum + Number(g.tutar || 0), 0)
      const toplamGiderHesapla = giderler.reduce((sum, g: any) => sum + Number(g.tutar || 0), 0)
      setToplamGelir(toplamGelirHesapla)
      setToplamGider(toplamGiderHesapla)

      // Ders analizi - Grup dersi rezervasyonları
      const rezervasyonlarRes = await supabase
        .from('grup_rezervasyonlari')
        .select(`
          oturum_id,
          ders_oturumlari!inner(
            ders_id,
            dersler!inner(
              ad,
              ders_adi
            )
          )
        `)
        .gte('tarih', startDate)
        .lte('tarih', endDate)

      if (rezervasyonlarRes.data) {
        const dersMap = new Map<string, { sayi: number; gelir: number }>()
        
        rezervasyonlarRes.data.forEach((rez: any) => {
          const dersAdi = rez.ders_oturumlari?.dersler?.ad || 
                         rez.ders_oturumlari?.dersler?.ders_adi || 
                         'Bilinmeyen'
          const mevcut = dersMap.get(dersAdi) || { sayi: 0, gelir: 0 }
          dersMap.set(dersAdi, {
            sayi: mevcut.sayi + 1,
            gelir: mevcut.gelir + 200, // Grup dersi sabit ücreti 200 TL
          })
        })

        const dersList: DersAnalizi[] = Array.from(dersMap.entries())
          .map(([ders_adi, data]) => ({
            ders_adi,
            rezervasyon_sayisi: data.sayi,
            toplam_gelir: data.gelir,
          }))
          .sort((a, b) => b.rezervasyon_sayisi - a.rezervasyon_sayisi)
          .slice(0, 10)

        setDersAnalizi(dersList)
      }

      // Üye aktivitesi
      const ptSeanslarRes = await supabase
        .from('pt_seanslari')
        .select(`
          uye_id,
          durum,
          ucret,
          uyeler!pt_seanslari_uye_id_fkey(ad_soyad)
        `)
        .gte('baslangic_saati', `${startDate}T00:00:00`)
        .lte('baslangic_saati', `${endDate}T23:59:59`)

      const grupRezervasyonlarRes = await supabase
        .from('grup_rezervasyonlari')
        .select(`
          uye_id,
          uyeler!grup_rezervasyonlari_uye_id_fkey(ad_soyad)
        `)
        .gte('tarih', startDate)
        .lte('tarih', endDate)

      if (ptSeanslarRes.data && grupRezervasyonlarRes.data) {
        const uyeMap = new Map<string, { pt_seans: number; grup_ders: number; harcama: number; ad: string }>()

        ptSeanslarRes.data.forEach((seans: any) => {
          const uyeId = seans.uye_id
          const mevcut = uyeMap.get(uyeId) || { pt_seans: 0, grup_ders: 0, harcama: 0, ad: seans.uyeler?.ad_soyad || 'Bilinmeyen' }
          uyeMap.set(uyeId, {
            ...mevcut,
            pt_seans: mevcut.pt_seans + 1,
            harcama: mevcut.harcama + Number(seans.ucret || 1000),
            ad: seans.uyeler?.ad_soyad || mevcut.ad,
          })
        })

        grupRezervasyonlarRes.data.forEach((rez: any) => {
          const uyeId = rez.uye_id
          const mevcut = uyeMap.get(uyeId) || { pt_seans: 0, grup_ders: 0, harcama: 0, ad: rez.uyeler?.ad_soyad || 'Bilinmeyen' }
          uyeMap.set(uyeId, {
            ...mevcut,
            grup_ders: mevcut.grup_ders + 1,
            harcama: mevcut.harcama + 200, // Grup dersi ücreti
            ad: rez.uyeler?.ad_soyad || mevcut.ad,
          })
        })

        const uyeList: UyeAktivitesi[] = Array.from(uyeMap.values())
          .map((data) => ({
            uye_adi: data.ad,
            pt_seans_sayisi: data.pt_seans,
            grup_dersi_sayisi: data.grup_ders,
            toplam_harcama: data.harcama,
          }))
          .sort((a, b) => b.toplam_harcama - a.toplam_harcama)
          .slice(0, 10)

        setUyeAktivitesi(uyeList)
      }

      // PT Performans
      const ptSeanslarPerformansRes = await supabase
        .from('pt_seanslari')
        .select(`
          pt_id,
          durum,
          ucret,
          pt_uyeler:uyeler!pt_seanslari_pt_id_fkey(ad_soyad)
        `)
        .gte('baslangic_saati', `${startDate}T00:00:00`)
        .lte('baslangic_saati', `${endDate}T23:59:59`)

      if (ptSeanslarPerformansRes.data) {
        const ptMap = new Map<string, { ad: string; seans: number; onaylanan: number; iptal: number; gelir: number }>()

        ptSeanslarPerformansRes.data.forEach((seans: any) => {
          const ptId = seans.pt_id
          const ptAdi = seans.pt_uyeler?.ad_soyad || 'Bilinmeyen'
          const mevcut = ptMap.get(ptId) || { ad: ptAdi, seans: 0, onaylanan: 0, iptal: 0, gelir: 0 }
          
          ptMap.set(ptId, {
            ...mevcut,
            seans: mevcut.seans + 1,
            onaylanan: mevcut.onaylanan + (seans.durum === 'onaylandi' ? 1 : 0),
            iptal: mevcut.iptal + (seans.durum === 'iptal' ? 1 : 0),
            gelir: mevcut.gelir + (seans.durum === 'onaylandi' ? Number(seans.ucret || 1000) : 0),
            ad: ptAdi,
          })
        })

        const ptList: PTPerformans[] = Array.from(ptMap.values())
          .map((data) => ({
            pt_adi: data.ad,
            seans_sayisi: data.seans,
            toplam_gelir: data.gelir,
            onaylanan_seans: data.onaylanan,
            iptal_seans: data.iptal,
          }))
          .sort((a, b) => b.toplam_gelir - a.toplam_gelir)

        setPTPerformans(ptList)
      }

      // Aylık En Çok Kazandıran Üyeler - Ekim, Kasım, Aralık, Ocak
      const bugun = new Date()
      const mevcutYil = bugun.getFullYear()
      const sonrakiYil = mevcutYil + 1
      
      const aylar = [
        { ay: 'Ekim', start: `${mevcutYil}-10-01`, end: `${mevcutYil}-10-31` },
        { ay: 'Kasım', start: `${mevcutYil}-11-01`, end: `${mevcutYil}-11-30` },
        { ay: 'Aralık', start: `${mevcutYil}-12-01`, end: `${mevcutYil}-12-31` },
        { ay: 'Ocak', start: `${sonrakiYil}-01-01`, end: `${sonrakiYil}-01-31` },
      ]

      const aylikUyeler: AylikEnCokKazandiranUye[] = []

      for (const ayBilgi of aylar) {
        // PT Seanslarından gelir
        const ptSeanslarAyRes = await supabase
          .from('pt_seanslari')
          .select(`
            uye_id,
            durum,
            ucret,
            baslangic_saati,
            uyeler!pt_seanslari_uye_id_fkey(ad_soyad)
          `)
          .gte('baslangic_saati', `${ayBilgi.start}T00:00:00`)
          .lte('baslangic_saati', `${ayBilgi.end}T23:59:59`)

        // Grup ders rezervasyonlarından gelir
        const grupRezervasyonlarAyRes = await supabase
          .from('grup_rezervasyonlari')
          .select(`
            uye_id,
            tarih,
            uyeler!grup_rezervasyonlari_uye_id_fkey(ad_soyad)
          `)
          .gte('tarih', ayBilgi.start)
          .lte('tarih', ayBilgi.end)

        // Gelirler tablosundan direkt gelirler
        const gelirlerAyRes = await supabase
          .from('gelirler')
          .select('uye_id, tutar, tur, tarih')
          .gte('tarih', ayBilgi.start)
          .lte('tarih', ayBilgi.end)

        const uyeGelirMap = new Map<string, {
          ad: string
          pt_seans_sayisi: number
          pt_seans_gelir: number
          grup_ders_sayisi: number
          grup_ders_gelir: number
          diger_gelir: number
        }>()

        // PT seansları gelirlerini ekle (pt_seanslari tablosundan direkt hesapla)
        if (ptSeanslarAyRes.data) {
          ptSeanslarAyRes.data.forEach((seans: any) => {
            if (seans.durum === 'onaylandi' && seans.uye_id) {
              const uyeId = seans.uye_id
              const mevcut = uyeGelirMap.get(uyeId) || {
                ad: seans.uyeler?.ad_soyad || 'Bilinmeyen',
                pt_seans_sayisi: 0,
                pt_seans_gelir: 0,
                grup_ders_sayisi: 0,
                grup_ders_gelir: 0,
                diger_gelir: 0,
              }
              uyeGelirMap.set(uyeId, {
                ...mevcut,
                pt_seans_sayisi: mevcut.pt_seans_sayisi + 1,
                pt_seans_gelir: mevcut.pt_seans_gelir + Number(seans.ucret || 1000),
                ad: seans.uyeler?.ad_soyad || mevcut.ad,
              })
            }
          })
        }

        // Grup ders gelirlerini ekle
        if (grupRezervasyonlarAyRes.data) {
          grupRezervasyonlarAyRes.data.forEach((rez: any) => {
            if (rez.uye_id) {
              const uyeId = rez.uye_id
              const mevcut = uyeGelirMap.get(uyeId) || {
                ad: rez.uyeler?.ad_soyad || 'Bilinmeyen',
                pt_seans_sayisi: 0,
                pt_seans_gelir: 0,
                grup_ders_sayisi: 0,
                grup_ders_gelir: 0,
                diger_gelir: 0,
              }
              uyeGelirMap.set(uyeId, {
                ...mevcut,
                grup_ders_sayisi: mevcut.grup_ders_sayisi + 1,
                grup_ders_gelir: mevcut.grup_ders_gelir + 200, // Grup dersi sabit ücreti
                ad: rez.uyeler?.ad_soyad || mevcut.ad,
              })
            }
          })
        }

        // Gelirler tablosundan direkt gelirleri ekle (PT seans gelirleri hariç, onlar pt_seanslari tablosundan alındı)
        if (gelirlerAyRes.data) {
          gelirlerAyRes.data.forEach((gelir: any) => {
            if (gelir.uye_id) {
              const uyeId = gelir.uye_id
              const mevcut = uyeGelirMap.get(uyeId) || {
                ad: 'Bilinmeyen',
                pt_seans_sayisi: 0,
                pt_seans_gelir: 0,
                grup_ders_sayisi: 0,
                grup_ders_gelir: 0,
                diger_gelir: 0,
              }
              
              const tutar = Number(gelir.tutar || 0)
              const tur = gelir.tur || ''
              
              // PT seans gelirlerini atla (zaten pt_seanslari tablosundan hesaplandı)
              if (tur === 'PT Seans Ödemesi' || tur === 'PT Seansı') {
                // PT seans gelirlerini atla, çift sayımı önlemek için
                return
              }
              
              // Tüm diğer gelirler grup ders gelirine dahil (paket satın alımları, üyelik ödemeleri vb.)
              // Çünkü bunlar genellikle grup ders paketleriyle ilgilidir
              uyeGelirMap.set(uyeId, {
                ...mevcut,
                grup_ders_gelir: mevcut.grup_ders_gelir + tutar,
              })
            }
          })
        }

        // En çok kazandıran üyeyi bul
        let enCokKazandiran: AylikEnCokKazandiranUye | null = null
        uyeGelirMap.forEach((deger, uyeId) => {
          const toplamGelir = deger.pt_seans_gelir + deger.grup_ders_gelir + deger.diger_gelir
          if (!enCokKazandiran || toplamGelir > enCokKazandiran.toplam_gelir) {
            enCokKazandiran = {
              ay: ayBilgi.ay,
              uye_adi: deger.ad,
              toplam_gelir: toplamGelir,
              pt_seans_sayisi: deger.pt_seans_sayisi,
              pt_seans_gelir: deger.pt_seans_gelir,
              grup_ders_sayisi: deger.grup_ders_sayisi,
              grup_ders_gelir: deger.grup_ders_gelir,
              diger_gelir: deger.diger_gelir,
            }
          }
        })

        if (enCokKazandiran && enCokKazandiran.toplam_gelir > 0) {
          aylikUyeler.push(enCokKazandiran)
        }
      }

      setAylikEnCokKazandiranUyeler(aylikUyeler)
    } catch (err: any) {
      console.error('Raporlar fetch error:', err)
      setError(err.message || 'Raporlar yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  const handleExportCSV = () => {
    // CSV export fonksiyonu - UTF-8 BOM ile Türkçe karakter desteği
    const BOM = '\uFEFF'
    let csv = BOM + 'Rapor Tarih Aralığı,' + baslangicTarihi + ' - ' + bitisTarihi + '\n\n'
    
    csv += '=== Gelir-Gider Analizi ===\n'
    csv += 'Tarih,Gelir,Gider,Kar\n'
    gelirGiderData.forEach((row) => {
      csv += `${row.tarih},${row.gelir},${row.gider},${row.kar}\n`
    })
    
    csv += '\n=== En Çok Tercih Edilen Dersler ===\n'
    csv += 'Ders Adı,Rezervasyon Sayısı,Toplam Gelir\n'
    dersAnalizi.forEach((row) => {
      csv += `${row.ders_adi},${row.rezervasyon_sayisi},${row.toplam_gelir}\n`
    })
    
    csv += '\n=== En Aktif Üyeler ===\n'
    csv += 'Üye Adı,PT Seans Sayısı,Grup Dersi Sayısı,Toplam Harcama\n'
    uyeAktivitesi.forEach((row) => {
      csv += `${row.uye_adi},${row.pt_seans_sayisi},${row.grup_dersi_sayisi},${row.toplam_harcama}\n`
    })
    
    csv += '\n=== PT Performans ===\n'
    csv += 'PT Adı,Seans Sayısı,Onaylanan,İptal,Toplam Gelir\n'
    ptPerformans.forEach((row) => {
      csv += `${row.pt_adi},${row.seans_sayisi},${row.onaylanan_seans},${row.iptal_seans},${row.toplam_gelir}\n`
    })
    
    csv += '\n=== Aylık En Çok Kazandıran Üyeler ===\n'
    csv += 'Ay,Üye Adı,Toplam Gelir,PT Seans Sayısı,PT Seans Gelir,Grup Ders Sayısı,Grup Ders Gelir,Diğer Gelir\n'
    aylikEnCokKazandiranUyeler.forEach((row) => {
      csv += `${row.ay},${row.uye_adi},${row.toplam_gelir},${row.pt_seans_sayisi},${row.pt_seans_gelir},${row.grup_ders_sayisi},${row.grup_ders_gelir},${row.diger_gelir}\n`
    })

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `rapor_${baslangicTarihi}_${bitisTarihi}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleExportPDF = async () => {
    if (!raporRef.current) {
      setError('Rapor içeriği bulunamadı. Lütfen sayfayı yenileyin.')
      return
    }

    setLoadingData(true)
    setError(null)

    try {
      // Grafiklerin render edilmesini bekle
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Scroll pozisyonunu kaydet ve en üste al
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop
      window.scrollTo(0, 0)
      await new Promise(resolve => setTimeout(resolve, 300))

      // Önce tüm CSS stillerini temizle ve renkleri RGB'ye çevir
      const tempCanvas = document.createElement('canvas')
      tempCanvas.width = 1
      tempCanvas.height = 1
      const ctx = tempCanvas.getContext('2d')
      
      if (!ctx) {
        throw new Error('Canvas context oluşturulamadı')
      }

      // Renkleri RGB'ye çeviren fonksiyon
      const convertToRGB = (colorValue: string): string | null => {
        if (!colorValue || colorValue === 'transparent' || colorValue === 'none') return null
        
        try {
          // Önce lab(), lch(), oklch() formatlarını kontrol et
          if (colorValue.includes('lab(') || colorValue.includes('lch(') || colorValue.includes('oklch(')) {
            ctx.fillStyle = colorValue
            const rgbValue = ctx.fillStyle
            if (rgbValue && !rgbValue.includes('lab(') && !rgbValue.includes('lch(') && !rgbValue.includes('oklch(')) {
              return rgbValue
            }
          }
          // Zaten RGB formatındaysa olduğu gibi döndür
          return colorValue
        } catch (e) {
          return null
        }
      }

      // Orijinal elementteki tüm renkleri RGB'ye çevir ve inline style olarak ekle
      const allOriginalElements = raporRef.current.querySelectorAll('*')
      const originalStyles = new Map<Element, Map<string, string>>()
      
      allOriginalElements.forEach((el: any) => {
        try {
          const computedStyle = window.getComputedStyle(el)
          const colorProps = [
            'color',
            'background-color',
            'border-color',
            'border-top-color',
            'border-right-color',
            'border-bottom-color',
            'border-left-color',
            'outline-color',
          ]

          const styleMap = new Map<string, string>()
          colorProps.forEach(prop => {
            try {
              const computedValue = computedStyle.getPropertyValue(prop)
              if (computedValue) {
                const rgbValue = convertToRGB(computedValue)
                if (rgbValue) {
                  styleMap.set(prop, rgbValue)
                  el.style.setProperty(prop, rgbValue, 'important')
                }
              }
            } catch (e) {
              // Hata durumunda sessizce devam et
            }
          })
          if (styleMap.size > 0) {
            originalStyles.set(el, styleMap)
          }
        } catch (e) {
          // Hata durumunda sessizce devam et
        }
      })

      // Tüm <style> tag'lerini bul ve lab() renklerini değiştir
      const styleTags = document.querySelectorAll('style')
      const originalStyleContents = new Map<HTMLStyleElement, string>()
      
      styleTags.forEach((styleTag) => {
        try {
          const originalContent = styleTag.textContent || ''
          if (originalContent.includes('lab(') || originalContent.includes('lch(') || originalContent.includes('oklch(')) {
            originalStyleContents.set(styleTag, originalContent)
            // lab() renklerini RGB'ye çevir (basit regex ile)
            let newContent = originalContent
            // lab() renklerini bul ve canvas ile RGB'ye çevir
            const labColorRegex = /(lab|oklch|lch)\([^)]+\)/g
            const matches = newContent.match(labColorRegex)
            if (matches) {
              matches.forEach((match) => {
                try {
                  ctx.fillStyle = match
                  const rgbValue = ctx.fillStyle
                  if (rgbValue && !rgbValue.includes('lab(') && !rgbValue.includes('lch(') && !rgbValue.includes('oklch(')) {
                    newContent = newContent.replace(match, rgbValue)
                  }
                } catch (e) {
                  // Hata durumunda sessizce devam et
                }
              })
              styleTag.textContent = newContent
            }
          }
        } catch (e) {
          // Hata durumunda sessizce devam et
        }
      })

      // Rapor içeriğini canvas'a çevir - lab() renk sorununu önlemek için
      let canvas
      try {
        canvas = await html2canvas(raporRef.current, {
          scale: 1,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#000000',
          logging: false,
          removeContainer: false,
          imageTimeout: 15000,
          width: raporRef.current.scrollWidth,
          height: raporRef.current.scrollHeight,
          x: 0,
          y: 0,
          scrollX: 0,
          scrollY: 0,
          foreignObjectRendering: false, // lab() renk sorununu önlemek için
          onclone: (clonedDoc) => {
            // Cloned document'teki tüm elementlerin renklerini kontrol et
            const allElements = clonedDoc.querySelectorAll('*')
            allElements.forEach((el: any) => {
              try {
                const colorProps = [
                  'color',
                  'background-color',
                  'border-color',
                  'border-top-color',
                  'border-right-color',
                  'border-bottom-color',
                  'border-left-color',
                  'outline-color',
                ]

                colorProps.forEach(prop => {
                  try {
                    const styleValue = el.style.getPropertyValue(prop)
                    if (styleValue) {
                      const rgbValue = convertToRGB(styleValue)
                      if (rgbValue && rgbValue !== styleValue) {
                        el.style.setProperty(prop, rgbValue, 'important')
                      }
                    }
                  } catch (e) {
                    // Hata durumunda sessizce devam et
                  }
                })
              } catch (e) {
                // Hata durumunda sessizce devam et
              }
            })

            // Cloned document'teki <style> tag'lerini de kontrol et
            const clonedStyleTags = clonedDoc.querySelectorAll('style')
            clonedStyleTags.forEach((styleTag: any) => {
              try {
                const content = styleTag.textContent || ''
                if (content.includes('lab(') || content.includes('lch(') || content.includes('oklch(')) {
                  let newContent = content
                  const labColorRegex = /(lab|oklch|lch)\([^)]+\)/g
                  const matches = newContent.match(labColorRegex)
                  if (matches) {
                    matches.forEach((match) => {
                      try {
                        ctx.fillStyle = match
                        const rgbValue = ctx.fillStyle
                        if (rgbValue && !rgbValue.includes('lab(') && !rgbValue.includes('lch(') && !rgbValue.includes('oklch(')) {
                          newContent = newContent.replace(match, rgbValue)
                        }
                      } catch (e) {
                        // Hata durumunda sessizce devam et
                      }
                    })
                    styleTag.textContent = newContent
                  }
                }
              } catch (e) {
                // Hata durumunda sessizce devam et
              }
            })
          },
        })
      } catch (error: any) {
        // Orijinal style içeriklerini geri yükle
        originalStyleContents.forEach((content, styleTag) => {
          styleTag.textContent = content
        })
        throw error
      }

      // Orijinal style içeriklerini geri yükle
      originalStyleContents.forEach((content, styleTag) => {
        styleTag.textContent = content
      })

      // Orijinal stilleri geri yükle (isteğe bağlı, ama temizlik için)
      originalStyles.forEach((styleMap, el) => {
        styleMap.forEach((value, prop) => {
          try {
            el.style.removeProperty(prop)
          } catch (e) {
            // Hata durumunda sessizce devam et
          }
        })
      })

      // Scroll pozisyonunu geri al
      window.scrollTo(0, scrollTop)

      if (!canvas) {
        throw new Error('Canvas oluşturulamadı')
      }

      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error('Canvas boyutları geçersiz. Rapor içeriği çok büyük olabilir.')
      }

      const imgData = canvas.toDataURL('image/jpeg', 0.85) // JPEG daha küçük dosya
      
      if (!imgData || imgData === 'data:,') {
        throw new Error('Görüntü verisi oluşturulamadı')
      }
      
      // PDF oluştur (A4 boyutu)
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      
      // Canvas boyutlarını mm'ye çevir (1px = 0.264583mm)
      const imgWidthMM = (canvas.width * 0.264583)
      const imgHeightMM = (canvas.height * 0.264583)
      
      // PDF'e sığdır
      const ratio = Math.min(
        (pdfWidth - 20) / imgWidthMM,
        (pdfHeight - 40) / imgHeightMM
      )
      const imgScaledWidth = imgWidthMM * ratio
      const imgScaledHeight = imgHeightMM * ratio
      
      // PDF'e başlık ekle
      pdf.setFontSize(20)
      pdf.setTextColor(147, 51, 234) // Purple
      pdf.text('FitFlow - Detaylı Rapor', pdfWidth / 2, 15, { align: 'center' })
      
      pdf.setFontSize(12)
      pdf.setTextColor(100, 100, 100) // Gray
      const tarihMetni = `${baslangicTarihi} - ${bitisTarihi}`
      pdf.text(tarihMetni, pdfWidth / 2, 22, { align: 'center' })
      
      // Rapor içeriğini ekle - sayfalara böl
      let yPosition = 30
      const pageHeight = pdfHeight - 20
      let remainingHeight = imgScaledHeight
      let pageNumber = 1
      const maxPages = 100
      
      while (remainingHeight > 0 && pageNumber <= maxPages) {
        const heightToAdd = Math.min(remainingHeight, pageHeight - yPosition)
        
        // Görüntüyü ekle
        pdf.addImage(
          imgData,
          'JPEG',
          10,
          yPosition,
          imgScaledWidth,
          heightToAdd
        )
        
        remainingHeight -= heightToAdd
        
        if (remainingHeight > 0) {
          pdf.addPage()
          yPosition = 10
          pageNumber++
        } else {
          break
        }
      }
      
      // Alt bilgi ekle
      const pageCount = pdf.getNumberOfPages()
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i)
        pdf.setFontSize(10)
        pdf.setTextColor(107, 114, 128)
        pdf.text(
          `Sayfa ${i} / ${pageCount}`,
          pdfWidth / 2,
          pdfHeight - 10,
          { align: 'center' }
        )
        pdf.text(
          `Oluşturulma: ${new Date().toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}`,
          pdfWidth / 2,
          pdfHeight - 5,
          { align: 'center' }
        )
      }
      
      // PDF'i indir
      const fileName = `FitFlow_Rapor_${baslangicTarihi}_${bitisTarihi}.pdf`
      pdf.save(fileName)
      
      setError(null)
    } catch (error: any) {
      console.error('PDF oluşturma hatası:', error)
      let errorMessage = 'PDF oluşturulurken bir hata oluştu'
      
      if (error?.message) {
        errorMessage = error.message
      } else if (error?.toString) {
        errorMessage = error.toString()
      }
      
      // Daha açıklayıcı hata mesajları
      if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
        errorMessage = 'Rapor çok büyük. Lütfen daha kısa bir tarih aralığı seçin veya sayfayı yenileyip tekrar deneyin.'
      } else if (errorMessage.includes('CORS') || errorMessage.includes('tainted')) {
        errorMessage = 'Görsel yükleme hatası. Lütfen sayfayı yenileyip tekrar deneyin.'
      }
      
      setError(errorMessage)
    } finally {
      setLoadingData(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleKampanyaOlustur = async () => {
    if (!selectedKampanyaUye) return

    setCreatingKampanya(true)
    setError(null)

    try {
      // Kupon kodu oluştur (örn: KAMPANYA2024KASIM-ABC123)
      const ayKisa = selectedKampanyaUye.ay.substring(0, 3).toUpperCase()
      const rastgele = Math.random().toString(36).substring(2, 8).toUpperCase()
      const kuponKodu = `KAMPANYA${new Date().getFullYear()}${ayKisa}-${rastgele}`

      // Geçerlilik tarihleri (bir sonraki ayın başından itibaren 30 gün)
      const bugun = new Date()
      const sonrakiAy = new Date(bugun.getFullYear(), bugun.getMonth() + 1, 1)
      const gecerlilikBitis = new Date(sonrakiAy)
      gecerlilikBitis.setDate(gecerlilikBitis.getDate() + 30)

      // Ay numarasını bul
      const ayIsimleri = ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
      const ayNumarasi = ayIsimleri.indexOf(selectedKampanyaUye.ay)

      // Kampanya kaydı oluştur
      const kampanyaData: any = {
        uye_id: selectedKampanyaUye.uye_id,
        ay: selectedKampanyaUye.ay,
        yil: new Date().getFullYear(),
        odul_turu: 'kombinasyon',
        indirim_orani: parseFloat(kampanyaAyar.indirim_orani) || null,
        bedava_seans_sayisi: parseInt(kampanyaAyar.bedava_seans) || 0,
        hediye_aciklama: kampanyaAyar.hediye_aciklama || null,
        kupon_kodu: kuponKodu,
        kullanim_durumu: false,
        gecerlilik_baslangic: sonrakiAy.toISOString().split('T')[0],
        gecerlilik_bitis: gecerlilikBitis.toISOString().split('T')[0],
        aciklama: `${selectedKampanyaUye.uye_adi} - ${selectedKampanyaUye.ay} Ayı Şampiyonu Kampanyası`,
      }

      const { error: kampanyaError } = await supabase
        .from('kampanyalar')
        .insert(kampanyaData)

      if (kampanyaError) {
        throw kampanyaError
      }

      alert(`Kampanya başarıyla oluşturuldu!\n\nKupon Kodu: ${kuponKodu}\nÜye: ${selectedKampanyaUye.uye_adi}\nÖdül: %${kampanyaAyar.indirim_orani} İndirim + ${kampanyaAyar.bedava_seans} Bedava Seans`)

      setShowKampanyaModal(false)
      setSelectedKampanyaUye(null)
      setKampanyaAyar({
        indirim_orani: '20',
        bedava_seans: '1',
        hediye_aciklama: '',
      })
    } catch (err: any) {
      console.error('Kampanya oluşturma hatası:', err)
      setError(err.message || 'Kampanya oluşturulurken bir hata oluştu')
    } finally {
      setCreatingKampanya(false)
    }
  }

  const handleHizliTarihSec = (tip: RaporTipi) => {
    setRaporTipi(tip)
    const bugun = new Date()
    let baslangic: Date

    if (tip === 'gunluk') {
      baslangic = new Date(bugun)
    } else if (tip === 'haftalik') {
      baslangic = new Date(bugun)
      baslangic.setDate(bugun.getDate() - 7)
    } else {
      // aylik
      baslangic = new Date(bugun.getFullYear(), bugun.getMonth(), 1)
    }

    setBaslangicTarihi(baslangic.toISOString().split('T')[0])
    setBitisTarihi(bugun.toISOString().split('T')[0])
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-400">Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4 lg:px-6">
          <h1 className="text-xl font-bold text-white">FitFlow - Raporlar</h1>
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
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Raporlar
              </div>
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

            {/* Filtreler ve Export Butonları */}
            <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Tarih Aralığı
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={baslangicTarihi}
                      onChange={(e) => setBaslangicTarihi(e.target.value)}
                      className="rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                    />
                    <span className="self-center text-gray-400">-</span>
                    <input
                      type="date"
                      value={bitisTarihi}
                      onChange={(e) => setBitisTarihi(e.target.value)}
                      className="rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Hızlı Seçim
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleHizliTarihSec('gunluk')}
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        raporTipi === 'gunluk'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                      }`}
                    >
                      Günlük
                    </button>
                    <button
                      onClick={() => handleHizliTarihSec('haftalik')}
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        raporTipi === 'haftalik'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                      }`}
                    >
                      Haftalık
                    </button>
                    <button
                      onClick={() => handleHizliTarihSec('aylik')}
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        raporTipi === 'aylik'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'
                      }`}
                    >
                      Aylık
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={handleExportCSV}
                  className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50"
                  disabled={loadingData}
                >
                  CSV İndir
                </button>
                <button
                  onClick={handlePrint}
                  className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                >
                  Yazdır
                </button>
              </div>
            </div>

            {loadingData && !raporRef.current ? (
              <div className="rounded-lg bg-gray-900 border border-gray-800 p-4 shadow-sm">
                <p className="text-center text-gray-400">Raporlar yükleniyor...</p>
              </div>
            ) : (
              <div ref={raporRef} className="space-y-6 bg-black p-6">
                {/* Rapor Başlığı */}
                <div className="mb-6 text-center border-b-2 border-gray-800 pb-6">
                  <h1 className="text-4xl font-bold text-white mb-3">FitFlow Detaylı Rapor</h1>
                  <p className="text-xl text-gray-300 mb-2">
                    Tarih Aralığı: {new Date(baslangicTarihi).toLocaleDateString('tr-TR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })} - {new Date(bitisTarihi).toLocaleDateString('tr-TR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  <p className="text-gray-500 text-sm">
                    Oluşturulma Tarihi: {new Date().toLocaleDateString('tr-TR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                {/* Özet Kartları */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3 mb-6">
                  <div className="rounded-lg border-2 border-green-800 bg-gray-900 p-5 shadow-lg">
                    <h3 className="text-sm font-semibold text-gray-400 mb-3">Toplam Gelir</h3>
                    <p className="text-4xl font-bold text-green-400 mb-2">
                      {toplamGelir.toLocaleString('tr-TR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      ₺
                    </p>
                    <p className="text-xs text-gray-500">
                      {gelirGiderData.length} günlük veri • Ortalama: {(toplamGelir / Math.max(gelirGiderData.length, 1)).toLocaleString('tr-TR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })} ₺/gün
                    </p>
                  </div>
                  <div className="rounded-lg border-2 border-red-800 bg-gray-900 p-5 shadow-lg">
                    <h3 className="text-sm font-semibold text-gray-400 mb-3">Toplam Gider</h3>
                    <p className="text-4xl font-bold text-red-400 mb-2">
                      {toplamGider.toLocaleString('tr-TR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      ₺
                    </p>
                    <p className="text-xs text-gray-500">
                      Ortalama günlük: {(toplamGider / Math.max(gelirGiderData.length, 1)).toLocaleString('tr-TR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })} ₺
                    </p>
                  </div>
                  <div className="rounded-lg border-2 border-purple-800 bg-gray-900 p-5 shadow-lg">
                    <h3 className="text-sm font-semibold text-gray-400 mb-3">Net Kar</h3>
                    <p
                      className={`text-4xl font-bold mb-2 ${
                        toplamGelir - toplamGider >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}
                    >
                      {(toplamGelir - toplamGider).toLocaleString('tr-TR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      ₺
                    </p>
                    <p className="text-xs text-gray-500">
                      Kar marjı: {toplamGelir > 0 ? (((toplamGelir - toplamGider) / toplamGelir) * 100).toFixed(1) : '0'}%
                    </p>
                  </div>
                </div>

                {/* Gelir-Gider Grafiği */}
                {gelirGiderData.length > 0 && (
                  <div className="rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                    <h2 className="mb-3 text-base font-semibold text-white">
                      Gelir-Gider Analizi
                    </h2>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={gelirGiderData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="tarih" />
                        <YAxis />
                        <Tooltip
                          formatter={(value: number) =>
                            `${value.toLocaleString('tr-TR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })} ₺`
                          }
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="gelir"
                          stroke="#10b981"
                          strokeWidth={2}
                          name="Gelir"
                          dot={{ fill: "#10b981", r: 4, strokeWidth: 2 }}
                          activeDot={{ r: 6 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="gider"
                          stroke="#ef4444"
                          strokeWidth={2}
                          name="Gider"
                          dot={{ fill: "#ef4444", r: 4, strokeWidth: 2 }}
                          activeDot={{ r: 6 }}
                          connectNulls={false}
                          isAnimationActive={true}
                        />
                        <Line
                          type="monotone"
                          dataKey="kar"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          name="Kar"
                          dot={{ fill: "#3b82f6", r: 4, strokeWidth: 2 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* En Çok Tercih Edilen Dersler */}
                {dersAnalizi.length > 0 && (
                  <div className="rounded-lg border-2 border-gray-800 bg-gray-900 p-6 shadow-lg">
                    <h2 className="mb-4 text-2xl font-bold text-white">
                      En Çok Tercih Edilen Dersler
                    </h2>
                    <div className="mb-4 grid grid-cols-2 gap-4 text-sm bg-gray-800 p-4 rounded-lg">
                      <div>
                        <span className="text-gray-400">Toplam Rezervasyon: </span>
                        <span className="font-semibold text-white">
                          {dersAnalizi.reduce((sum, d) => sum + d.rezervasyon_sayisi, 0)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Toplam Gelir: </span>
                        <span className="font-semibold text-green-400">
                          {dersAnalizi.reduce((sum, d) => sum + d.toplam_gelir, 0).toLocaleString('tr-TR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })} ₺
                        </span>
                      </div>
                    </div>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={dersAnalizi}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="ders_adi" angle={-45} textAnchor="end" height={100} tick={{ fill: '#9ca3af', fontSize: 11 }} />
                        <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} />
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: '#1f2937',
                            border: '1px solid #374151',
                            borderRadius: '8px',
                            color: '#f3f4f6',
                          }}
                          formatter={(value: number) => [`${value}`, 'Rezervasyon Sayısı']}
                        />
                        <Legend 
                          wrapperStyle={{ paddingTop: '20px' }}
                          iconType="square"
                        />
                        <Bar dataKey="rezervasyon_sayisi" fill="#9333ea" name="Rezervasyon Sayısı" />
                      </BarChart>
                    </ResponsiveContainer>

                    <div className="mt-6 overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <thead>
                          <tr className="border-b-2 border-gray-700 bg-gray-800">
                            <th className="px-4 py-3 text-left font-bold text-gray-300">
                              Sıra
                            </th>
                            <th className="px-4 py-3 text-left font-bold text-gray-300">
                              Ders Adı
                            </th>
                            <th className="px-4 py-3 text-left font-bold text-gray-300">
                              Rezervasyon Sayısı
                            </th>
                            <th className="px-4 py-3 text-left font-bold text-gray-300">
                              Toplam Gelir
                            </th>
                            <th className="px-4 py-3 text-left font-bold text-gray-300">
                              Ortalama Gelir
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {dersAnalizi.map((ders, index) => (
                            <tr key={index} className="border-b border-gray-700 hover:bg-gray-800 transition-colors">
                              <td className="px-4 py-3 text-gray-400 font-medium">{index + 1}</td>
                              <td className="px-4 py-3 font-semibold text-white">{ders.ders_adi}</td>
                              <td className="px-4 py-3 text-gray-300">
                                {ders.rezervasyon_sayisi}
                              </td>
                              <td className="px-4 py-3 font-bold text-green-400">
                                {ders.toplam_gelir.toLocaleString('tr-TR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })} ₺
                              </td>
                              <td className="px-4 py-3 text-gray-400">
                                {(ders.toplam_gelir / ders.rezervasyon_sayisi).toLocaleString('tr-TR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })} ₺
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* En Aktif Üyeler */}
                {uyeAktivitesi.length > 0 && (
                  <div className="rounded-lg border-2 border-gray-800 bg-gray-900 p-6 shadow-lg">
                    <h2 className="mb-4 text-2xl font-bold text-white">En Aktif Üyeler</h2>
                    <div className="mb-4 grid grid-cols-2 gap-4 text-sm bg-gray-800 p-4 rounded-lg">
                      <div>
                        <span className="text-gray-400">Toplam Aktif Üye: </span>
                        <span className="font-semibold text-white">{uyeAktivitesi.length}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Toplam Harcama: </span>
                        <span className="font-semibold text-green-400">
                          {uyeAktivitesi.reduce((sum, u) => sum + u.toplam_harcama, 0).toLocaleString('tr-TR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })} ₺
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                      {uyeAktivitesi.map((uye, index) => (
                        <div
                          key={index}
                          className="rounded-lg border-2 border-gray-700 bg-gray-800 p-4 shadow-lg hover:border-purple-600 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl font-bold text-purple-400">#{index + 1}</span>
                            <div className="text-right">
                              <p className="text-xs text-gray-400 mb-1">Toplam Harcama</p>
                              <p className="text-lg font-bold text-green-400">
                                {uye.toplam_harcama.toLocaleString('tr-TR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })} ₺
                              </p>
                            </div>
                          </div>
                          <h3 className="text-lg font-bold text-white mb-3 truncate" title={uye.uye_adi}>
                            {uye.uye_adi}
                          </h3>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center bg-gray-900/50 p-2 rounded-lg">
                              <div>
                                <span className="text-xs text-gray-400 block mb-0.5">PT Seans</span>
                                <span className="text-base font-bold text-white">{uye.pt_seans_sayisi}</span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs text-gray-400 block mb-0.5">Gelir</span>
                                <span className="text-sm font-semibold text-green-400">
                                  {(uye.pt_seans_sayisi * 1000).toLocaleString('tr-TR')} ₺
                                </span>
                              </div>
                            </div>
                            <div className="flex justify-between items-center bg-gray-900/50 p-2 rounded-lg">
                              <div>
                                <span className="text-xs text-gray-400 block mb-0.5">Grup Dersi</span>
                                <span className="text-base font-bold text-white">{uye.grup_dersi_sayisi}</span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs text-gray-400 block mb-0.5">Gelir</span>
                                <span className="text-sm font-semibold text-green-400">
                                  {(uye.grup_dersi_sayisi * 200).toLocaleString('tr-TR')} ₺
                                </span>
                              </div>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t-2 border-gray-700">
                              <span className="text-sm font-bold text-gray-300">Toplam Aktivite</span>
                              <span className="text-xl font-bold text-purple-400">
                                {uye.pt_seans_sayisi + uye.grup_dersi_sayisi}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* PT Performans */}
                {ptPerformans.length > 0 && (
                  <div className="rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                    <h2 className="mb-4 text-xl font-semibold text-white">PT Performans Raporu</h2>
                    <div className="mb-4 grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">Toplam PT Sayısı: </span>
                        <span className="font-semibold text-white">{ptPerformans.length}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Toplam Seans: </span>
                        <span className="font-semibold text-white">
                          {ptPerformans.reduce((sum, pt) => sum + pt.seans_sayisi, 0)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Toplam Gelir: </span>
                        <span className="font-semibold text-green-400">
                          {ptPerformans.reduce((sum, pt) => sum + pt.toplam_gelir, 0).toLocaleString('tr-TR')} ₺
                        </span>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-700 bg-gray-800">
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">Sıra</th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">PT Adı</th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">
                              Toplam Seans
                            </th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">
                              Onaylanan
                            </th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">İptal</th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">
                              Toplam Gelir
                            </th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">
                              Ortalama Seans Geliri
                            </th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-300">
                              Onay Oranı
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {ptPerformans.map((pt, index) => {
                            const onayOrani =
                              pt.seans_sayisi > 0
                                ? ((pt.onaylanan_seans / pt.seans_sayisi) * 100).toFixed(1)
                                : '0'
                            const ortalamaGelir = pt.onaylanan_seans > 0
                              ? (pt.toplam_gelir / pt.onaylanan_seans).toFixed(2)
                              : '0'
                            return (
                              <tr key={index} className="border-b border-gray-700 hover:bg-gray-800">
                                <td className="px-4 py-3 text-gray-400">{index + 1}</td>
                                <td className="px-4 py-3 font-medium text-white">{pt.pt_adi}</td>
                                <td className="px-4 py-3 text-gray-300">{pt.seans_sayisi}</td>
                                <td className="px-4 py-3 text-green-400">{pt.onaylanan_seans}</td>
                                <td className="px-4 py-3 text-red-400">{pt.iptal_seans}</td>
                                <td className="px-4 py-3 font-semibold text-green-400">
                                  {pt.toplam_gelir.toLocaleString('tr-TR', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })} ₺
                                </td>
                                <td className="px-4 py-3 text-gray-300">
                                  {ortalamaGelir} ₺
                                </td>
                                <td className="px-4 py-3">
                                  <span className={`font-semibold ${
                                    parseFloat(onayOrani) >= 80 ? 'text-green-400' :
                                    parseFloat(onayOrani) >= 60 ? 'text-yellow-400' : 'text-red-400'
                                  }`}>
                                    {onayOrani}%
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Aylık En Çok Kazandıran Üyeler */}
                {aylikEnCokKazandiranUyeler.length > 0 && (
                  <div className="rounded-lg border-2 border-gray-800 bg-gray-900 p-6 shadow-lg">
                    <h2 className="mb-4 text-2xl font-bold text-white">Aylık En Çok Kazandıran Üyeler</h2>
                    <p className="mb-6 text-sm text-gray-400">
                      Ekim, Kasım, Aralık ve Ocak aylarında en çok gelir getiren üyeler
                    </p>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                      {aylikEnCokKazandiranUyeler.map((uye, index) => (
                        <div
                          key={index}
                          className="rounded-lg border-2 border-purple-700 bg-gray-800 p-5 shadow-lg hover:border-purple-500 transition-colors relative overflow-hidden"
                        >
                          {/* Ayın Şampiyonu Rozeti */}
                          <div className="absolute top-0 right-0 bg-gradient-to-br from-yellow-400 to-yellow-600 text-yellow-900 px-3 py-1 text-xs font-bold rounded-bl-lg shadow-lg">
                            🏆 Ayın Şampiyonu
                          </div>
                          
                          <div className="mb-4 flex items-center justify-between border-b-2 border-gray-700 pb-3 pt-6">
                            <h3 className="text-xl font-bold text-purple-400">{uye.ay}</h3>
                            <div className="rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-1 shadow-md">
                              <span className="text-sm font-semibold text-white">#1</span>
                            </div>
                          </div>
                          <div className="mb-4">
                            <p className="text-sm text-gray-400 mb-1">Üye Adı</p>
                            <p className="text-lg font-bold text-white flex items-center gap-2">
                              {uye.uye_adi}
                              <span className="text-yellow-400 text-sm">⭐</span>
                            </p>
                          </div>
                          
                          {/* Kampanya Ödül Bilgisi */}
                          <div className="mb-4 rounded-lg bg-gradient-to-r from-green-900/40 to-emerald-900/40 border border-green-700/50 p-3">
                            <p className="text-xs font-semibold text-green-300 mb-1">🎁 Kampanya Ödülü</p>
                            <p className="text-sm text-green-200">
                              %20 İndirim + 1 Bedava PT Seansı
                            </p>
                            <p className="text-xs text-green-400/70 mt-1">
                              Bir sonraki ay için geçerli
                            </p>
                          </div>
                          
                          {/* Kampanya Oluştur Butonu */}
                          <button
                            onClick={() => {
                              setSelectedKampanyaUye(uye)
                              setShowKampanyaModal(true)
                            }}
                            className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-sm font-medium text-white hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
                          >
                            Kampanya Oluştur
                          </button>
                          <div className="mb-4 rounded-lg bg-gray-900/50 p-3">
                            <p className="text-sm text-gray-400 mb-1">Toplam Gelir</p>
                            <p className="text-3xl font-bold text-green-400">
                              {uye.toplam_gelir.toLocaleString('tr-TR', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}{' '}
                              ₺
                            </p>
                          </div>
                          <div className="space-y-2">
                            <div className="rounded-lg bg-gray-900/50 p-2">
                              <div className="flex justify-between items-center text-sm mb-1">
                                <span className="text-gray-400">PT Seans</span>
                                <span className="font-semibold text-white">
                                  {uye.pt_seans_sayisi} seans
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs text-green-400 font-medium">
                                  {uye.pt_seans_gelir.toLocaleString('tr-TR', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}{' '}
                                  ₺
                                </span>
                              </div>
                            </div>
                            <div className="rounded-lg bg-gray-900/50 p-2">
                              <div className="flex justify-between items-center text-sm mb-1">
                                <span className="text-gray-400">Grup Dersi</span>
                                <span className="font-semibold text-white">
                                  {uye.grup_ders_sayisi} ders
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs text-green-400 font-medium">
                                  {(uye.grup_ders_gelir + uye.diger_gelir).toLocaleString('tr-TR', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}{' '}
                                  ₺
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {aylikEnCokKazandiranUyeler.length < 4 && (
                      <div className="mt-6 rounded-lg bg-yellow-900/20 border border-yellow-800 p-4">
                        <p className="text-sm text-yellow-300">
                          <strong>Not:</strong> Bazı aylarda gelir kaydı bulunmamaktadır.
                        </p>
                      </div>
                    )}
                  </div>
                )}

      {/* Kampanya Oluşturma Modalı */}
      {showKampanyaModal && selectedKampanyaUye && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-gray-900 border border-gray-800 p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">
              Kampanya Oluştur - {selectedKampanyaUye.uye_adi}
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              {selectedKampanyaUye.ay} ayının şampiyonu için kampanya ödülü oluşturun.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  İndirim Oranı (%)
                </label>
                <input
                  type="number"
                  value={kampanyaAyar.indirim_orani}
                  onChange={(e) => setKampanyaAyar({ ...kampanyaAyar, indirim_orani: e.target.value })}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  min="0"
                  max="100"
                  placeholder="20"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Bedava PT Seans Sayısı
                </label>
                <input
                  type="number"
                  value={kampanyaAyar.bedava_seans}
                  onChange={(e) => setKampanyaAyar({ ...kampanyaAyar, bedava_seans: e.target.value })}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  min="0"
                  placeholder="1"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Hediye Açıklaması (Opsiyonel)
                </label>
                <textarea
                  value={kampanyaAyar.hediye_aciklama}
                  onChange={(e) => setKampanyaAyar({ ...kampanyaAyar, hediye_aciklama: e.target.value })}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  rows={2}
                  placeholder="Ekstra hediye varsa buraya yazın..."
                />
              </div>

              <div className="rounded-lg bg-blue-900/20 border border-blue-800 p-3">
                <p className="text-xs text-blue-300">
                  💡 <strong>Bilgi:</strong> Kampanya bir sonraki ayın başından itibaren 30 gün geçerli olacaktır. Otomatik olarak benzersiz bir kupon kodu oluşturulacaktır.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowKampanyaModal(false)
                  setSelectedKampanyaUye(null)
                }}
                className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700"
              >
                İptal
              </button>
              <button
                onClick={handleKampanyaOlustur}
                disabled={creatingKampanya || !kampanyaAyar.indirim_orani || !kampanyaAyar.bedava_seans}
                className="rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creatingKampanya ? 'Oluşturuluyor...' : 'Kampanya Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

