'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

type OdemeTipi = 'paket' | 'pt-seans'

export default function OdemePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [odemeTipi, setOdemeTipi] = useState<OdemeTipi | null>(null)
  const [paketId, setPaketId] = useState<number | null>(null)
  const [ptSeansData, setPTSeansData] = useState<any>(null)
  const [registerData, setRegisterData] = useState<any>(null)
  const [tutar, setTutar] = useState<number>(0)
  const [odemeBaslik, setOdemeBaslik] = useState<string>('')
  const [loadingData, setLoadingData] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [odemeBasarili, setOdemeBasarili] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)
  const [role, setRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [kartTipi, setKartTipi] = useState<'visa' | 'mastercard' | 'amex' | 'other'>('other')

  const [kartBilgileri, setKartBilgileri] = useState({
    kartNumarasi: '',
    kartSahibi: '',
    sonKullanimAy: '',
    sonKullanimYil: '',
    cvv: '',
  })

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
        
        if (!authError && authUser) {
          const { data: uyeData } = await supabase
            .from('uyeler')
            .select('rol')
            .eq('id', authUser.id)
            .single()
          
          if (uyeData) {
            setUser(authUser)
            setRole(uyeData.rol)
          }
        }
      } catch (err) {
        console.error('Auth check error:', err)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  const fetchPaketBilgileri = useCallback(async (id: number) => {
    try {
      setLoadingData(true)
      
      const response = await fetch('/api/paketler')
      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(result.error || 'Paketler yüklenirken bir hata oluştu')
      }
      
      const paket = result.paketler?.find((p: any) => p.id === id)
      
      if (!paket) {
        throw new Error('Paket bulunamadı')
      }

      const finalFiyat = paket.fiyat - (paket.fiyat * (paket.indirim_yuzdesi || 0) / 100)
      setTutar(finalFiyat)
      setOdemeBaslik(`Paket: ${paket.ad}`)
      setLoadingData(false)
    } catch (err: any) {
      console.error('Paket bilgileri yüklenirken hata:', err)
      setError(err.message || 'Paket bilgileri yüklenemedi')
      setLoadingData(false)
    }
  }, [])

  useEffect(() => {
    if (loading) return

    const tip = searchParams.get('tip') as OdemeTipi
    const id = searchParams.get('id')
    const ptData = searchParams.get('ptData')
    const regData = searchParams.get('registerData')

    if (regData) {
      try {
        const parsedRegData = JSON.parse(decodeURIComponent(regData))
        setRegisterData(parsedRegData)
        if (tip === 'paket' && id) {
          setOdemeTipi('paket')
          setPaketId(parseInt(id))
          fetchPaketBilgileri(parseInt(id))
        } else {
          setError('Geçersiz ödeme bilgisi')
          setLoadingData(false)
        }
      } catch (e) {
        console.error('Kayıt bilgileri parse edilemedi:', e)
        setError('Kayıt bilgileri yüklenemedi')
        setLoadingData(false)
      }
      return
    }

    if (!user) {
      router.push('/login')
      return
    }

    if (user && role === 'uye') {
      if (tip === 'paket' && id) {
        setOdemeTipi('paket')
        setPaketId(parseInt(id))
        fetchPaketBilgileri(parseInt(id))
      } else if (tip === 'pt-seans' && ptData) {
        setOdemeTipi('pt-seans')
        try {
          const parsedData = JSON.parse(decodeURIComponent(ptData))
          setPTSeansData(parsedData)
          setTutar(parsedData.ucret || 1000)
          setOdemeBaslik(`PT Seansı - ${parsedData.pt_ad || 'Kişisel Antrenör'}`)
          setLoadingData(false)
        } catch (e) {
          setError('PT seans bilgileri yüklenemedi')
          setLoadingData(false)
        }
      } else {
        setError('Geçersiz ödeme bilgisi')
        setLoadingData(false)
      }
    }
  }, [user, role, loading, router, searchParams, fetchPaketBilgileri])

  // Kart tipini belirle
  useEffect(() => {
    const numara = kartBilgileri.kartNumarasi.replace(/\s/g, '')
    if (numara.startsWith('4')) {
      setKartTipi('visa')
    } else if (numara.startsWith('5') || numara.startsWith('2')) {
      setKartTipi('mastercard')
    } else if (numara.startsWith('3')) {
      setKartTipi('amex')
    } else {
      setKartTipi('other')
    }
  }, [kartBilgileri.kartNumarasi])

  const handleOdeme = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    if (!kartBilgileri.kartNumarasi || kartBilgileri.kartNumarasi.replace(/\s/g, '').length !== 16) {
      setError('Geçerli bir kart numarası giriniz (16 haneli)')
      setSubmitting(false)
      return
    }

    if (!kartBilgileri.kartSahibi || kartBilgileri.kartSahibi.length < 3) {
      setError('Kart sahibi adı en az 3 karakter olmalıdır')
      setSubmitting(false)
      return
    }

    if (!kartBilgileri.sonKullanimAy || !kartBilgileri.sonKullanimYil) {
      setError('Son kullanım tarihi giriniz')
      setSubmitting(false)
      return
    }

    if (!kartBilgileri.cvv || kartBilgileri.cvv.length !== 3) {
      setError('CVV 3 haneli olmalıdır')
      setSubmitting(false)
      return
    }

    try {
      await new Promise(resolve => setTimeout(resolve, 2000))

      let currentUserId: string | null = null

      if (registerData) {
        if (registerData.sifre !== registerData.sifreTekrar) {
          throw new Error('Şifreler eşleşmiyor')
        }
        if (registerData.sifre.length < 6) {
          throw new Error('Şifre en az 6 karakter olmalıdır')
        }

        const registerResponse = await fetch('/api/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: registerData.email,
            password: registerData.sifre,
            ad: registerData.ad,
            soyad: registerData.soyad,
            paket_id: paketId,
          }),
        })

        const registerResult = await registerResponse.json()

        if (!registerResponse.ok) {
          if (registerResult.error?.includes('zaten kayıtlı') || registerResult.error?.includes('already registered')) {
            throw new Error('Bu e-posta adresi zaten kayıtlı. Lütfen giriş yapın.')
          }
          throw new Error(registerResult.error || 'Kayıt başarısız')
        }

        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: registerData.email,
          password: registerData.sifre,
        })

        if (authError || !authData.user) {
          throw new Error('Kayıt başarılı ancak oturum açılamadı. Lütfen giriş yapın.')
        }

        currentUserId = authData.user.id
      } else {
        if (!user) {
          throw new Error('Kullanıcı bulunamadı')
        }
        currentUserId = user.id
      }

      if (odemeTipi === 'paket' && paketId && currentUserId) {
        const paketResponse = await fetch('/api/paketler')
        const paketResult = await paketResponse.json()
        
        if (!paketResponse.ok) {
          throw new Error(paketResult.error || 'Paket bilgileri yüklenemedi')
        }
        
        const paketData = paketResult.paketler?.find((p: any) => p.id === paketId)
        
        if (!paketData) {
          throw new Error('Paket bulunamadı')
        }

        const baslangicTarihi = new Date().toISOString().split('T')[0]
        const bitisTarihi = new Date()
        bitisTarihi.setDate(bitisTarihi.getDate() + paketData.gecerlilik_suresi_gun)
        const bitisTarihiStr = bitisTarihi.toISOString().split('T')[0]
        const finalFiyat = paketData.fiyat - (paketData.fiyat * (paketData.indirim_yuzdesi || 0) / 100)

        const { error: insertError } = await supabase
          .from('uye_paketleri')
          .insert({
            uye_id: currentUserId,
            paket_id: paketId,
            kalan_ders: paketData.ders_sayisi,
            toplam_ders: paketData.ders_sayisi,
            baslangic_tarihi: baslangicTarihi,
            bitis_tarihi: bitisTarihiStr,
            aktif: true,
          })

        if (insertError) {
          throw insertError
        }

        // Paket adını temizle - eğer zaten "Paketi" ile bitiyorsa tekrar ekleme
        let paketAdi = paketData.ad || ''
        // Eğer paket adı zaten "Paketi" ile bitiyorsa, olduğu gibi kullan
        // Eğer bitmiyorsa, "Paketi" ekle
        if (paketAdi.trim() && !paketAdi.trim().endsWith('Paketi')) {
          paketAdi = `${paketAdi.trim()} Paketi`
        }

        const { error: gelirError } = await supabase
          .from('gelirler')
          .insert({
            uye_id: currentUserId,
            tutar: finalFiyat,
            tarih: baslangicTarihi,
            tur: 'Paket Satın Alma',
            aciklama: paketAdi,
          })

        if (gelirError) {
          console.error('Gelir kaydı oluşturma hatası:', gelirError)
        }
      } else if (odemeTipi === 'pt-seans' && ptSeansData && currentUserId) {
        let baslangic_saati: string | null = null
        let bitis_saati: string | null = null

        if (ptSeansData.tarih && ptSeansData.baslangic_saati) {
          const dateTimeString = `${ptSeansData.tarih}T${ptSeansData.baslangic_saati}:00`
          baslangic_saati = new Date(dateTimeString).toISOString()

          if (ptSeansData.bitis_saati) {
            const endDateTimeString = `${ptSeansData.tarih}T${ptSeansData.bitis_saati}:00`
            bitis_saati = new Date(endDateTimeString).toISOString()
          } else {
            const endDate = new Date(baslangic_saati)
            endDate.setHours(endDate.getHours() + 1)
            bitis_saati = endDate.toISOString()
          }
        }

        const { error: insertError } = await supabase
          .from('pt_seanslari')
          .insert({
            uye_id: currentUserId,
            pt_id: ptSeansData.pt_id,
            baslangic_saati: baslangic_saati,
            bitis_saati: bitis_saati,
            durum: 'rezerve',
            ucret: tutar,
          })

        if (insertError) {
          throw insertError
        }

        // NOT: Gelir kaydı seans onaylandığında PT panelinden eklenecek
        // Rezerve olduğunda gelir eklenmez
      }

      setOdemeBasarili(true)
    } catch (err: any) {
      console.error('Ödeme hatası:', err)
      setError(err.message || 'Ödeme işlemi sırasında bir hata oluştu')
      setSubmitting(false)
    }
  }

  const handleKartNumarasiChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\s/g, '')
    if (value.length > 16) value = value.slice(0, 16)
    const formatted = value.match(/.{1,4}/g)?.join(' ') || value
    setKartBilgileri({ ...kartBilgileri, kartNumarasi: formatted })
  }

  if (loading || loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-purple-600 border-r-transparent"></div>
          <p className="text-gray-300">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  if (error && !odemeBasarili) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="w-full max-w-md rounded-lg bg-gray-900 border border-gray-800 p-8 text-center">
          <div className="mb-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-900/20">
              <svg className="h-6 w-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          </div>
          <p className="text-red-400 mb-6">{error}</p>
          <button
            onClick={() => {
              if (registerData) {
                router.push('/login')
              } else {
                router.push('/uye')
              }
            }}
            className="w-full rounded-md bg-purple-600 px-4 py-2 text-white hover:bg-purple-700 transition-colors"
          >
            Geri Dön
          </button>
        </div>
      </div>
    )
  }

  if (odemeBasarili) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="w-full max-w-md rounded-lg bg-gray-900 border border-gray-800 p-8 shadow-lg text-center">
          {registerData && (
            <div className="mb-4 p-4 bg-green-900/20 border border-green-800 rounded-lg">
              <p className="text-green-400 text-sm">Kayıt işleminiz başarıyla tamamlandı!</p>
            </div>
          )}
          <div className="mb-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-900/20">
              <svg className="h-8 w-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
          <h2 className="mb-2 text-2xl font-bold text-white">Ödeme Başarıyla Tamamlandı!</h2>
          <p className="mb-6 text-gray-400">
            {odemeTipi === 'paket' ? 'Paketiniz hesabınıza eklendi.' : 'PT seansınız rezerve edildi.'}
          </p>
          <button
            onClick={() => router.push('/uye')}
            className="w-full rounded-md bg-purple-600 px-4 py-2 text-white hover:bg-purple-700 transition-colors"
          >
            Ana Sayfaya Dön
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-white mb-2">Güvenli Ödeme</h1>
          <p className="text-gray-400">{odemeBaslik}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Sol Taraf - Ödeme Özeti */}
          <div className="space-y-6">
            <div className="rounded-lg bg-gray-900 border border-gray-800 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Ödeme Özeti</h2>
              <div className="space-y-3">
                <div className="flex justify-between text-gray-300">
                  <span>Ürün</span>
                  <span className="text-white font-medium">{odemeBaslik}</span>
                </div>
                <div className="border-t border-gray-800 pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-medium text-gray-300">Toplam</span>
                    <span className="text-3xl font-bold text-purple-400">
                      {tutar.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-gray-900 border border-gray-800 p-6">
              <div className="flex items-center gap-3 text-gray-400 text-sm">
                <svg className="h-5 w-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>256-bit SSL şifreleme ile güvenli ödeme</span>
              </div>
            </div>
          </div>

          {/* Sağ Taraf - Kart Formu */}
          <div className="rounded-lg bg-gray-900 border border-gray-800 p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Kart Bilgileri</h2>

            {/* Kredi Kartı Görseli */}
            <div className="mb-6 relative">
              <div className={`h-48 rounded-xl p-6 shadow-2xl transition-all duration-300 ${
                kartTipi === 'visa' ? 'bg-gradient-to-br from-blue-600 to-blue-800' :
                kartTipi === 'mastercard' ? 'bg-gradient-to-br from-orange-500 to-red-600' :
                kartTipi === 'amex' ? 'bg-gradient-to-br from-green-600 to-blue-700' :
                'bg-gradient-to-br from-gray-700 to-gray-900'
              }`}>
                <div className="flex justify-between items-start mb-8">
                  <div className="text-white text-2xl font-bold">CARD</div>
                  {kartTipi === 'visa' && (
                    <div className="text-white text-3xl font-bold">VISA</div>
                  )}
                  {kartTipi === 'mastercard' && (
                    <div className="text-white text-xl font-bold">MC</div>
                  )}
                  {kartTipi === 'amex' && (
                    <div className="text-white text-xl font-bold">AMEX</div>
                  )}
                </div>
                <div className="mb-4">
                  <div className="text-white text-2xl font-mono tracking-wider">
                    {kartBilgileri.kartNumarasi || '•••• •••• •••• ••••'}
                  </div>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-gray-300 text-xs mb-1">KART SAHİBİ</div>
                    <div className="text-white text-sm font-semibold uppercase">
                      {kartBilgileri.kartSahibi || 'AD SOYAD'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-gray-300 text-xs mb-1">SON KULLANIM</div>
                    <div className="text-white text-sm font-semibold">
                      {kartBilgileri.sonKullanimAy || 'MM'}/{kartBilgileri.sonKullanimYil || 'YY'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleOdeme} className="space-y-4">
              <div>
                <label htmlFor="kartNumarasi" className="block text-sm font-medium text-gray-300 mb-2">
                  Kart Numarası
                </label>
                <input
                  type="text"
                  id="kartNumarasi"
                  required
                  value={kartBilgileri.kartNumarasi}
                  onChange={handleKartNumarasiChange}
                  placeholder="1234 5678 9012 3456"
                  maxLength={19}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                />
              </div>

              <div>
                <label htmlFor="kartSahibi" className="block text-sm font-medium text-gray-300 mb-2">
                  Kart Sahibi
                </label>
                <input
                  type="text"
                  id="kartSahibi"
                  required
                  value={kartBilgileri.kartSahibi}
                  onChange={(e) => setKartBilgileri({ ...kartBilgileri, kartSahibi: e.target.value.toUpperCase() })}
                  placeholder="AD SOYAD"
                  className="w-full rounded-md border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label htmlFor="sonKullanim" className="block text-sm font-medium text-gray-300 mb-2">
                    Son Kullanım Tarihi
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="sonKullanimAy"
                      required
                      value={kartBilgileri.sonKullanimAy}
                      onChange={(e) => {
                        let value = e.target.value.replace(/\D/g, '')
                        if (value.length > 2) value = value.slice(0, 2)
                        if (value && parseInt(value) > 12) value = '12'
                        setKartBilgileri({ ...kartBilgileri, sonKullanimAy: value })
                      }}
                      placeholder="MM"
                      maxLength={2}
                      className="w-full rounded-md border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                    />
                    <span className="self-end pb-3 text-gray-400 text-xl">/</span>
                    <input
                      type="text"
                      id="sonKullanimYil"
                      required
                      value={kartBilgileri.sonKullanimYil}
                      onChange={(e) => {
                        let value = e.target.value.replace(/\D/g, '')
                        if (value.length > 2) value = value.slice(0, 2)
                        setKartBilgileri({ ...kartBilgileri, sonKullanimYil: value })
                      }}
                      placeholder="YY"
                      maxLength={2}
                      className="w-full rounded-md border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cvv" className="block text-sm font-medium text-gray-300 mb-2">
                    CVV
                  </label>
                  <input
                    type="text"
                    id="cvv"
                    required
                    value={kartBilgileri.cvv}
                    onChange={(e) => {
                      let value = e.target.value.replace(/\D/g, '')
                      if (value.length > 3) value = value.slice(0, 3)
                      setKartBilgileri({ ...kartBilgileri, cvv: value })
                    }}
                    placeholder="123"
                    maxLength={3}
                    className="w-full rounded-md border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-md bg-red-900/20 border border-red-800 p-3">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    if (registerData) {
                      router.push('/login')
                    } else {
                      router.push('/uye')
                    }
                  }}
                  className="flex-1 rounded-md border border-gray-700 bg-gray-800 px-4 py-3 text-sm font-medium text-gray-300 hover:bg-gray-700 transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-3 text-sm font-medium text-white hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {submitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                      İşleniyor...
                    </span>
                  ) : (
                    'Ödemeyi Tamamla'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
