'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

// Türkiye saati için yardımcı fonksiyon (UTC+3)
const getTurkeyTime = (date: Date): { hour: number; minute: number } => {
  // UTC saatine 3 saat ekle (Türkiye saati UTC+3)
  const turkeyTime = new Date(date.getTime() + 3 * 60 * 60 * 1000)
  return {
    hour: turkeyTime.getUTCHours(),
    minute: turkeyTime.getUTCMinutes(),
  }
}

type PTSeans = {
  id: number
  uye_id: string
  pt_id: string
  tarih: string | null
  saat?: string | null
  durum?: string | null
  ucret?: number | null
  iptal_gerekcesi?: string | null
}

type Odeme = {
  id: number
  uye_id: string
  tutar: number | null
  tarih: string | null
  aciklama: string | null
  tur?: string | null
}

type Olcum = {
  id: number
  uye_id: string
  tarih: string | null
  kilo?: number | null
  yag_orani?: number | null
  kas_kutlesi?: number | null
  su_orani?: number | null
  bel_cevresi?: number | null
  gogus_cevresi?: number | null
  kalca_cevresi?: number | null
  boy?: number | null
  vki?: number | null
  notlar?: string | null
}

type GrupRezervasyon = {
  id: number
  uye_id: string
  oturum_id: number | null
  tarih: string | null // Rezervasyon oluşturulma tarihi
  durum?: string | null
  oturum?: {
    id: number
    ders_id: number | null
    tarih: string | null // Dersin yapılacağı tarih
    saat: string | null // Dersin başlangıç saati
    bitis_saati?: string | null // Dersin bitiş saati
    kapasite?: number | null
    ders?: {
      id: number
      ad?: string | null
      aciklama?: string | null
    } | null
  } | null
}

type MevcutOturum = {
  id: number
  ders_id: number | null
  tarih: string | null
  saat: string | null
  bitis_saati?: string | null
  kapasite?: number | null
  dolu_kapasite?: number | null
  ders?: {
    id: number
    ad?: string | null
  } | null
}

type Paket = {
  id: number
  ad: string
  aciklama?: string | null
  ders_sayisi: number
  fiyat: number
  indirim_yuzdesi?: number | null
  aktif: boolean
  gecerlilik_suresi_gun: number
}

type UyePaketi = {
  id: number
  uye_id: string
  paket_id: number
  kalan_ders: number
  toplam_ders: number
  baslangic_tarihi: string
  bitis_tarihi: string
  aktif: boolean
  satin_alma_tarihi: string
  paket?: Paket | null
}

export default function UyePage() {
  const router = useRouter()
  const [ptSeanslar, setPTSeanslar] = useState<PTSeans[]>([])
  const [odemeler, setOdemeler] = useState<Odeme[]>([])
  const [olcumler, setOlcumler] = useState<Olcum[]>([])
  const [grupRezervasyonlar, setGrupRezervasyonlar] = useState<GrupRezervasyon[]>([])
  const [mevcutOturumlar, setMevcutOturumlar] = useState<MevcutOturum[]>([])
  const [paketler, setPaketler] = useState<Paket[]>([])
  const [uyePaketleri, setUyePaketleri] = useState<UyePaketi[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submittingPaket, setSubmittingPaket] = useState(false)
  const [activeSection, setActiveSection] = useState<string>('dashboard')
  const [uyeAdi, setUyeAdi] = useState<string | null>(null)

  // Paketler bölümüne geçildiğinde paketleri yenile
  useEffect(() => {
    if (activeSection === 'paketler') {
      const fetchPackages = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          await fetchPaketler()
          await fetchUyePaketleri(user.id)
        }
      }
      fetchPackages()
    }
  }, [activeSection])
  const [submittingRezervasyon, setSubmittingRezervasyon] = useState(false)
  const [showPTSeansForm, setShowPTSeansForm] = useState(false)
  const [ptSeansFormData, setPTSeansFormData] = useState({
    pt_id: '',
    tarih: '',
    baslangic_saati: '',
    bitis_saati: '',
  })
  const [submittingPTSeans, setSubmittingPTSeans] = useState(false)
  const [ptList, setPTList] = useState<Array<{ id: string; ad_soyad: string | null }>>([])
  const [showSampiyonModal, setShowSampiyonModal] = useState(false)
  const [sampiyonBilgisi, setSampiyonBilgisi] = useState<{
    ay: string
    toplam_gelir: number
    pt_seans_sayisi: number
    pt_seans_gelir: number
    grup_ders_sayisi: number
    grup_ders_gelir: number
    diger_gelir: number
  } | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Kullanıcı oturumunu kontrol et
        const { data: { user }, error: authError } = await supabase.auth.getUser()

        if (authError || !user) {
          window.location.href = '/login'
          return
        }

        const userId = user.id

        // Üye adını çek
        const { data: uyeData, error: uyeError } = await supabase
          .from('uyeler')
          .select('ad_soyad')
          .eq('id', userId)
          .single()
        
        if (!uyeError && uyeData) {
          setUyeAdi(uyeData.ad_soyad)
        }

        // 2. Tüm verileri paralel olarak çek
        const [ptSeanslarRes, odemelerRes, olcumlerRes, grupRezervasyonlarRes, ptListRes] = await Promise.all([
          supabase
            .from('pt_seanslari')
            .select('*')
            .eq('uye_id', userId)
            .order('id', { ascending: false }),
          supabase
            .from('gelirler')
            .select('*')
            .eq('uye_id', userId)
            .order('tarih', { ascending: false }),
          supabase
            .from('olcumler')
            .select('*')
            .eq('uye_id', userId)
            .order('tarih', { ascending: false }),
          supabase
            .from('grup_rezervasyonlari')
            .select('*')
            .eq('uye_id', userId)
            .order('tarih', { ascending: false }),
          supabase
            .from('uyeler')
            .select('id, ad_soyad')
            .eq('rol', 'pt'),
        ])

        // 3. Hata kontrolü
        if (ptSeanslarRes.error) {
          console.error('PT seansları error:', ptSeanslarRes.error)
          // PT seansları hatası kritik değil, devam et
        }
        if (odemelerRes.error) {
          console.error('Ödemeler error:', odemelerRes.error)
          // Ödemeler hatası kritik değil, devam et (belki gelirler tablosunda RLS var)
          // RLS policy eksik olabilir, kullanıcıya hata mesajı göster
          if (odemelerRes.error.message.includes('permission denied') || odemelerRes.error.message.includes('policy')) {
            console.warn('RLS policy eksik. Supabase\'de gelirler_uye_select_policy.sql dosyasındaki SQL komutunu çalıştırın.')
          }
        }
        if (olcumlerRes.error) {
          console.error('Ölçümler error:', olcumlerRes.error)
          // Ölçümler hatası kritik değil, devam et (belki RLS policy eksik)
          if (olcumlerRes.error.message.includes('permission denied') || olcumlerRes.error.message.includes('policy')) {
            console.warn('RLS policy eksik. Supabase\'de olcumler tablosu için RLS policy ekleyin.')
          }
        }
        if (grupRezervasyonlarRes.error) {
          console.error('Grup rezervasyonları error:', grupRezervasyonlarRes.error)
          // Grup rezervasyonları hatası kritik değil, devam et
        }
        if (ptListRes.error) {
          console.error('PT listesi error:', ptListRes.error)
          // PT listesi hatası kritik değil, devam et
        }

        // 4. Paket verilerini çek
        await fetchPaketler()
        await fetchUyePaketleri(userId)

        // 5. Grup rezervasyonları için ders oturumları ve ders bilgilerini çek
        let formattedGrupRezervasyonlar: GrupRezervasyon[] = []
        if (grupRezervasyonlarRes.data && grupRezervasyonlarRes.data.length > 0) {
          const oturumIds = [...new Set(grupRezervasyonlarRes.data.map((r: any) => r.oturum_id).filter(Boolean))]
          
          if (oturumIds.length > 0) {
            // Ders oturumlarını çek
            const { data: oturumlarData, error: oturumlarError } = await supabase
              .from('ders_oturumlari')
              .select('*')
              .in('id', oturumIds)

            if (!oturumlarError && oturumlarData) {
              const dersIds = [...new Set(oturumlarData.map((o: any) => o.ders_id).filter(Boolean))]
              
              // Dersleri çek
              let derslerData: any[] = []
              if (dersIds.length > 0) {
                const { data: dersData, error: dersError } = await supabase
                  .from('dersler')
                  .select('id, ad, aciklama')
                  .in('id', dersIds)
                
                if (!dersError && dersData) {
                  derslerData = dersData
                }
              }

              // Dersleri map'e çevir
              const dersMap = new Map()
              derslerData.forEach((ders: any) => {
                dersMap.set(ders.id, {
                  id: ders.id,
                  ad: ders.ad || null,
                  aciklama: ders.aciklama || null,
                })
              })

              // Oturumları map'e çevir
              const oturumMap = new Map()
              oturumlarData.forEach((oturum: any) => {
                // baslangic_saati ve bitis_saati'den tarih ve saat bilgilerini çıkar
                let dersTarih: string | null = null
                let dersSaat: string | null = null
                let dersBitisSaati: string | null = null
                
                if (oturum.baslangic_saati) {
                  try {
                    const date = new Date(oturum.baslangic_saati)
                    // Türkiye tarihini kullan
                    const turkeyDate = new Date(date.getTime() + 3 * 60 * 60 * 1000)
                    dersTarih = turkeyDate.toISOString().split('T')[0]
                    // Türkiye saatini göster (UTC+3)
                    const { hour, minute } = getTurkeyTime(date)
                    dersSaat = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
                  } catch (e) {
                    // Fallback: eski alanları kullan
                    dersTarih = oturum.tarih || oturum.oturum_tarihi || null
                    dersSaat = oturum.saat || oturum.oturum_saati || null
                  }
                } else {
                  // Eski alanları kullan
                  dersTarih = oturum.tarih || oturum.oturum_tarihi || null
                  dersSaat = oturum.saat || oturum.oturum_saati || null
                }
                
                if (oturum.bitis_saati) {
                  try {
                    const date = new Date(oturum.bitis_saati)
                    // Türkiye saatini göster (UTC+3)
                    const { hour, minute } = getTurkeyTime(date)
                    dersBitisSaati = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
                  } catch (e) {
                    dersBitisSaati = null
                  }
                }
                
                oturumMap.set(oturum.id, {
                  id: oturum.id,
                  ders_id: oturum.ders_id,
                  tarih: dersTarih,
                  saat: dersSaat,
                  bitis_saati: dersBitisSaati,
                  ders: dersMap.get(oturum.ders_id) || null,
                })
              })

              // Rezervasyonları formatla
              formattedGrupRezervasyonlar = grupRezervasyonlarRes.data.map((rez: any) => ({
                id: rez.id,
                uye_id: rez.uye_id,
                oturum_id: rez.oturum_id,
                tarih: rez.tarih || null,
                durum: rez.durum || rez.status || null,
                oturum: oturumMap.get(rez.oturum_id) || null,
              }))
            }
          }
        }

        // 6. State'leri güncelle
        if (ptSeanslarRes.data) {
          // PT seanslarını formatla - baslangic_saati'den tarih ve saat bilgilerini çıkar
          const formattedPTSeanslar = ptSeanslarRes.data.map((seans: any) => {
            // baslangic_saati'den tarih ve saat bilgilerini çıkar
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
                tarih = seans.tarih || seans.seans_tarihi || seans.baslangic_tarihi || seans.created_at || null
                saat = seans.saat || seans.seans_saati || null
              }
            } else {
              tarih = seans.tarih || seans.seans_tarihi || seans.baslangic_tarihi || seans.created_at || null
              saat = seans.saat || seans.seans_saati || null
            }
            
            return {
              id: seans.id,
              uye_id: seans.uye_id,
              pt_id: seans.pt_id,
              tarih: tarih,
              saat: saat,
              durum: seans.durum || seans.onay_durumu || 'rezerve',
              ucret: seans.ucret || null,
              iptal_gerekcesi: seans.iptal_gerekcesi || null,
            }
          })
          setPTSeanslar(formattedPTSeanslar as PTSeans[])
        }
        if (ptListRes.data) {
          setPTList(ptListRes.data as Array<{ id: string; ad_soyad: string | null }>)
        }
        if (odemelerRes.data) {
          // gelirler tablosundan gelen veriyi Odeme formatına çevir
          const formattedOdemeler = odemelerRes.data.map((gelir: any) => ({
            id: gelir.id,
            uye_id: gelir.uye_id,
            tutar: gelir.tutar,
            tarih: gelir.tarih,
            aciklama: gelir.aciklama || gelir.tur || null,
            tur: gelir.tur || null,
          }))
          setOdemeler(formattedOdemeler as Odeme[])
        } else {
          setOdemeler([])
        }
        if (olcumlerRes.data) {
          setOlcumler(olcumlerRes.data as Olcum[])
        } else {
          setOlcumler([])
        }
        setGrupRezervasyonlar(formattedGrupRezervasyonlar)

        // Mevcut oturumları çek
        await fetchMevcutOturumlar(userId)

        setLoading(false)
        
        // Şampiyon kontrolü - Geçmiş ay için şampiyon olup olmadığını kontrol et
        await checkSampiyonStatus(userId)
      } catch (err: any) {
        console.error('Data fetch error:', err)
        setError(err.message || 'Veriler alınırken bir hata oluştu')
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const checkSampiyonStatus = async (userId: string) => {
    try {
      const bugun = new Date()
      const ayIsimleri = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
      
      // Hem şu anki ayı hem de bir önceki ayı kontrol et
      const aylar = [
        { ay: new Date(bugun.getFullYear(), bugun.getMonth(), 1), adi: ayIsimleri[bugun.getMonth()], yil: bugun.getFullYear() },
        { ay: new Date(bugun.getFullYear(), bugun.getMonth() - 1, 1), adi: ayIsimleri[bugun.getMonth() - 1 < 0 ? 11 : bugun.getMonth() - 1], yil: bugun.getMonth() === 0 ? bugun.getFullYear() - 1 : bugun.getFullYear() }
      ]

      let sampiyonBilgisiBulundu: typeof sampiyonBilgisi | null = null
      let bulunanAy: string = ''

      // Her iki ayı da kontrol et
      for (const ayBilgi of aylar) {
        const aySonGunu = new Date(ayBilgi.ay.getFullYear(), ayBilgi.ay.getMonth() + 1, 0)
        const ayBaslangic = ayBilgi.ay.toISOString().split('T')[0]
        const ayBitis = aySonGunu.toISOString().split('T')[0]

      // Bu ay için tüm üyelerin gelirlerini hesapla
      const [ptSeanslarRes, grupRezervasyonlarRes, gelirlerRes] = await Promise.all([
        supabase
          .from('pt_seanslari')
          .select('uye_id, durum, ucret, baslangic_saati')
          .gte('baslangic_saati', `${ayBaslangic}T00:00:00`)
          .lte('baslangic_saati', `${ayBitis}T23:59:59`),
        supabase
          .from('grup_rezervasyonlari')
          .select('uye_id, tarih')
          .gte('tarih', ayBaslangic)
          .lte('tarih', ayBitis),
        supabase
          .from('gelirler')
          .select('uye_id, tutar, tur, tarih')
          .gte('tarih', ayBaslangic)
          .lte('tarih', ayBitis),
      ])

      const uyeGelirMap = new Map<string, {
        pt_seans_sayisi: number
        pt_seans_gelir: number
        grup_ders_sayisi: number
        grup_ders_gelir: number
        diger_gelir: number
      }>()

      // PT seansları gelirlerini ekle (pt_seanslari tablosundan direkt hesapla)
      if (ptSeanslarRes.data) {
        ptSeanslarRes.data.forEach((seans: any) => {
          if (seans.durum === 'onaylandi' && seans.uye_id) {
            const mevcut = uyeGelirMap.get(seans.uye_id) || {
              pt_seans_sayisi: 0,
              pt_seans_gelir: 0,
              grup_ders_sayisi: 0,
              grup_ders_gelir: 0,
              diger_gelir: 0,
            }
            uyeGelirMap.set(seans.uye_id, {
              ...mevcut,
              pt_seans_sayisi: mevcut.pt_seans_sayisi + 1,
              pt_seans_gelir: mevcut.pt_seans_gelir + Number(seans.ucret || 1000),
            })
          }
        })
      }

      // Grup ders gelirlerini ekle
      if (grupRezervasyonlarRes.data) {
        grupRezervasyonlarRes.data.forEach((rez: any) => {
          if (rez.uye_id) {
            const mevcut = uyeGelirMap.get(rez.uye_id) || {
              pt_seans_sayisi: 0,
              pt_seans_gelir: 0,
              grup_ders_sayisi: 0,
              grup_ders_gelir: 0,
              diger_gelir: 0,
            }
            uyeGelirMap.set(rez.uye_id, {
              ...mevcut,
              grup_ders_sayisi: mevcut.grup_ders_sayisi + 1,
              grup_ders_gelir: mevcut.grup_ders_gelir + 200,
            })
          }
        })
      }

        // Gelirler tablosundan direkt gelirleri ekle (PT seans gelirleri hariç, onlar pt_seanslari tablosundan alındı)
        if (gelirlerRes.data) {
          gelirlerRes.data.forEach((gelir: any) => {
            if (gelir.uye_id) {
              const mevcut = uyeGelirMap.get(gelir.uye_id) || {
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
              uyeGelirMap.set(gelir.uye_id, {
                ...mevcut,
                grup_ders_gelir: mevcut.grup_ders_gelir + tutar,
              })
            }
          })
        }

        // En çok kazandıran üyeyi bul
        let enCokKazandiran: { uye_id: string; toplam_gelir: number } | null = null
        uyeGelirMap.forEach((deger, uyeId) => {
          const toplamGelir = deger.pt_seans_gelir + deger.grup_ders_gelir + deger.diger_gelir
          if (!enCokKazandiran || toplamGelir > enCokKazandiran.toplam_gelir) {
            enCokKazandiran = { uye_id: uyeId, toplam_gelir: toplamGelir }
          }
        })

        // Kampanyalar tablosundan kontrol et
        const { data: kampanyaData } = await supabase
          .from('kampanyalar')
          .select('*')
          .eq('uye_id', userId)
          .eq('ay', ayBilgi.adi)
          .eq('yil', ayBilgi.yil)
          .eq('kullanim_durumu', false)
          .single()

        // Eğer bu kullanıcı şampiyonsa veya kampanya varsa, bildirim göster
        const kullaniciGelir = uyeGelirMap.get(userId)
        const isSampiyon = enCokKazandiran && enCokKazandiran.uye_id === userId && enCokKazandiran.toplam_gelir > 0
        
        if (kampanyaData) {
          // Kampanya varsa, kampanya bilgilerini kullan
          sampiyonBilgisiBulundu = {
            ay: ayBilgi.adi,
            toplam_gelir: kullaniciGelir ? (kullaniciGelir.pt_seans_gelir + kullaniciGelir.grup_ders_gelir + kullaniciGelir.diger_gelir) : 0,
            pt_seans_sayisi: kampanyaData.bedava_seans_sayisi || 0,
            pt_seans_gelir: kullaniciGelir?.pt_seans_gelir || 0,
            grup_ders_sayisi: kullaniciGelir?.grup_ders_sayisi || 0,
            grup_ders_gelir: kullaniciGelir?.grup_ders_gelir || 0,
            diger_gelir: kullaniciGelir?.diger_gelir || 0,
            indirim_orani: kampanyaData.indirim_orani,
            hediye_aciklama: kampanyaData.hediye_aciklama,
            kupon_kodu: kampanyaData.kupon_kodu,
            kampanya_id: kampanyaData.id,
          }
          bulunanAy = ayBilgi.adi
          break // Kampanya bulundu, döngüden çık
        } else if (isSampiyon && kullaniciGelir) {
          // Şampiyon bulundu ama kampanya yok
          sampiyonBilgisiBulundu = {
            ay: ayBilgi.adi,
            toplam_gelir: enCokKazandiran.toplam_gelir,
            pt_seans_sayisi: kullaniciGelir.pt_seans_sayisi,
            pt_seans_gelir: kullaniciGelir.pt_seans_gelir,
            grup_ders_sayisi: kullaniciGelir.grup_ders_sayisi,
            grup_ders_gelir: kullaniciGelir.grup_ders_gelir,
            diger_gelir: kullaniciGelir.diger_gelir,
            indirim_orani: null,
            hediye_aciklama: null,
            kupon_kodu: null,
            kampanya_id: null,
          }
          bulunanAy = ayBilgi.adi
          break // Şampiyon bulundu, döngüden çık
        }
      }

      // Eğer şampiyon bilgisi bulunduysa, modal'ı göster
      if (sampiyonBilgisiBulundu) {
        setSampiyonBilgisi(sampiyonBilgisiBulundu)
        setShowSampiyonModal(true)
      }
    } catch (err: any) {
      console.error('Şampiyon kontrolü hatası:', err)
      // Hata durumunda sessizce devam et
    }
  }

  const fetchMevcutOturumlar = async (userId: string) => {
    try {
      const now = new Date()
      // Bugünün başlangıcından itibaren olan oturumları çek
      const todayStart = new Date(now)
      todayStart.setHours(0, 0, 0, 0)

      console.log('Fetching mevcut oturumlar, todayStart:', todayStart.toISOString())
      console.log('User ID:', userId)

      // Kullanıcının paketlerini çek ve içindeki ders adlarını belirle
      const { data: uyePaketleriData } = await supabase
        .from('uye_paketleri')
        .select('paket_id, aktif, kalan_ders')
        .eq('uye_id', userId)
        .eq('aktif', true)
        .gt('kalan_ders', 0)

      // Paket detaylarını çek
      let paketDersAdlari: string[] = []
      if (uyePaketleriData && uyePaketleriData.length > 0) {
        const paketIds = uyePaketleriData.map((up: any) => up.paket_id)
        const { data: paketlerData } = await supabase
          .from('grup_ders_paketleri')
          .select('ad, aciklama')
          .in('id', paketIds)

        if (paketlerData) {
          // Tüm dersleri çek (paket adından ders adlarını eşleştirmek için)
          const { data: tumDersler } = await supabase
            .from('dersler')
            .select('id, ad')

          // Türkçe karakterleri normalize eden fonksiyon
          const normalizeText = (text: string) => {
            return text
              .toLowerCase()
              .replace(/ı/g, 'i')
              .replace(/ğ/g, 'g')
              .replace(/ü/g, 'u')
              .replace(/ş/g, 's')
              .replace(/ö/g, 'o')
              .replace(/ç/g, 'c')
              .replace(/[^a-z0-9\s]/g, '')
              .trim()
          }

          const dersAdMap = new Map<string, string>() // normalized -> gerçek ad
          if (tumDersler) {
            tumDersler.forEach((ders: any) => {
              if (ders.ad) {
                const normalized = normalizeText(ders.ad)
                dersAdMap.set(normalized, ders.ad)
              }
            })
          }

          // Paket adından veya açıklamasından ders adlarını çıkar
          paketlerData.forEach((paket: any) => {
            const paketMetni = normalizeText(`${paket.ad || ''} ${paket.aciklama || ''}`)
            
            // Tüm ders adlarını paket metninde ara
            dersAdMap.forEach((gercekDersAdi, normalizedDersAdi) => {
              // Ders adının tamamı veya önemli bir kısmı paket metninde geçiyorsa
              if (normalizedDersAdi.length > 0 && paketMetni.includes(normalizedDersAdi)) {
                if (!paketDersAdlari.includes(gercekDersAdi)) {
                  paketDersAdlari.push(gercekDersAdi)
                }
              }
            })
          })

          console.log('Paketlerden çıkarılan ders adları:', paketDersAdlari)
        }
      }

      console.log('Kullanıcının paket ders adları:', paketDersAdlari)

      // Gelecek tarihli oturumları çek - baslangic_saati'ne göre filtrele
      // Önce tüm oturumları çek, sonra filtrele (RLS policy kontrolü için)
      const { data: oturumlarData, error: oturumlarErr } = await supabase
        .from('ders_oturumlari')
        .select('*')
        .gte('baslangic_saati', todayStart.toISOString())
        .order('baslangic_saati', { ascending: true })

      console.log('Oturumlar query result:', {
        data: oturumlarData,
        error: oturumlarErr,
        count: oturumlarData?.length || 0
      })

      if (oturumlarErr) {
        console.error('Mevcut oturumlar error details:', {
          message: oturumlarErr.message,
          details: oturumlarErr.details,
          hint: oturumlarErr.hint,
          code: oturumlarErr.code
        })
        setMevcutOturumlar([])
        return
      }

      if (!oturumlarData || oturumlarData.length === 0) {
        console.log('No oturumlar found')
        setMevcutOturumlar([])
        return
      }

      console.log('Found oturumlar:', oturumlarData.length)

      // Ders ID'lerini topla
      const dersIds = [...new Set(oturumlarData.map((o: any) => o.ders_id).filter(Boolean))]

      // Dersleri çek
      let derslerData: any[] = []
      if (dersIds.length > 0) {
        const { data: dersData, error: dersErr } = await supabase
          .from('dersler')
          .select('id, ad, aciklama')
          .in('id', dersIds)

        if (!dersErr && dersData) {
          derslerData = dersData
        }
      }

      // Dersleri map'e çevir
      const dersMap = new Map()
      derslerData.forEach((ders: any) => {
        dersMap.set(ders.id, {
          id: ders.id,
          ad: ders.ad || null,
        })
        console.log(`Mapping ders ${ders.id}: ad="${ders.ad}"`)
      })
      console.log('DersMap created with', dersMap.size, 'entries')

      // Rezervasyon sayılarını hesapla (aktif_katilim kullanılabilir veya grup_rezervasyonlari'ndan sayabiliriz)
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

      // Kullanıcının mevcut rezervasyonlarını kontrol et
      const { data: kullaniciRezervasyonlar } = await supabase
        .from('grup_rezervasyonlari')
        .select('oturum_id')
        .eq('uye_id', userId)

      const kullaniciRezervasyonIds = new Set(
        kullaniciRezervasyonlar?.map((r: any) => r.oturum_id) || []
      )

      // Oturumları formatla ve sadece rezerve edilmemiş olanları göster
      const formattedOturumlar = oturumlarData
        .map((oturum: any) => {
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
              tarih = oturum.tarih || null
              saat = oturum.saat || null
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

          const doluKapasite = oturum.aktif_katilim || rezervasyonMap.get(oturum.id) || 0

          return {
            id: oturum.id,
            ders_id: oturum.ders_id,
            tarih: tarih,
            saat: saat,
            bitis_saati: bitis_saati,
            kapasite: oturum.kapasite || null,
            dolu_kapasite: doluKapasite,
            ders: dersMap.get(oturum.ders_id) || null,
          }
        })
        .filter((oturum) => {
          // Kullanıcı zaten rezervasyon yapmışsa gösterme
          if (kullaniciRezervasyonIds.has(oturum.id)) return false
          // Kapasite dolmuşsa gösterme
          if (oturum.kapasite && oturum.dolu_kapasite >= oturum.kapasite) return false
          
          // Eğer kullanıcının paketleri varsa, sadece paketindeki dersleri göster
          if (paketDersAdlari.length > 0 && oturum.ders) {
            const dersAdi = oturum.ders.ad || ''
            // Ders adını paket ders adlarıyla eşleştir (case-insensitive)
            const dersAdiLower = dersAdi.toLowerCase()
            const paketDersAdlariLower = paketDersAdlari.map(ad => ad.toLowerCase())
            const eslesenDers = paketDersAdlariLower.some(paketDersAdi => 
              dersAdiLower.includes(paketDersAdi) || paketDersAdi.includes(dersAdiLower)
            )
            if (!eslesenDers) return false
          }
          
          return true
        })

      console.log('Formatted oturumlar:', formattedOturumlar.length, formattedOturumlar)
      setMevcutOturumlar(formattedOturumlar as MevcutOturum[])
    } catch (err) {
      console.error('Mevcut oturumlar fetch error:', err)
    }
  }

  const fetchPaketler = async () => {
    try {
      // Aktif paketleri çek
      const { data, error: err } = await supabase
        .from('grup_ders_paketleri')
        .select('*')
        .eq('aktif', true)
        .order('fiyat', { ascending: true })

      if (err) {
        console.error('Paketler fetch error:', err)
        return
      }

      setPaketler((data as Paket[]) || [])
    } catch (err) {
      console.error('Paketler fetch error:', err)
    }
  }

  const fetchUyePaketleri = async (userId: string) => {
    try {
      // Kullanıcının paketlerini çek
      const { data: uyePaketleriData, error: uyePaketleriErr } = await supabase
        .from('uye_paketleri')
        .select('*')
        .eq('uye_id', userId)
        .order('satin_alma_tarihi', { ascending: false })

      if (uyePaketleriErr) {
        console.error('Üye paketleri fetch error:', uyePaketleriErr)
        return
      }

      if (!uyePaketleriData || uyePaketleriData.length === 0) {
        setUyePaketleri([])
        return
      }

      // Paket bilgilerini de çek
      const paketIds = [...new Set(uyePaketleriData.map((up: any) => up.paket_id))]
      const { data: paketlerData, error: paketlerErr } = await supabase
        .from('grup_ders_paketleri')
        .select('*')
        .in('id', paketIds)

      if (paketlerErr) {
        console.error('Paket detayları fetch error:', paketlerErr)
      }

      const paketMap = new Map()
      if (paketlerData) {
        paketlerData.forEach((paket: any) => {
          paketMap.set(paket.id, paket)
        })
      }

      // Üye paketlerini formatla
      const formattedUyePaketleri = uyePaketleriData.map((uyePaket: any) => ({
        ...uyePaket,
        paket: paketMap.get(uyePaket.paket_id) || null,
      }))

      setUyePaketleri(formattedUyePaketleri as UyePaketi[])
    } catch (err) {
      console.error('Üye paketleri fetch error:', err)
    }
  }

  const handlePaketSatınAl = (paketId: number) => {
    // Ödeme sayfasına yönlendir
    router.push(`/odeme?tip=paket&id=${paketId}`)
  }

  const handlePTSeansSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Form validasyonu
    if (!ptSeansFormData.pt_id || !ptSeansFormData.tarih || !ptSeansFormData.baslangic_saati) {
      setError('Lütfen tüm alanları doldurun')
      return
    }

    // PT adını bul
    const selectedPT = ptList.find(pt => pt.id === ptSeansFormData.pt_id)
    const ptAd = selectedPT?.ad_soyad || 'Kişisel Antrenör'
    const ucret = 1000 // Sabit ücret: 1000 TL

    // PT seansı verilerini hazırla
    const ptSeansData = {
      pt_id: ptSeansFormData.pt_id,
      pt_ad: ptAd,
      tarih: ptSeansFormData.tarih,
      baslangic_saati: ptSeansFormData.baslangic_saati,
      bitis_saati: ptSeansFormData.bitis_saati || '',
      ucret: ucret,
    }

    // Ödeme sayfasına yönlendir
    const encodedData = encodeURIComponent(JSON.stringify(ptSeansData))
    router.push(`/odeme?tip=pt-seans&ptData=${encodedData}`)
  }

  const handleGrupRezervasyonIptal = async (rezervasyonId: number) => {
    if (!confirm('Bu rezervasyonu iptal etmek istediğinizden emin misiniz?')) {
      return
    }

    try {
      setError(null)

      const { error: updateError } = await supabase
        .from('grup_rezervasyonlari')
        .update({ durum: 'iptal' })
        .eq('id', rezervasyonId)

      if (updateError) {
        throw updateError
      }

      // Listeyi yenile - mevcut rezervasyonları güncelle
      setGrupRezervasyonlar((prev) =>
        prev.map((rez) =>
          rez.id === rezervasyonId ? { ...rez, durum: 'iptal' } : rez
        )
      )
    } catch (err: any) {
      console.error('Rezervasyon iptal hatası:', err)
      setError(err.message || 'Rezervasyon iptal edilirken bir hata oluştu')
    }
  }

  const handleRezervasyonYap = async (oturumId: number) => {
    try {
      setSubmittingRezervasyon(true)
      setError(null)

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('Kullanıcı bulunamadı')
      }

      // Aktif ve geçerli paket kontrolü
      let kullanilacakPaket: UyePaketi | null = null
      const aktifPaketler = uyePaketleri.filter((up) => {
        const isExpired = new Date(up.bitis_tarihi) < new Date()
        const result = up.aktif && !isExpired && up.kalan_ders > 0
        console.log('Paket kontrolü:', {
          paketId: up.id,
          aktif: up.aktif,
          expired: isExpired,
          kalanDers: up.kalan_ders,
          sonuc: result
        })
        return result
      })

      console.log('Aktif paketler:', aktifPaketler)

      if (aktifPaketler.length > 0) {
        // En çok kalan dersi olan paketi kullan (veya en eski paketi)
        kullanilacakPaket = aktifPaketler.sort((a, b) => {
          // Önce kalan ders sayısına göre (en çok olan)
          if (b.kalan_ders !== a.kalan_ders) {
            return b.kalan_ders - a.kalan_ders
          }
          // Sonra tarihe göre (en eski)
          return new Date(a.satin_alma_tarihi).getTime() - new Date(b.satin_alma_tarihi).getTime()
        })[0]
        console.log('Kullanılacak paket seçildi:', kullanilacakPaket)
      } else {
        console.log('Aktif paket bulunamadı, normal ücret alınacak')
      }

      // Rezervasyonu oluştur
      const { error: insertError } = await supabase.from('grup_rezervasyonlari').insert({
        uye_id: user.id,
        oturum_id: oturumId,
        durum: 'onaylandi',
        tarih: new Date().toISOString().split('T')[0], // DATE formatı için YYYY-MM-DD
      })

      if (insertError) {
        throw insertError
      }

      // Oturum bilgilerini çek
      const { data: oturumData, error: oturumError } = await supabase
        .from('ders_oturumlari')
        .select('baslangic_saati, ders_id')
        .eq('id', oturumId)
        .single()

      if (!oturumError && oturumData) {
        const seansTarih = oturumData.baslangic_saati 
          ? new Date(oturumData.baslangic_saati).toISOString().split('T')[0] 
          : new Date().toISOString().split('T')[0]

        if (kullanilacakPaket) {
          // Paket kullanıldı - paketten ders düş
          console.log('Paket güncelleniyor:', {
            paketId: kullanilacakPaket.id,
            mevcutKalanDers: kullanilacakPaket.kalan_ders,
            yeniKalanDers: kullanilacakPaket.kalan_ders - 1
          })

          const yeniKalanDers = kullanilacakPaket.kalan_ders - 1
          const { data: updateData, error: paketUpdateError } = await supabase
            .from('uye_paketleri')
            .update({
              kalan_ders: yeniKalanDers,
            })
            .eq('id', kullanilacakPaket.id)
            .select()

          if (paketUpdateError) {
            console.error('Paket güncelleme hatası:', paketUpdateError)
            setError(`Paket güncellenirken hata: ${paketUpdateError.message}`)
            // Hata olsa bile devam et
          } else {
            console.log('Paket başarıyla güncellendi:', updateData)
            // NOT: Gelir kaydı paket satın alındığında zaten oluşturulmuştu
            // Paket kullanıldığında ek gelir kaydı oluşturmuyoruz
          }
        } else {
          // Paket yok - normal ücret
          // NOT: Paket olmadan rezervasyon yapıldığında gelir kaydı oluşturulmaz
          // Gelir sadece yeni paket satın alındığında eklenir
        }
      }

      // Listeleri yenile
      await fetchMevcutOturumlar(user.id)
      await fetchUyePaketleri(user.id) // Paketleri yenile (kalan ders sayısı güncellenecek)
      const userId = user.id
      const grupRezervasyonlarRes = await supabase
        .from('grup_rezervasyonlari')
        .select('*')
        .eq('uye_id', userId)
        .order('tarih', { ascending: false })

      if (grupRezervasyonlarRes.data && grupRezervasyonlarRes.data.length > 0) {
        const oturumIds = [...new Set(grupRezervasyonlarRes.data.map((r: any) => r.oturum_id).filter(Boolean))]

        if (oturumIds.length > 0) {
          const { data: oturumlarData } = await supabase
            .from('ders_oturumlari')
            .select('*')
            .in('id', oturumIds)

          if (oturumlarData) {
            const dersIds = [...new Set(oturumlarData.map((o: any) => o.ders_id).filter(Boolean))]

            let derslerData: any[] = []
            if (dersIds.length > 0) {
              const { data: dersData } = await supabase
                .from('dersler')
                .select('id, ad, aciklama')
                .in('id', dersIds)

              if (dersData) {
                derslerData = dersData
              }
            }

            const dersMap = new Map()
            derslerData.forEach((ders: any) => {
              dersMap.set(ders.id, {
                id: ders.id,
                ad: ders.ad || null,
                aciklama: ders.aciklama || null,
              })
            })

            const oturumMap = new Map()
            oturumlarData.forEach((oturum: any) => {
              // baslangic_saati ve bitis_saati'den tarih ve saat bilgilerini çıkar
              let dersTarih: string | null = null
              let dersSaat: string | null = null
              let dersBitisSaati: string | null = null
              
              if (oturum.baslangic_saati) {
                try {
                  const date = new Date(oturum.baslangic_saati)
                  // Türkiye tarihini kullan
                  const turkeyDate = new Date(date.getTime() + 3 * 60 * 60 * 1000)
                  dersTarih = turkeyDate.toISOString().split('T')[0]
                  // Türkiye saatini göster (UTC+3)
                  const { hour, minute } = getTurkeyTime(date)
                  dersSaat = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
                } catch (e) {
                  // Fallback: eski alanları kullan
                  dersTarih = oturum.tarih || oturum.oturum_tarihi || null
                  dersSaat = oturum.saat || oturum.oturum_saati || null
                }
              } else {
                // Eski alanları kullan
                dersTarih = oturum.tarih || oturum.oturum_tarihi || null
                dersSaat = oturum.saat || oturum.oturum_saati || null
              }
              
              if (oturum.bitis_saati) {
                try {
                  const date = new Date(oturum.bitis_saati)
                  // Türkiye saatini göster (UTC+3)
                  const { hour, minute } = getTurkeyTime(date)
                  dersBitisSaati = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
                } catch (e) {
                  dersBitisSaati = null
                }
              }
              
              oturumMap.set(oturum.id, {
                id: oturum.id,
                ders_id: oturum.ders_id,
                tarih: dersTarih,
                saat: dersSaat,
                bitis_saati: dersBitisSaati,
                ders: dersMap.get(oturum.ders_id) || null,
              })
            })

            const formattedGrupRezervasyonlar = grupRezervasyonlarRes.data.map((rez: any) => ({
              id: rez.id,
              uye_id: rez.uye_id,
              oturum_id: rez.oturum_id,
              tarih: rez.tarih || null,
              durum: rez.durum || rez.status || null,
              oturum: oturumMap.get(rez.oturum_id) || null,
            }))

            setGrupRezervasyonlar(formattedGrupRezervasyonlar)
          }
        }
      }
    } catch (err: any) {
      console.error('Rezervasyon yapma hatası:', err)
      setError(err.message || 'Rezervasyon yapılırken bir hata oluştu')
    } finally {
      setSubmittingRezervasyon(false)
    }
  }

  // Tarih formatlama helper
  const formatDate = (date: string | null | undefined) => {
    if (!date) return '-'
    try {
      return new Date(date).toLocaleDateString('tr-TR')
    } catch {
      return date
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">FitFlow - Üye Paneli</h1>
              <p className="mt-1 text-sm text-gray-200">
                Hoş geldin! Aşağıda üyelik ve antrenman bilgilerini görebilirsin.
              </p>
            </div>
            {uyeAdi && (
              <p className="text-lg text-white">
                Merhaba <span className="font-semibold">{uyeAdi}</span>
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="w-72 flex-shrink-0">
            <nav className="space-y-2 rounded-lg bg-gray-900 p-5 shadow-sm border border-gray-800">
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-3 text-left text-base font-semibold text-white">
                Ana Sayfa
              </div>
              <button
                onClick={() => setActiveSection('pt-seanslari')}
                className={`block w-full rounded-md px-5 py-3 text-left text-base font-medium transition-colors ${
                  activeSection === 'pt-seanslari'
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-purple-600/20 hover:text-purple-400'
                }`}
              >
                PT Seanslarım
              </button>
              <button
                onClick={() => setActiveSection('odemeler')}
                className={`block w-full rounded-md px-5 py-3 text-left text-base font-medium transition-colors ${
                  activeSection === 'odemeler'
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-purple-600/20 hover:text-purple-400'
                }`}
              >
                Ödemelerim
              </button>
              <button
                onClick={() => setActiveSection('olcumler')}
                className={`block w-full rounded-md px-5 py-3 text-left text-base font-medium transition-colors ${
                  activeSection === 'olcumler'
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-purple-600/20 hover:text-purple-400'
                }`}
              >
                Ölçümlerim
              </button>
              <button
                onClick={() => setActiveSection('grup-dersleri')}
                className={`block w-full rounded-md px-5 py-3 text-left text-base font-medium transition-colors ${
                  activeSection === 'grup-dersleri'
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-purple-600/20 hover:text-purple-400'
                }`}
              >
                Grup Derslerim
              </button>
              <button
                onClick={() => setActiveSection('paketler')}
                className={`block w-full rounded-md px-5 py-3 text-left text-base font-medium transition-colors ${
                  activeSection === 'paketler'
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-purple-600/20 hover:text-purple-400'
                }`}
              >
                Paketlerim
              </button>
              <div className="border-t border-gray-700 pt-2">
                <button
                  onClick={handleLogout}
                  className="block w-full rounded-md px-5 py-3 text-left text-base font-medium text-red-400 transition-colors hover:bg-red-900/20"
                >
                  Çıkış Yap
                </button>
              </div>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
        {error && (
          <div className="mb-6 rounded-md bg-red-900/30 border border-red-800 p-4">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

            {loading ? (
              <div className="flex min-h-[400px] items-center justify-center rounded-lg bg-gray-900 p-12 shadow-sm border border-gray-800">
                <p className="text-gray-400">Yükleniyor…</p>
              </div>
            ) : (
              <>
                {/* Dashboard View (Ana Sayfa) */}
                {activeSection === 'dashboard' && (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Kart 1: PT Seanslarım */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      <h2 className="mb-4 text-xl font-semibold text-white">PT Seanslarım</h2>
              {ptSeanslar.length === 0 ? (
                <p className="text-sm text-gray-400">Henüz PT seansı bulunmuyor</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="px-4 py-2 text-left font-medium text-gray-300">Tarih</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-300">Saat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ptSeanslar.map((seans) => (
                        <tr key={seans.id} className="border-b border-gray-800">
                          <td className="px-4 py-2 text-white">{formatDate(seans.tarih)}</td>
                          <td className="px-4 py-2 text-gray-400">{seans.saat || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

                    {/* Kart 3: Ödemelerim */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      <h2 className="mb-4 text-xl font-semibold text-white">Ödemelerim</h2>
                      {odemeler.length === 0 ? (
                        <p className="text-sm text-gray-400">Henüz ödeme bulunmuyor</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-700">
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Tutar</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Tarih</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Tür</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Açıklama</th>
                              </tr>
                            </thead>
                            <tbody>
                              {odemeler.map((odeme) => (
                                <tr key={odeme.id} className="border-b border-gray-800">
                                  <td className="px-4 py-2 font-medium text-green-400">
                                    {odeme.tutar ? `${Number(odeme.tutar).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺` : '-'}
                                  </td>
                                  <td className="px-4 py-2 text-gray-400">{formatDate(odeme.tarih)}</td>
                                  <td className="px-4 py-2 text-gray-400">
                                    <span className="inline-flex rounded-full px-2 py-1 text-xs font-semibold bg-blue-900/50 text-blue-300 border border-blue-700">
                                      {odeme.tur || 'Ödeme'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2 text-gray-400">{odeme.aciklama || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Kart 4: Ölçümlerim */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      <h2 className="mb-4 text-xl font-semibold text-white">Ölçümlerim</h2>
                      {olcumler.length === 0 ? (
                        <div className="text-center py-4">
                          <p className="text-sm text-gray-400">Henüz ölçüm bulunmuyor</p>
                          <p className="text-xs text-gray-400 mt-2">Ölçümleriniz admin veya PT tarafından eklenecektir.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-700">
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Tarih</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Kilo (kg)</th>
                                {olcumler.some((o) => o.yag_orani) && (
                                  <th className="px-4 py-2 text-left font-medium text-gray-300">Yağ Oranı (%)</th>
                                )}
                                {olcumler.some((o) => o.vki) && (
                                  <th className="px-4 py-2 text-left font-medium text-gray-300">VKI</th>
                                )}
                              </tr>
                            </thead>
                            <tbody>
                              {olcumler
                                .sort((a, b) => {
                                  const dateA = a.tarih ? new Date(a.tarih).getTime() : 0
                                  const dateB = b.tarih ? new Date(b.tarih).getTime() : 0
                                  return dateB - dateA // En yeni önce
                                })
                                .slice(0, 5)
                                .map((olcum) => (
                                <tr key={olcum.id} className="border-b border-gray-800">
                                  <td className="px-4 py-2 text-white">{formatDate(olcum.tarih)}</td>
                                  <td className="px-4 py-2 font-medium text-gray-300">
                                    {olcum.kilo ? `${Number(olcum.kilo).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg` : '-'}
                                  </td>
                                  {olcumler.some((o) => o.yag_orani) && (
                                    <td className="px-4 py-2 text-gray-400">
                                      {olcum.yag_orani ? `${Number(olcum.yag_orani).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : '-'}
                                    </td>
                                  )}
                                  {olcumler.some((o) => o.vki) && (
                                    <td className="px-4 py-2 text-gray-400">
                                      {olcum.vki ? Number(olcum.vki).toFixed(2) : '-'}
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {olcumler.length > 5 && (
                            <div className="mt-3 text-center">
                              <button
                                onClick={() => setActiveSection('olcumler')}
                                className="text-sm text-purple-400 hover:text-purple-300"
                              >
                                Tümünü Gör ({olcumler.length} ölçüm)
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* PT Seanslarım View */}
                {activeSection === 'pt-seanslari' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-white">PT Seanslarım</h2>
                      <button
                        onClick={() => setShowPTSeansForm(!showPTSeansForm)}
                        className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                      >
                        {showPTSeansForm ? 'İptal' : '+ Yeni PT Seansı'}
                      </button>
                    </div>

                    {/* PT Seansı Oluşturma Formu */}
                    {showPTSeansForm && (
                      <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                        <h3 className="mb-4 text-lg font-semibold text-white">Yeni PT Seansı Oluştur</h3>
                        <form onSubmit={handlePTSeansSubmit} className="space-y-4">
                          <div>
                            <label htmlFor="pt_id" className="block text-sm font-medium text-gray-300">
                              PT Seçin <span className="text-red-500">*</span>
                            </label>
                            <select
                              id="pt_id"
                              required
                              value={ptSeansFormData.pt_id}
                              onChange={(e) => setPTSeansFormData({ ...ptSeansFormData, pt_id: e.target.value })}
                              className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                            >
                              <option value="">PT Seçin</option>
                              {ptList.map((pt) => (
                                <option key={pt.id} value={pt.id}>
                                  {pt.ad_soyad || pt.id}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="tarih" className="block text-sm font-medium text-gray-300">
                              Tarih <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="date"
                              id="tarih"
                              required
                              value={ptSeansFormData.tarih}
                              onChange={(e) => setPTSeansFormData({ ...ptSeansFormData, tarih: e.target.value })}
                              min={new Date().toISOString().split('T')[0]}
                              className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                            />
                          </div>

                          <div>
                            <label htmlFor="baslangic_saati" className="block text-sm font-medium text-gray-300">
                              Başlangıç Saati <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="time"
                              id="baslangic_saati"
                              required
                              value={ptSeansFormData.baslangic_saati}
                              onChange={(e) => setPTSeansFormData({ ...ptSeansFormData, baslangic_saati: e.target.value })}
                              className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                            />
                          </div>

                          <div>
                            <label htmlFor="bitis_saati" className="block text-sm font-medium text-gray-300">
                              Bitiş Saati (Opsiyonel)
                            </label>
                            <input
                              type="time"
                              id="bitis_saati"
                              value={ptSeansFormData.bitis_saati}
                              onChange={(e) => setPTSeansFormData({ ...ptSeansFormData, bitis_saati: e.target.value })}
                              className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                            />
                            <p className="mt-1 text-xs text-gray-400">Boş bırakılırsa otomatik olarak 1 saat sonrası ayarlanır</p>
                          </div>

                          <div className="rounded-md bg-purple-900/30 border border-purple-800 p-3">
                            <p className="text-sm text-purple-300">
                              <span className="font-semibold">Ücret:</span> 1.000,00 ₺ (Sabit)
                            </p>
                          </div>

                          <div className="flex justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setShowPTSeansForm(false)
                                setPTSeansFormData({ pt_id: '', tarih: '', baslangic_saati: '', bitis_saati: '' })
                              }}
                              className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                            >
                              İptal
                            </button>
                            <button
                              type="submit"
                              disabled={submittingPTSeans}
                              className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50"
                            >
                              {submittingPTSeans ? 'Oluşturuluyor...' : 'Oluştur'}
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* PT Seansları Listesi */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      {ptSeanslar.length === 0 ? (
                        <p className="text-sm text-gray-400">Henüz PT seansı bulunmuyor</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-700">
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Tarih</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Saat</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Ücret</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Durum</th>
                              </tr>
                            </thead>
                            <tbody>
                              {ptSeanslar.map((seans) => (
                                <tr key={seans.id} className="border-b border-gray-800">
                                  <td className="px-4 py-2 text-white">{formatDate(seans.tarih)}</td>
                                  <td className="px-4 py-2 text-gray-400">{seans.saat || '-'}</td>
                                  <td className="px-4 py-2 text-white font-medium">
                                    {seans.ucret ? `${seans.ucret.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺` : '-'}
                                  </td>
                                  <td className="px-4 py-2">
                                    <div className="flex flex-col gap-1">
                                      <span
                                        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                          seans.durum === 'onaylandi' || seans.durum === 'onaylandı'
                                            ? 'bg-green-900/50 text-green-300 border border-green-700'
                                            : seans.durum === 'iptal' || seans.durum === 'iptal_edildi'
                                            ? 'bg-red-900/50 text-red-300 border border-red-700'
                                            : seans.durum === 'rezerve'
                                            ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-700'
                                            : 'bg-gray-800 text-gray-300 border border-gray-700'
                                        }`}
                                      >
                                        {seans.durum === 'onaylandi' || seans.durum === 'onaylandı'
                                          ? 'Onaylandı'
                                          : seans.durum === 'iptal' || seans.durum === 'iptal_edildi'
                                          ? 'İptal Edildi'
                                          : seans.durum === 'rezerve'
                                          ? 'Rezerve'
                                          : seans.durum || 'Beklemede'}
                                      </span>
                                      {seans.durum === 'iptal' && seans.iptal_gerekcesi && (
                                        <div className="mt-1 rounded-md bg-red-900/30 border border-red-800 p-2">
                                          <p className="text-xs font-medium text-red-300">İptal Gerekçesi:</p>
                                          <p className="text-xs text-red-400">{seans.iptal_gerekcesi}</p>
                                        </div>
                                      )}
                                    </div>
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

                {/* Ödemelerim View */}
                {activeSection === 'odemeler' && (
                  <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-white">Ödemelerim</h2>
                      {odemeler.length > 0 && (
                        <div className="text-sm text-gray-300">
                          Toplam: <span className="font-semibold text-green-400">
                            {odemeler.reduce((sum, o) => sum + Number(o.tutar || 0), 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                          </span>
                        </div>
                      )}
                    </div>
                    {odemeler.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-sm text-gray-400">Henüz ödeme bulunmuyor</p>
                        <p className="text-xs text-gray-400 mt-2">PT seansı veya grup dersi rezervasyonu yaptığınızda ödemeleriniz burada görünecektir.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                          <thead>
                            <tr className="border-b border-gray-700">
                              <th className="px-4 py-2 text-left font-medium text-gray-300">Tutar</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-300">Tarih</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-300">Tür</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-300">Açıklama</th>
                            </tr>
                          </thead>
                          <tbody>
                            {odemeler.map((odeme) => (
                              <tr key={odeme.id} className="border-b border-gray-800 hover:bg-gray-800">
                                <td className="px-4 py-2 font-medium text-green-400">
                                  {odeme.tutar ? `${Number(odeme.tutar).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺` : '-'}
                                </td>
                                <td className="px-4 py-2 text-gray-400">{formatDate(odeme.tarih)}</td>
                                <td className="px-4 py-2 text-gray-400">
                                  <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                    odeme.tur?.includes('PT') ? 'bg-blue-900/50 text-blue-300 border border-blue-700' :
                                    odeme.tur?.includes('Grup') ? 'bg-purple-900/50 text-purple-300 border border-purple-700' :
                                    odeme.tur?.includes('Üyelik') ? 'bg-green-900/50 text-green-300 border border-green-700' :
                                    'bg-gray-800 text-gray-300 border border-gray-700'
                                  }`}>
                                    {odeme.tur || 'Ödeme'}
                                  </span>
                                </td>
                                <td className="px-4 py-2 text-gray-400">{odeme.aciklama || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Ölçümlerim View */}
                {activeSection === 'olcumler' && (
                  <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-white">Ölçümlerim</h2>
                      {olcumler.length > 0 && (
                        <div className="text-sm text-gray-300">
                          Toplam <span className="font-semibold">{olcumler.length}</span> ölçüm kaydı
                        </div>
                      )}
                    </div>
                    <p className="mb-4 text-xs text-gray-400">
                      Ölçümleriniz admin veya PT tarafından eklenir. Sadece görüntüleyebilirsiniz.
                    </p>
                    {olcumler.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-sm text-gray-400">Henüz ölçüm bulunmuyor</p>
                        <p className="text-xs text-gray-400 mt-2">
                          Ölçümleriniz admin veya PT tarafından eklendiğinde burada görünecektir.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                          <thead>
                            <tr className="border-b border-gray-700">
                              <th className="px-4 py-2 text-left font-medium text-gray-300">Tarih</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-300">Boy (cm)</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-300">Kilo (kg)</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-300">VKI</th>
                              {olcumler.some((o) => o.yag_orani) && (
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Yağ Oranı (%)</th>
                              )}
                              {olcumler.some((o) => o.kas_kutlesi) && (
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Kas Kütlesi (kg)</th>
                              )}
                              {olcumler.some((o) => o.bel_cevresi) && (
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Bel Çevresi (cm)</th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {olcumler
                              .sort((a, b) => {
                                const dateA = a.tarih ? new Date(a.tarih).getTime() : 0
                                const dateB = b.tarih ? new Date(b.tarih).getTime() : 0
                                return dateB - dateA // En yeni önce
                              })
                              .map((olcum) => (
                              <tr key={olcum.id} className="border-b border-gray-800 hover:bg-gray-800">
                                <td className="px-4 py-2 text-white">{formatDate(olcum.tarih)}</td>
                                <td className="px-4 py-2 text-gray-400">
                                  {olcum.boy ? `${Number(olcum.boy).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} cm` : '-'}
                                </td>
                                <td className="px-4 py-2 font-medium text-gray-300">
                                  {olcum.kilo ? `${Number(olcum.kilo).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg` : '-'}
                                </td>
                                <td className="px-4 py-2 text-gray-400">
                                  {olcum.vki ? Number(olcum.vki).toFixed(2) : '-'}
                                </td>
                                {olcumler.some((o) => o.yag_orani) && (
                                  <td className="px-4 py-2 text-gray-400">
                                    {olcum.yag_orani ? `${Number(olcum.yag_orani).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : '-'}
                                  </td>
                                )}
                                {olcumler.some((o) => o.kas_kutlesi) && (
                                  <td className="px-4 py-2 text-gray-400">
                                    {olcum.kas_kutlesi ? `${Number(olcum.kas_kutlesi).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg` : '-'}
                                  </td>
                                )}
                                {olcumler.some((o) => o.bel_cevresi) && (
                                  <td className="px-4 py-2 text-gray-400">
                                    {olcum.bel_cevresi ? `${Number(olcum.bel_cevresi).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} cm` : '-'}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Grup Derslerim View */}
                {activeSection === 'grup-dersleri' && (
                  <div className="space-y-6">
                    {/* Mevcut Rezervasyonlarım */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      <h2 className="mb-4 text-xl font-semibold text-white">Rezervasyonlarım</h2>
                      {grupRezervasyonlar.length === 0 ? (
                        <p className="text-sm text-gray-400">Henüz grup dersi rezervasyonunuz bulunmuyor</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-800">
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Ders Adı</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Ders Tarihi</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Ders Saati</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Durum</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">İşlem</th>
                              </tr>
                            </thead>
                            <tbody>
                              {grupRezervasyonlar.map((rezervasyon) => (
                                <tr key={rezervasyon.id} className="border-b border-gray-800">
                                  <td className="px-4 py-2 text-white">
                                    {rezervasyon.oturum?.ders?.ad || 'Ders bilgisi yok'}
                                  </td>
                                  <td className="px-4 py-2 text-gray-400">
                                    {rezervasyon.oturum?.tarih 
                                      ? formatDate(rezervasyon.oturum.tarih) 
                                      : (rezervasyon.tarih ? formatDate(rezervasyon.tarih) : '-')}
                                    {rezervasyon.tarih && rezervasyon.oturum?.tarih && rezervasyon.tarih !== rezervasyon.oturum.tarih && (
                                      <span className="ml-2 text-xs text-gray-400" title={`Rezervasyon: ${formatDate(rezervasyon.tarih)}`}>
                                        (Rez: {formatDate(rezervasyon.tarih)})
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2 text-gray-400">
                                    {rezervasyon.oturum?.saat 
                                      ? (rezervasyon.oturum.bitis_saati 
                                          ? `${rezervasyon.oturum.saat} - ${rezervasyon.oturum.bitis_saati}`
                                          : rezervasyon.oturum.saat)
                                      : '-'}
                                  </td>
                                  <td className="px-4 py-2">
                                    <span
                                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                        rezervasyon.durum === 'onaylandi' || rezervasyon.durum === 'aktif'
                                          ? 'bg-green-900/50 text-green-300'
                                          : rezervasyon.durum === 'iptal'
                                          ? 'bg-red-900/50 text-red-300'
                                          : 'bg-yellow-900/50 text-yellow-300'
                                      }`}
                                    >
                                      {rezervasyon.durum === 'onaylandi' || rezervasyon.durum === 'aktif'
                                        ? 'Onaylandı'
                                        : rezervasyon.durum === 'iptal'
                                        ? 'İptal'
                                        : rezervasyon.durum || 'Beklemede'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2">
                                    {rezervasyon.durum !== 'iptal' && (
                                      <button
                                        onClick={() => handleGrupRezervasyonIptal(rezervasyon.id)}
                                        className="rounded bg-red-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-red-700"
                                      >
                                        İptal Et
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Mevcut Dersler - Rezervasyon Yapılabilir */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      <h2 className="mb-4 text-xl font-semibold text-white">Mevcut Dersler</h2>
                      {mevcutOturumlar.length === 0 ? (
                        <p className="text-sm text-gray-400">Şu anda rezervasyon yapılabilecek ders bulunmuyor</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-800">
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Ders Adı</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Tarih</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Saat</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Kapasite</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">İşlem</th>
                              </tr>
                            </thead>
                            <tbody>
                              {mevcutOturumlar.map((oturum) => {
                                const getDersAdi = (ders: any) => {
                                  return ders?.ad || 'Ders bilgisi yok'
                                }
                                return (
                                  <tr key={oturum.id} className="border-b border-gray-800">
                                    <td className="px-4 py-2 text-white">{getDersAdi(oturum.ders)}</td>
                                    <td className="px-4 py-2 text-gray-400">{formatDate(oturum.tarih)}</td>
                                    <td className="px-4 py-2 text-gray-400">
                                      {oturum.saat 
                                        ? (oturum.bitis_saati 
                                            ? `${oturum.saat} - ${oturum.bitis_saati}`
                                            : oturum.saat)
                                        : '-'}
                                    </td>
                                    <td className="px-4 py-2 text-gray-400">
                                      {oturum.dolu_kapasite || 0} / {oturum.kapasite || '∞'}
                                    </td>
                                    <td className="px-4 py-2">
                                      {(() => {
                                        // Aktif paket kontrolü
                                        const aktifPaketler = uyePaketleri.filter((up) => {
                                          const isExpired = new Date(up.bitis_tarihi) < new Date()
                                          return up.aktif && !isExpired && up.kalan_ders > 0
                                        })
                                        const paketVar = aktifPaketler.length > 0
                                        
                                        return (
                                          <div className="flex flex-col gap-2">
                                            <button
                                              onClick={() => handleRezervasyonYap(oturum.id)}
                                              disabled={submittingRezervasyon}
                                              className="rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50"
                                            >
                                              {submittingRezervasyon ? 'İşleniyor...' : 'Rezervasyon Yap'}
                                            </button>
                                            {paketVar && (
                                              <span className="text-xs text-purple-400">
                                                Paket ile (Kalan: {aktifPaketler.reduce((sum, p) => sum + p.kalan_ders, 0)} ders)
                                              </span>
                                            )}
                                          </div>
                                        )
                                      })()}
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Paketlerim Bölümü */}
                {activeSection === 'paketler' && (
                  <div className="space-y-6">
                    {/* Benim Paketlerim */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      <h2 className="mb-4 text-xl font-semibold text-white">Benim Paketlerim</h2>
                      {uyePaketleri.length === 0 ? (
                        <div className="text-center py-8">
                          <p className="text-sm text-gray-400">Henüz paket satın almadınız</p>
                          <p className="text-xs text-gray-400 mt-2">
                            Aşağıdan paket satın alabilirsiniz.
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-800">
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Paket Adı</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Toplam Ders</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Kalan Ders</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Satın Alma Tarihi</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Bitiş Tarihi</th>
                                <th className="px-4 py-2 text-left font-medium text-gray-300">Durum</th>
                              </tr>
                            </thead>
                            <tbody>
                              {uyePaketleri.map((uyePaket) => {
                                const isExpired = new Date(uyePaket.bitis_tarihi) < new Date()
                                const isActive = uyePaket.aktif && !isExpired && uyePaket.kalan_ders > 0
                                
                                return (
                                  <tr key={uyePaket.id} className="border-b border-gray-800">
                                    <td className="px-4 py-2 text-white font-medium">
                                      {uyePaket.paket?.ad || 'Paket bilgisi yok'}
                                    </td>
                                    <td className="px-4 py-2 text-gray-400">{uyePaket.toplam_ders}</td>
                                    <td className="px-4 py-2 text-gray-400 font-semibold">
                                      {uyePaket.kalan_ders}
                                    </td>
                                    <td className="px-4 py-2 text-gray-400">
                                      {formatDate(uyePaket.satin_alma_tarihi)}
                                    </td>
                                    <td className="px-4 py-2 text-gray-400">
                                      {formatDate(uyePaket.bitis_tarihi)}
                                    </td>
                                    <td className="px-4 py-2">
                                      <span
                                        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                          isActive
                                            ? 'bg-green-900/50 text-green-300'
                                            : isExpired
                                            ? 'bg-red-900/50 text-red-300'
                                            : uyePaket.kalan_ders === 0
                                            ? 'bg-gray-800 text-gray-300'
                                            : 'bg-yellow-900/50 text-yellow-300'
                                        }`}
                                      >
                                        {isActive
                                          ? 'Aktif'
                                          : isExpired
                                          ? 'Süresi Dolmuş'
                                          : uyePaket.kalan_ders === 0
                                          ? 'Tükenmiş'
                                          : 'Pasif'}
                                      </span>
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Paket Satın Al */}
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
                      <h2 className="mb-4 text-xl font-semibold text-white">Paket Satın Al</h2>
                      {paketler.length === 0 ? (
                        <div className="text-center py-8">
                          <p className="text-sm text-gray-400">Şu anda satışta paket bulunmuyor</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                          {paketler.map((paket) => {
                            const finalPrice = paket.fiyat - (paket.fiyat * (paket.indirim_yuzdesi || 0) / 100)
                            const pricePerClass = finalPrice / paket.ders_sayisi
                            const savings = paket.fiyat - finalPrice
                            
                            return (
                              <div
                                key={paket.id}
                                className="group relative rounded-xl border-2 border-gray-800 bg-gray-900 p-6 shadow-md transition-all hover:border-blue-500 hover:shadow-lg"
                              >
                                {paket.indirim_yuzdesi && paket.indirim_yuzdesi > 0 && (
                                  <div className="absolute top-4 right-4 rounded-full bg-red-900/300 px-3 py-1 text-xs font-bold text-white">
                                    %{paket.indirim_yuzdesi} İndirim
                                  </div>
                                )}
                                <div className="mb-4">
                                  <h3 className="text-xl font-bold text-white">{paket.ad}</h3>
                                  {paket.aciklama && (
                                    <p className="mt-2 text-sm text-gray-400">{paket.aciklama}</p>
                                  )}
                                </div>
                                <div className="mb-4 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-400">Ders Sayısı:</span>
                                    <span className="font-semibold text-white">{paket.ders_sayisi} ders</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-400">Geçerlilik:</span>
                                    <span className="font-semibold text-white">{paket.gecerlilik_suresi_gun} gün</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-400">Ders Başına:</span>
                                    <span className="font-semibold text-green-400">
                                      {pricePerClass.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                                    </span>
                                  </div>
                                </div>
                                <div className="mb-4 border-t border-gray-800 pt-4">
                                  {paket.indirim_yuzdesi && paket.indirim_yuzdesi > 0 && (
                                    <div className="mb-2">
                                      <span className="text-sm text-gray-400 line-through">
                                        {paket.fiyat.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                                      </span>
                                      <span className="ml-2 text-xs text-green-400">
                                        {savings.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺ tasarruf
                                      </span>
                                    </div>
                                  )}
                                  <div className="text-3xl font-bold text-white">
                                    {finalPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                                  </div>
                                </div>
                                <button
                                  onClick={() => handlePaketSatınAl(paket.id)}
                                  disabled={submittingPaket}
                                  className="w-full rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50"
                                >
                                  {submittingPaket ? 'İşleniyor...' : 'Paketi Satın Al'}
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Şampiyon Bildirim Modal */}
      {showSampiyonModal && sampiyonBilgisi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="relative w-full max-w-2xl rounded-lg border-2 border-purple-700 bg-gray-900 p-8 shadow-2xl">
            {/* Kapatma Butonu */}
            <button
              onClick={() => setShowSampiyonModal(false)}
              className="absolute top-4 right-4 rounded-full bg-gray-800 p-2 text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Şampiyon Rozeti */}
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 shadow-lg">
                <span className="text-4xl">🏆</span>
              </div>
              <div className="mb-2 rounded-lg bg-gradient-to-r from-yellow-900/40 to-yellow-800/40 border border-yellow-700/50 px-4 py-2 inline-block">
                <p className="text-lg font-bold text-yellow-300">Ayın Şampiyonu!</p>
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">
                {sampiyonBilgisi.ay} Ayının Şampiyonu
              </h2>
              <p className="text-gray-400">
                Tebrikler! {sampiyonBilgisi.ay} ayında en çok gelir getiren üye oldunuz!
              </p>
            </div>

            {/* Gelir Detayları */}
            <div className="mb-6 rounded-lg bg-gray-800/50 p-6 border border-gray-700">
              <div className="mb-4 text-center">
                <p className="text-sm text-gray-400 mb-2">Toplam Gelir</p>
                <p className="text-4xl font-bold text-green-400">
                  {sampiyonBilgisi.toplam_gelir.toLocaleString('tr-TR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{' '}
                  ₺
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mt-6">
                <div className="rounded-lg bg-gray-900/50 p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">PT Seans</p>
                  <p className="text-lg font-bold text-white mb-1">
                    {sampiyonBilgisi.pt_seans_sayisi} seans
                  </p>
                  <p className="text-sm text-green-400">
                    {sampiyonBilgisi.pt_seans_gelir.toLocaleString('tr-TR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                    ₺
                  </p>
                </div>
                <div className="rounded-lg bg-gray-900/50 p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Grup Dersi</p>
                  <p className="text-lg font-bold text-white mb-1">
                    {sampiyonBilgisi.grup_ders_sayisi} ders
                  </p>
                  <p className="text-sm text-green-400">
                    {(sampiyonBilgisi.grup_ders_gelir + sampiyonBilgisi.diger_gelir).toLocaleString('tr-TR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                    ₺
                  </p>
                </div>
              </div>
            </div>

            {/* Kampanya Ödül Bilgisi */}
            <div className="mb-6 rounded-lg bg-gradient-to-r from-green-900/40 to-emerald-900/40 border border-green-700/50 p-4">
              <p className="text-sm font-semibold text-green-300 mb-2 flex items-center gap-2">
                <span>🎁</span> Kampanya Ödülü
              </p>
              <p className="text-base text-green-200 mb-1">
                %20 İndirim + 1 Bedava PT Seansı
              </p>
              <p className="text-xs text-green-400/70">
                Bir sonraki ay için geçerli. Admin tarafından kampanya oluşturulduğunda kupon kodunuz size iletilecektir.
              </p>
            </div>

            {/* Kapat Butonu */}
            <div className="flex justify-center">
              <button
                onClick={() => setShowSampiyonModal(false)}
                className="rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3 text-base font-medium text-white hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
              >
                Harika! 🎉
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
