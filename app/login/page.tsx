'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient'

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

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  
  // Tab yönetimi
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login')
  
  // Üye Ol state'leri
  const [registerEmail, setRegisterEmail] = useState('')
  const [paketler, setPaketler] = useState<Paket[]>([])
  const [selectedPaket, setSelectedPaket] = useState<Paket | null>(null)
  const [registerStep, setRegisterStep] = useState<'email' | 'package' | 'form'>('email')
  const [registerForm, setRegisterForm] = useState({
    ad: '',
    soyad: '',
    sifre: '',
    sifreTekrar: ''
  })
  const [registerError, setRegisterError] = useState<string | null>(null)
  const [registerLoading, setRegisterLoading] = useState(false)
  const [loadingPackages, setLoadingPackages] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  
  const router = useRouter()

  useEffect(() => {
    // Supabase yapılandırmasını kontrol et
    if (!isSupabaseConfigured()) {
      setError('Supabase yapılandırması eksik. Lütfen .env.local dosyasını kontrol edin.')
      return
    }
    
    // Supabase bağlantısını test et
    const testConnection = async () => {
      try {
        const { error } = await supabase.from('uyeler').select('count').limit(1)
        if (error) {
          console.error('Supabase connection error:', error)
          setError(`Bağlantı hatası: ${error.message}`)
        }
      } catch (err: any) {
        console.error('Connection test failed:', err)
        setError(`Bağlantı testi başarısız: ${err.message}`)
      }
    }
    
    testConnection()
  }, [])

  // Scroll pozisyonunu takip et (landing ile aynı navbar davranışı)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (!isSupabaseConfigured()) {
      setError('Supabase yapılandırması eksik. Lütfen .env.local dosyasını oluşturun ve Supabase bilgilerini ekleyin.')
      setLoading(false)
      return
    }

    try {
      console.log('🔐 Login attempt for:', email)
      
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        console.error('❌ Auth error:', authError)
        setError(authError.message || 'Giriş başarısız. Email ve şifrenizi kontrol edin.')
        setLoading(false)
        return
      }

      if (!authData.user) {
        console.error('❌ No user data returned')
        setError('Giriş başarısız')
        setLoading(false)
        return
      }

      console.log('✅ Auth successful, user ID:', authData.user.id)

      const { data: uyeData, error: uyeError } = await supabase
        .from('uyeler')
        .select('rol')
        .eq('id', authData.user.id)
        .single()

      if (uyeError) {
        console.error('❌ Uye query error:', uyeError)
        setError(`Kullanıcı bilgisi alınamadı: ${uyeError.message}. Lütfen Supabase'de 'uyeler' tablosunu kontrol edin.`)
        setLoading(false)
        return
      }

      if (!uyeData) {
        console.error('❌ No uye data found for user:', authData.user.id)
        setError('Kullanıcı bilgisi bulunamadı. Lütfen Supabase\'de uyeler tablosuna kaydınızın eklendiğinden emin olun.')
        setLoading(false)
        return
      }

      console.log('✅ User role found:', uyeData.rol)

      const rol = uyeData.rol
      if (rol === 'admin') {
        router.push('/admin')
      } else if (rol === 'pt') {
        router.push('/pt')
      } else if (rol === 'uye') {
        router.push('/uye')
      } else {
        setError('Geçersiz kullanıcı rolü')
        setLoading(false)
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('Bir hata oluştu. Lütfen tekrar deneyin.')
      setLoading(false)
    }
  }

  // Paketleri çek
  const fetchPackages = async () => {
    if (registerEmail.trim() === '') {
      setRegisterError('Lütfen e-posta adresinizi girin')
      return
    }
    
    setLoadingPackages(true)
    setRegisterError(null)
    
    try {
      // API route üzerinden paketleri çek (RLS bypass)
      const response = await fetch('/api/paketler')
      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(result.error || 'Paketler yüklenirken bir hata oluştu')
      }
      
      setPaketler(result.paketler || [])
      setRegisterStep('package')
    } catch (err: any) {
      console.error('Paketler yüklenirken hata:', err)
      setRegisterError(err.message || 'Paketler yüklenirken bir hata oluştu')
    } finally {
      setLoadingPackages(false)
    }
  }

  // Paket seçildikten sonra ödeme ekranına yönlendir
  const handlePaketSec = (paket: Paket) => {
    setSelectedPaket(paket)
    // Ödeme ekranına yönlendir - kayıt bilgilerini query parametreleri ile gönder
    const registerData = {
      email: registerEmail,
      ad: registerForm.ad,
      soyad: registerForm.soyad,
      sifre: registerForm.sifre,
      sifreTekrar: registerForm.sifreTekrar,
    }
    const encodedData = encodeURIComponent(JSON.stringify(registerData))
    router.push(`/odeme?tip=paket&id=${paket.id}&registerData=${encodedData}`)
  }

  // Tab değiştirildiğinde state'leri sıfırla
  const handleTabChange = (tab: 'login' | 'register') => {
    setActiveTab(tab)
    setError(null)
    setRegisterError(null)
    if (tab === 'register') {
      setRegisterStep('email')
      setSelectedPaket(null)
      setRegisterEmail('')
      setRegisterForm({ ad: '', soyad: '', sifre: '', sifreTekrar: '' })
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Arka Plan Görseli */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: 'url(/gym-background.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      {/* Koyu Overlay */}
      <div className="absolute inset-0 z-0 bg-black/50"></div>
      
      {/* Üst Navigasyon Bar (Landing ile aynı görünüm) */}
      <nav 
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300" 
        style={{ 
          background: isScrolled 
            ? 'rgba(255, 255, 255, 0.95)' 
            : 'transparent',
          backdropFilter: isScrolled ? 'blur(10px)' : 'none',
          boxShadow: isScrolled ? '0 2px 10px rgba(0, 0, 0, 0.1)' : 'none',
        }}
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* FITFLOW Logo - Sol Üst */}
            <div className="flex items-center">
              <h1 
                className="text-4xl font-extrabold uppercase tracking-tight cursor-pointer transition-all duration-300 hover:scale-105 italic"
                style={{ 
                  fontFamily: 'var(--font-poppins), "Poppins", sans-serif',
                  letterSpacing: '-0.02em',
                  fontWeight: 900,
                  lineHeight: '1.2',
                  fontStyle: 'italic',
                  display: 'flex',
                  alignItems: 'baseline'
                }}
              >
                <span 
                  style={{ 
                    color: isScrolled ? '#000000' : '#ffffff',
                    display: 'inline-block',
                    marginRight: '-2px',
                    fontWeight: 900,
                    letterSpacing: '-0.05em',
                    textTransform: 'uppercase',
                    verticalAlign: 'baseline',
                    textShadow: isScrolled 
                      ? 'none'
                      : '2px 2px 4px rgba(0,0,0,0.8), 0px 0px 8px rgba(0,0,0,0.6)'
                  }}
                >
                  FIT
                </span>
                <span 
                  style={{ 
                    color: '#9b5cff',
                    display: 'inline-block',
                    marginLeft: '-2px',
                    fontWeight: 700,
                    letterSpacing: '-0.05em',
                    textTransform: 'uppercase',
                    verticalAlign: 'baseline',
                    textShadow: isScrolled
                      ? '0 0 8px rgba(155, 92, 255, 0.5)'
                      : '0 0 10px rgba(155, 92, 255, 0.8), 0 0 20px rgba(155, 92, 255, 0.6), 2px 2px 4px rgba(0,0,0,0.8)'
                  }}
                >
                  FLOW
                </span>
              </h1>
            </div>

            {/* Navigasyon Linkleri - Orta (Mobilde gizli) */}
            <div className="hidden lg:flex lg:items-center lg:space-x-6 xl:space-x-8">
              <a 
                href="/#hakkimizda" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                HAKKIMIZDA
              </a>
              <a 
                href="/#multisports" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                MULTISPORTS
              </a>
              <a 
                href="/#derslerimizden" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                DERSLERİMİZDEN
              </a>
              <a 
                href="/#egitimlerimiz" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                EĞİTİMLERİMİZ
              </a>
              <a 
                href="/#fit-yemek" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                FIT YEMEK
              </a>
              <a 
                href="/#iletisim" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                İLETİŞİM
              </a>
              <a 
                href="/#antrenorler" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                ANTRENÖRLER
              </a>
            </div>

            {/* GİRİŞ Butonu - Sağ */}
            <div className="flex items-center">
              <button
                onClick={() => router.push('/login')}
                className={`rounded-lg px-6 py-2.5 text-sm font-semibold text-white transition-all duration-200 ${
                  isScrolled 
                    ? 'bg-indigo-600 hover:bg-indigo-700 shadow-md' 
                    : 'bg-purple-700/80 backdrop-blur-sm hover:bg-purple-600/80 shadow-lg'
                }`}
              >
                GİRİŞ
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Ana İçerik - Tek Panel */}
      <div className="relative z-10 flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm mx-auto">
          <div className="rounded-xl bg-black p-6 shadow-2xl border border-gray-900">
            {/* Logo */}
            <div className="mb-5 flex flex-col items-center">
              <div className="mb-4 flex h-40 w-40 items-center justify-center">
                <img 
                  src="/atlantis-logo.png" 
                  alt="Atlantis Logo" 
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
              </div>
            </div>
            
            {/* Tab Butonları */}
            <div className="mb-6 flex gap-2 border-b border-gray-700">
              <button
                onClick={() => handleTabChange('login')}
                className={`flex-1 py-3 text-center font-semibold transition-colors ${
                  activeTab === 'login' 
                    ? 'text-white border-b-2 border-white' 
                    : 'text-gray-400 hover:text-gray-300'
                }`}
              >
                GİRİŞ
              </button>
              <button
                onClick={() => handleTabChange('register')}
                className={`flex-1 py-3 text-center font-semibold transition-colors ${
                  activeTab === 'register' 
                    ? 'text-white border-b-2 border-white' 
                    : 'text-gray-400 hover:text-gray-300'
                }`}
              >
                ÜYE OL
              </button>
            </div>

            {/* Giriş Formu */}
            {activeTab === 'login' && (
              <form className="space-y-4" onSubmit={handleLogin}>
            <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1.5">
                    Kullanıcı Adı
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                    className="block w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                    placeholder="Email adresinizi girin"
              />
            </div>

            <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-1.5">
                Şifre
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                    className="block w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                    placeholder="Şifrenizi girin"
              />
          </div>

          {error && (
                  <div className="rounded-md bg-red-900/50 border border-red-700 p-2.5">
                    <p className="text-xs text-red-200">{error}</p>
            </div>
          )}

                <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
                    className="w-full rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                  >
                    {loading ? 'Giriş yapılıyor...' : 'GİRİŞ YAP'}
                  </button>
                </div>
              </form>
            )}

            {/* Üye Ol Formu */}
            {activeTab === 'register' && (
              <div>
                {registerStep === 'email' && (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="registerEmail" className="block text-sm font-medium text-gray-300 mb-1.5">
                        E-posta
                      </label>
                      <input
                        id="registerEmail"
                        type="email"
                        required
                        value={registerEmail}
                        onChange={(e) => setRegisterEmail(e.target.value)}
                        className="block w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                        placeholder="E-posta adresinizi girin"
                      />
                    </div>
                    
                    {registerError && (
                      <div className="rounded-md bg-red-900/50 border border-red-700 p-2.5">
                        <p className="text-xs text-red-200">{registerError}</p>
                      </div>
                    )}
                    
                    <button
                      onClick={fetchPackages}
                      disabled={loadingPackages}
                      className="w-full rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-white disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                    >
                      {loadingPackages ? 'Paketler yükleniyor...' : 'Paketleri Görüntüle'}
                    </button>
                  </div>
                )}

                {registerStep === 'package' && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-300 mb-4">E-posta: {registerEmail}</p>
                      <h3 className="text-lg font-semibold text-white mb-4">Paket Seçin</h3>
                      
                      {loadingPackages ? (
                        <div className="text-center py-8">
                          <p className="text-gray-400">Paketler yükleniyor...</p>
                        </div>
                      ) : paketler.length === 0 ? (
                        <div className="text-center py-8">
                          <p className="text-gray-400 mb-4">Henüz aktif paket bulunmamaktadır.</p>
                          <button
                            onClick={() => setRegisterStep('email')}
                            className="rounded-md bg-gray-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-600 transition-colors"
                          >
                            Geri Dön
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                          {paketler.map((paket: Paket) => {
                            const indirimliFiyat = paket.indirim_yuzdesi 
                              ? paket.fiyat - (paket.fiyat * paket.indirim_yuzdesi / 100)
                              : paket.fiyat
                            
                            return (
                            <button
                              key={paket.id}
                              onClick={() => {
                                setSelectedPaket(paket)
                                setRegisterStep('form')
                              }}
                              type="button"
                              className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                                selectedPaket?.id === paket.id
                                  ? 'border-purple-500 bg-purple-900/20'
                                  : 'border-gray-700 bg-gray-900 hover:border-purple-500 hover:bg-gray-800'
                              }`}
                            >
                                <div className="flex justify-between items-start">
                                  <div>
                                    <h4 className="font-semibold text-white">{paket.ad}</h4>
                                    <p className="text-sm text-gray-400 mt-1">
                                      {paket.ders_sayisi} ders
                                    </p>
                                    {paket.aciklama && (
                                      <p className="text-xs text-gray-500 mt-1">{paket.aciklama}</p>
                                    )}
                                  </div>
                                  <div className="text-right">
                                    <p className="font-bold text-white">
                                      {indirimliFiyat.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                                    </p>
                                    {paket.indirim_yuzdesi && paket.indirim_yuzdesi > 0 && (
                                      <div>
                                        <p className="text-xs text-gray-400 line-through">
                                          {paket.fiyat.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                                        </p>
                                        <p className="text-xs text-green-400 mt-1">
                                          %{paket.indirim_yuzdesi} indirim
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                    
                    {paketler.length > 0 && (
                      <button
                        onClick={() => setRegisterStep('email')}
                        className="w-full rounded-md bg-gray-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-600 transition-colors"
                      >
                        Geri
                      </button>
                    )}
                  </div>
                )}

                {registerStep === 'form' && selectedPaket && (
                  <div className="space-y-4">
                    <div className="p-3 bg-gray-800 rounded-lg mb-4">
                      <p className="text-sm text-gray-300">Seçili Paket: <span className="text-white font-semibold">{selectedPaket.ad}</span></p>
                      <p className="text-xs text-gray-400 mt-1">
                        {selectedPaket.ders_sayisi} ders - {
                          (selectedPaket.fiyat - (selectedPaket.fiyat * ((selectedPaket.indirim_yuzdesi || 0) / 100))).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                        } ₺
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Ad</label>
                      <input
                        type="text"
                        required
                        value={registerForm.ad}
                        onChange={(e) => setRegisterForm({ ...registerForm, ad: e.target.value })}
                        className="block w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                        placeholder="Adınızı girin"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Soyad</label>
                      <input
                        type="text"
                        required
                        value={registerForm.soyad}
                        onChange={(e) => setRegisterForm({ ...registerForm, soyad: e.target.value })}
                        className="block w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                        placeholder="Soyadınızı girin"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Şifre</label>
                      <input
                        type="password"
                        required
                        value={registerForm.sifre}
                        onChange={(e) => setRegisterForm({ ...registerForm, sifre: e.target.value })}
                        className="block w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                        placeholder="Şifrenizi girin (min. 6 karakter)"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Şifre Tekrar</label>
                      <input
                        type="password"
                        required
                        value={registerForm.sifreTekrar}
                        onChange={(e) => setRegisterForm({ ...registerForm, sifreTekrar: e.target.value })}
                        className="block w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                        placeholder="Şifrenizi tekrar girin"
                      />
                    </div>
                    
                    {registerError && (
                      <div className="rounded-md bg-red-900/50 border border-red-700 p-2.5">
                        <p className="text-xs text-red-200">{registerError}</p>
                      </div>
                    )}
                    
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setRegisterStep('package')}
                        className="flex-1 rounded-md bg-gray-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-600 transition-colors"
                      >
                        Geri
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          // Form validasyonu
                          if (!registerForm.ad || !registerForm.soyad) {
                            setRegisterError('Lütfen ad ve soyad giriniz')
                            return
                          }
                          if (registerForm.sifre !== registerForm.sifreTekrar) {
                            setRegisterError('Şifreler eşleşmiyor')
                            return
                          }
                          if (registerForm.sifre.length < 6) {
                            setRegisterError('Şifre en az 6 karakter olmalıdır')
                            return
                          }
                          // Ödeme ekranına yönlendir
                          handlePaketSec(selectedPaket)
                        }}
                        className="flex-1 rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-white transition-colors"
                      >
                        Ödemeye Geç
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
