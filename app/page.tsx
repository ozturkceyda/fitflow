'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

type Message = {
  id: string
  text: string
  sender: 'bot' | 'user'
  type?: 'text' | 'input' | 'options'
  options?: string[]
  userName?: string
}

// İstatistikler Bölümü Komponenti
function StatsSection() {
  const [stats, setStats] = useState({ uyeSayisi: 0, antrenorSayisi: 0, dersSayisi: 0, paketSayisi: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // API route üzerinden istatistikleri çek (RLS bypass için)
        const response = await fetch('/api/stats')
        const result = await response.json()

        if (result.success) {
          setStats({
            uyeSayisi: result.stats.uyeSayisi || 0,
            antrenorSayisi: result.stats.antrenorSayisi || 0,
            dersSayisi: result.stats.dersSayisi || 0,
            paketSayisi: result.stats.paketSayisi || 0
          })
        } else {
          console.error('Stats API hatası:', result.error)
          // Hata durumunda fallback: direkt Supabase'den dene
          const [uyelerRes, antrenorlerRes, grupOturumlarRes, paketlerRes] = await Promise.all([
            supabase.from('uyeler').select('id, rol').eq('rol', 'uye'),
            supabase.from('uyeler').select('id, rol').eq('rol', 'pt'),
            supabase.from('ders_oturumlari').select('id'),
            supabase.from('grup_ders_paketleri').select('id, aktif').eq('aktif', true)
          ])

          setStats({
            uyeSayisi: uyelerRes.data?.length || 0,
            antrenorSayisi: antrenorlerRes.data?.length || 0,
            dersSayisi: grupOturumlarRes.data?.length || 0,
            paketSayisi: paketlerRes.data?.length || 0
          })
        }
      } catch (error) {
        console.error('İstatistikler yüklenirken hata:', error)
        // Hata durumunda fallback
        try {
          const [uyelerRes, antrenorlerRes, grupOturumlarRes, paketlerRes] = await Promise.all([
            supabase.from('uyeler').select('id, rol').eq('rol', 'uye'),
            supabase.from('uyeler').select('id, rol').eq('rol', 'pt'),
            supabase.from('ders_oturumlari').select('id'),
            supabase.from('grup_ders_paketleri').select('id, aktif').eq('aktif', true)
          ])

          setStats({
            uyeSayisi: uyelerRes.data?.length || 0,
            antrenorSayisi: antrenorlerRes.data?.length || 0,
            dersSayisi: grupOturumlarRes.data?.length || 0,
            paketSayisi: paketlerRes.data?.length || 0
          })
        } catch (fallbackError) {
          console.error('Fallback fetch hatası:', fallbackError)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  const statsData = [
    { label: 'Aktif Üye', value: stats.uyeSayisi, icon: '👥' },
    { label: 'Uzman Antrenör', value: stats.antrenorSayisi, icon: '💪' },
    { label: 'Grup Dersi', value: stats.dersSayisi, icon: '🏋️' },
    { label: 'Paket Seçeneği', value: stats.paketSayisi, icon: '📦' }
  ]

  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
        {statsData.map((stat, index) => (
          <div
            key={index}
            className="text-center p-6 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl shadow-md hover:shadow-lg transition-shadow"
          >
            <div className="text-4xl mb-3">{stat.icon}</div>
            <div className="text-4xl font-bold text-indigo-600 mb-2">
              {loading ? '...' : stat.value}
            </div>
            <div className="text-gray-600 font-medium">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Özellikler Bölümü Komponenti
function FeaturesSection() {
  const features = [
    {
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: 'KİŞİYE ÖZEL ANTRENMANLAR',
      description: 'Size özel hazırlanmış antrenman programları ile hedeflerinize ulaşın.'
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      title: 'TAKIM RUHU',
      description: 'Grup derslerinde birlikte çalışarak motivasyonunuzu artırın.'
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      title: 'MODERN EKİPMANLAR',
      description: 'En son teknoloji ekipmanlarla güvenli ve etkili antrenman yapın.'
    }
  ]

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl lg:text-4xl font-bold text-center text-gray-900 mb-12">
        Neden Atlantis Gym?
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {features.map((feature, index) => (
          <div
            key={index}
            className="text-center p-8 bg-white rounded-xl shadow-md hover:shadow-xl transition-all transform hover:-translate-y-2"
          >
            <div className="text-indigo-600 mb-4 flex justify-center">
              {feature.icon}
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
            <p className="text-gray-600">{feature.description}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// Footer Bölümü Komponenti
function FooterSection({ router }: { router: any }) {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        <div>
          <h3 className="text-xl font-bold mb-4">FITFLOW</h3>
          <p className="text-gray-400">
            Atlantis'te Her Antrenman Bir Keşif. Modern ekipmanlar ve uzman antrenörlerle hedeflerinize ulaşın.
          </p>
        </div>
        <div>
          <h3 className="text-xl font-bold mb-4">Hızlı Linkler</h3>
          <ul className="space-y-2 text-gray-400">
            <li><a href="#hakkimizda" className="hover:text-white transition-colors">Hakkımızda</a></li>
            <li><a href="#multisports" className="hover:text-white transition-colors">Multisports</a></li>
            <li><a href="#derslerimizden" className="hover:text-white transition-colors">Derslerimizden</a></li>
            <li><a href="#egitimlerimiz" className="hover:text-white transition-colors">Eğitimlerimiz</a></li>
            <li><a href="#fit-yemek" className="hover:text-white transition-colors">Fit Yemek</a></li>
            <li><a href="#iletisim" className="hover:text-white transition-colors">İletişim</a></li>
            <li><a href="#antrenorler" className="hover:text-white transition-colors">Antrenörler</a></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xl font-bold mb-4">İletişim</h3>
          <ul className="space-y-2 text-gray-400">
            <li>📧 feriha@admin.com</li>
            <li>📞 +90 554 379 05 80</li>
            <li>📍 İzmir, Türkiye</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
        <p>&copy; {new Date().getFullYear()} Atlantis Gym - Tüm hakları saklıdır.</p>
      </div>
    </div>
  )
}

export default function Home() {
  const router = useRouter()
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Merhaba! Görüşmeye başlamak için adın ve soyadını rica edebilir miyim?",
      sender: 'bot',
      type: 'input'
    }
  ])
  const [userName, setUserName] = useState('')
  const [currentInput, setCurrentInput] = useState('')
  const [conversationStep, setConversationStep] = useState<'name' | 'main' | 'options'>('name')
  const [playingVideo, setPlayingVideo] = useState<number | null>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const [videosAutoPlay, setVideosAutoPlay] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const derslerimizdenSectionRef = useRef<HTMLElement>(null)
  const videoRefs = useRef<{ [key: number]: HTMLVideoElement | null }>({})

  // Scroll pozisyonunu takip et
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Derslerimizden bölümü görünürlüğünü takip et ve videoları otomatik oynat
  useEffect(() => {
    const section = derslerimizdenSectionRef.current
    if (!section) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVideosAutoPlay(true)
            // Tüm videoları oynat
            Object.values(videoRefs.current).forEach((video) => {
              if (video) {
                video.play().catch((error) => {
                  console.log('Video otomatik oynatılamadı:', error)
                })
              }
            })
          } else {
            setVideosAutoPlay(false)
            // Tüm videoları durdur
            Object.values(videoRefs.current).forEach((video) => {
              if (video) {
                video.pause()
              }
            })
          }
        })
      },
      {
        threshold: 0.3, // Bölümün %30'u göründüğünde tetikle
      }
    )

    observer.observe(section)

    return () => {
      observer.disconnect()
    }
  }, [])

  // Mesajlar değiştiğinde scroll yap
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Ana seçenekleri oluştur
  const getMainOptions = (name: string) => [
    "Üyelik fiyatlarını öğrenmek istiyorum",
    "Antrenörler hakkında bilgi almak istiyorum",
    "Salonunuzun çalışma saatleri nedir?",
    "Grup dersleri hakkında bilgi almak istiyorum",
    "Ücretsiz deneme dersi var mı?",
    "Kişisel antrenör desteği alabilir miyim?"
  ]

  // Supabase'den paketleri çek
  const fetchPaketler = async () => {
    try {
      const { data, error } = await supabase
        .from('grup_ders_paketleri')
        .select('*')
        .order('fiyat', { ascending: true })
      
      if (error) throw error
      return data || []
    } catch (err) {
      console.error('Paketler çekilirken hata:', err)
      return []
    }
  }

  // Supabase'den antrenörleri çek
  const fetchAntrenorler = async () => {
    try {
      const { data, error } = await supabase
        .from('uyeler')
        .select('id, ad_soyad')
        .eq('rol', 'pt')
        .order('ad_soyad')
      
      if (error) throw error
      return data || []
    } catch (err) {
      console.error('Antrenörler çekilirken hata:', err)
      return []
    }
  }

  // Supabase'den dersleri çek
  const fetchDersler = async () => {
    try {
      const { data, error } = await supabase
        .from('dersler')
        .select('id, ad, aciklama')
        .order('ad')
      
      if (error) throw error
      return data || []
    } catch (err) {
      console.error('Dersler çekilirken hata:', err)
      return []
    }
  }

  // Seçeneğe göre özel cevaplar - gerçek verilerle
  const getResponseForOption = async (option: string, name: string): Promise<string> => {
    switch (option) {
      case "Üyelik fiyatlarını öğrenmek istiyorum": {
        const paketler = await fetchPaketler()
        if (paketler.length === 0) {
          return `${name}, şu anda paket bilgileri yükleniyor. Lütfen ofisimizi arayarak veya ziyaret ederek detaylı bilgi alabilirsiniz.`
        }
        
        const paketListesi = paketler.map((p: any) => {
          const fiyat = p.fiyat || 0
          const indirim = p.indirim_yuzdesi || 0
          const indirimliFiyat = indirim > 0 ? fiyat - (fiyat * indirim / 100) : fiyat
          const dersSayisi = p.ders_sayisi || 0
          const paketAdi = p.ad || 'Paket'
          
          if (indirim > 0) {
            return `• ${paketAdi}: ${dersSayisi} ders - ${indirimliFiyat.toFixed(2)} TL (${indirim}% indirimli, normal fiyat: ${fiyat.toFixed(2)} TL)`
          }
          return `• ${paketAdi}: ${dersSayisi} ders - ${fiyat.toFixed(2)} TL`
        }).join('\n')
        
        return `${name}, üyelik paketlerimiz şu şekildedir:\n\n${paketListesi}\n\nSize en uygun paketi belirlemek için ofisimizi ziyaret edebilir veya iletişim numaramızdan bize ulaşabilirsiniz.`
      }
      
      case "Antrenörler hakkında bilgi almak istiyorum": {
        const antrenorler = await fetchAntrenorler()
        if (antrenorler.length === 0) {
          return `${name}, salonumuzda alanında uzman ve sertifikalı antrenörlerimiz bulunmaktadır. Antrenörlerimiz hakkında detaylı bilgi için "ANTRENÖRLER" bölümünü inceleyebilir veya bize direkt ulaşabilirsiniz.`
        }
        
        const antrenorListesi = antrenorler.map((a: any) => a.ad_soyad || 'Antrenör').filter(Boolean).join(', ')
        return `${name}, salonumuzda ${antrenorler.length} adet alanında uzman ve sertifikalı antrenörümüz bulunmaktadır:\n\n${antrenorListesi}\n\nAntrenörlerimiz hakkında daha detaylı bilgi için "ANTRENÖRLER" bölümünü inceleyebilir veya bizimle iletişime geçebilirsiniz.`
      }
      
      case "Salonunuzun çalışma saatleri nedir?": {
        return `${name}, salonumuz hafta içi 06:00 - 23:00, hafta sonu ise 08:00 - 21:00 saatleri arasında hizmet vermektedir.`
      }
      
      case "Grup dersleri hakkında bilgi almak istiyorum": {
        const dersler = await fetchDersler()
        if (dersler.length === 0) {
          return `${name}, çeşitli grup derslerimiz bulunmaktadır. Grup dersleri için "EĞİTİMLERİMİZ" bölümünden detaylı bilgi alabilirsiniz.`
        }
        
        const dersListesi = dersler.map((d: any) => d.ad || 'Ders').filter(Boolean).join(', ')
        return `${name}, salonumuzda ${dersler.length} farklı grup dersimiz bulunmaktadır:\n\n• ${dersListesi.replace(/, /g, '\n• ')}\n\nHer ders için detaylı bilgi ve rezervasyon için "EĞİTİMLERİMİZ" bölümünü inceleyebilir veya bizimle iletişime geçebilirsiniz.`
      }
      
      case "Ücretsiz deneme dersi var mı?": {
        return `${name}, evet! Yeni üyelerimiz için ücretsiz bir deneme dersi imkanı sunuyoruz. Deneme dersimizi deneyimlemek için randevu alabilirsiniz. Size uygun bir tarih belirlemek için bizimle iletişime geçebilirsiniz.`
      }
      
      case "Kişisel antrenör desteği alabilir miyim?": {
        const antrenorler = await fetchAntrenorler()
        const antrenorSayisi = antrenorler.length > 0 ? antrenorler.length : 'uzman'
        return `${name}, tabii ki! Kişisel antrenör desteği için PT (Personal Trainer) hizmetimiz bulunmaktadır. Salonumuzda ${antrenorSayisi} ${typeof antrenorSayisi === 'number' ? 'adet' : ''} antrenörümüz size özel antrenman programı oluşturur ve birebir antrenör desteği sağlar. Detaylı bilgi ve randevu için bizimle iletişime geçebilirsiniz.`
      }
      
      default:
        return `${name}, size nasıl yardımcı olabilirim?`
    }
  }

  // Ad soyad gönderme
  const handleNameSubmit = () => {
    if (!currentInput.trim()) return
    
    const name = currentInput.trim()
    setUserName(name)
    
    // Kullanıcı mesajını ekle
    const userMessage: Message = {
      id: Date.now().toString(),
      text: name,
      sender: 'user'
    }
    
    setMessages(prev => [...prev, userMessage])
    setCurrentInput('')
    setConversationStep('main')
    
    // Bot cevabı ve seçenekler
    setTimeout(() => {
      const botResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: `Merhaba ${name}! Size nasıl yardımcı olabilirim?`,
        sender: 'bot',
        type: 'options',
        options: getMainOptions(name),
        userName: name
      }
      setMessages(prev => [...prev, botResponse])
    }, 500)
  }

  // Seçeneğe tıklama
  const handleOptionClick = async (option: string) => {
    // Kullanıcı seçimini göster
    const userOption: Message = {
      id: Date.now().toString(),
      text: option,
      sender: 'user'
    }
    setMessages(prev => [...prev, userOption])
    
    // Yükleniyor mesajı
    const loadingMessageId = (Date.now() + 1).toString()
    const loadingMessage: Message = {
      id: loadingMessageId,
      text: 'Bilgileri hazırlıyorum...',
      sender: 'bot',
      userName: userName
    }
    setMessages(prev => [...prev, loadingMessage])
    
    // Bot cevabı - gerçek verilerle
    try {
      const responseText = await getResponseForOption(option, userName)
      
      // Loading mesajını kaldır ve gerçek cevabı ekle
      setMessages(prev => prev.map(msg => 
        msg.id === loadingMessageId 
          ? { ...msg, text: responseText }
          : msg
      ))
      
      // Yeni seçenekler göster
      setTimeout(() => {
        const optionsMessage: Message = {
          id: (Date.now() + 2).toString(),
          text: `${userName}, başka bir konuda yardımcı olabilir miyim?`,
          sender: 'bot',
          type: 'options',
          options: getMainOptions(userName),
          userName: userName
        }
        setMessages(prev => [...prev, optionsMessage])
      }, 800)
    } catch (error) {
      console.error('Cevap oluşturulurken hata:', error)
      // Hata durumunda loading mesajını güncelle
      setMessages(prev => prev.map(msg => 
        msg.id === loadingMessageId 
          ? { ...msg, text: `${userName}, üzgünüm, şu anda bilgileri yükleyemedim. Lütfen daha sonra tekrar deneyin veya bizimle direkt iletişime geçin.` }
          : msg
      ))
    }
  }

  // Chat'i sıfırla
  const resetChat = () => {
    setMessages([{
      id: '1',
      text: "Merhaba! Görüşmeye başlamak için adın ve soyadını rica edebilir miyim?",
      sender: 'bot',
      type: 'input'
    }])
    setUserName('')
    setConversationStep('name')
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Arka Plan Görseli - Mor Neon Koşucu */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: 'url(/ilk_ekran_1.jpg.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
          minHeight: '100vh',
          height: '100vh',
        }}
      />

      {/* Üst Navigasyon Bar */}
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
                href="#hakkimizda" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                HAKKIMIZDA
              </a>
              <a 
                href="#multisports" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                MULTISPORTS
              </a>
              <a 
                href="#derslerimizden" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                DERSLERİMİZDEN
              </a>
              <a 
                href="#egitimlerimiz" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                EĞİTİMLERİMİZ
              </a>
              <a 
                href="#fit-yemek" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                FIT YEMEK
              </a>
              <a 
                href="#iletisim" 
                className={`text-sm font-medium transition-colors whitespace-nowrap ${isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'}`}
                style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
              >
                İLETİŞİM
              </a>
              <a 
                href="#antrenorler" 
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

      {/* Hero Section - Ana İçerik */}
      <div className="relative z-10 flex min-h-screen items-end px-6 lg:px-12 pb-16 lg:pb-24">
        <div className="w-full max-w-4xl">
          <h2 className="text-5xl lg:text-7xl font-bold text-white mb-4 uppercase tracking-tight" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.8)' }}>
            ATLANTIS GYM
          </h2>
          <p className="text-xl lg:text-2xl text-white font-medium mb-8" style={{ textShadow: '1px 1px 4px rgba(0,0,0,0.8)' }}>
            Atlantis'te Her Antrenman Bir Keşif.
          </p>
          
          {/* CTA Butonları */}
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => router.push('/login')}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 shadow-lg"
            >
              HEMEN ÜYE OL
            </button>
            <button
              onClick={() => setIsChatOpen(true)}
              className="px-8 py-3 bg-white text-gray-800 font-semibold rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-lg border border-gray-300"
            >
              ÜCRETSİZ DENEME DERSİ
            </button>
          </div>
        </div>
      </div>

      {/* İstatistikler Bölümü */}
      <section className="relative z-10 bg-white py-16 px-6 lg:px-12">
        <StatsSection />
      </section>

      {/* Özellikler Bölümü */}
      <section className="relative z-10 bg-gray-50 py-16 px-6 lg:px-12">
        <FeaturesSection />
      </section>

      {/* Hakkımızda Bölümü */}
      <section id="hakkimizda" className="relative z-10 bg-white py-16 px-6 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-24">
            {/* Sol Taraf - Metin */}
            <div className="space-y-6">
              <h2 className="text-5xl font-bold text-black mb-10 uppercase tracking-tight">HAKKIMIZDA</h2>
              <div className="space-y-6">
                <p className="text-xl text-gray-800 leading-relaxed">
                  Fitflow, teknolojiyi spor deneyimiyle birleştiren kişisel bir fitness platformudur.
                </p>
                <p className="text-lg text-gray-700 leading-relaxed">
                  Kişiselleştirilmiş antrenman programları, günlük kalori takibi, adet takvimi, 
                  anlık salon doluluk oranları, Vücut Kitle İndeksi (VKİ) analizi, bire bir antrenör 
                  desteği ve spor günlerini işaretleme gibi özelliklerle spor deneyimini kişiselleştirir.
                </p>
                <p className="text-lg text-gray-700 leading-relaxed">
                  Fitflow, her üyenin kendi ritmini bulabileceği verimli ve akıcı bir spor deneyimi sunar.
                </p>
              </div>
            </div>

            {/* Sağ Taraf - Fotoğraf */}
            <div className="relative">
              <div className="w-full h-[600px] rounded-2xl overflow-hidden shadow-2xl transition-transform duration-300 hover:scale-[1.02]">
                <img 
                  src="/hmm.jpg" 
                  alt="Fitflow Gym" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Tesis Özellikleri */}
          <div className="mt-24">
            <h2 className="text-4xl font-bold text-black mb-12 uppercase tracking-tight text-center">TESİS ÖZELLİKLERİMİZ</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Özellik 1 - Modern Ekipmanlar */}
              <div className="bg-gradient-to-br from-indigo-50 to-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-16 h-16 bg-indigo-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-black mb-3">Modern Ekipmanlar</h3>
                <p className="text-gray-700 leading-relaxed">
                  En son teknoloji fitness ekipmanları ile donatılmış salonumuzda güvenli ve etkili antrenman yapabilirsiniz.
                </p>
              </div>

              {/* Özellik 2 - Geniş Alan */}
              <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-16 h-16 bg-purple-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-black mb-3">Geniş Alan</h3>
                <p className="text-gray-700 leading-relaxed">
                  Ferah ve geniş antrenman alanlarımız sayesinde rahatça hareket edebilir, kalabalık hissetmeden antrenman yapabilirsiniz.
                </p>
              </div>

              {/* Özellik 3 - Temizlik Standartları */}
              <div className="bg-gradient-to-br from-green-50 to-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-16 h-16 bg-green-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-black mb-3">Temizlik Standartları</h3>
                <p className="text-gray-700 leading-relaxed">
                  Hijyen ve temizlik konusunda en yüksek standartları uyguluyoruz. Düzenli dezenfeksiyon ve bakım yapıyoruz.
                </p>
              </div>

              {/* Özellik 4 - Konforlu Tesisler */}
              <div className="bg-gradient-to-br from-blue-50 to-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-black mb-3">Konforlu Tesisler</h3>
                <p className="text-gray-700 leading-relaxed">
                  Duş, soyunma odaları, park yeri ve dinlenme alanları ile konforlu bir antrenman deneyimi sunuyoruz.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Multisports Bölümü */}
      <section id="multisports" className="relative z-10 bg-gray-50 py-16 px-6 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start mb-20">
            {/* Sol Taraf - Ürün Kartları */}
            <div className="space-y-8">
              {/* MultiSport Plus Kartı */}
              <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center">
                <div className="relative w-full lg:w-2/3 flex-shrink-0" style={{ lineHeight: 0 }}>
                  <img 
                    src="/multi3.jpg" 
                    alt="MultiSport Plus" 
                    className="w-full h-auto block"
                    style={{ display: 'block', margin: 0, padding: 0 }}
                  />
                </div>
                
                {/* Sağ Taraf - Açıklama */}
                <div className="flex-1 lg:w-1/3">
                  <h3 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4">MultiSport Plus</h3>
                  <a 
                    href="https://benefitsystems.com.tr/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-block px-6 py-2.5 bg-blue-100 text-blue-700 rounded-lg font-semibold hover:bg-blue-200 transition-colors whitespace-nowrap"
                  >
                    Daha fazla
                  </a>
                </div>
              </div>

              {/* MultiSport Classic Kartı */}
              <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center">
                <div className="relative w-full lg:w-2/3 flex-shrink-0" style={{ lineHeight: 0 }}>
                  <img 
                    src="/multi4.jpg" 
                    alt="MultiSport Classic" 
                    className="w-full h-auto block"
                    style={{ display: 'block', margin: 0, padding: 0 }}
                  />
                </div>
                
                {/* Sağ Taraf - Açıklama */}
                <div className="flex-1 lg:w-1/3">
                  <h3 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4">MultiSport Classic</h3>
                  <a 
                    href="https://benefitsystems.com.tr/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-block px-6 py-2.5 bg-blue-100 text-blue-700 rounded-lg font-semibold hover:bg-blue-200 transition-colors whitespace-nowrap"
                  >
                    Daha fazla
                  </a>
                </div>
              </div>
            </div>

            {/* Sağ Taraf - Açıklama Metni */}
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6 uppercase">MULTISPORTS NEDİR?</h2>
              <div className="text-lg text-gray-700 leading-relaxed space-y-4">
                <p>
                  MultiSport, çalışanların fiziksel ve zihinsel sağlığını destekleyen, işverenler aracılığıyla sunulan bir spor ve aktivite erişim programıdır.
                </p>
                <p>
                  Türkiye genelinde 24 şehirde, 3.300'den fazla anlaşmalı tesis ve 80'den fazla aktiviteyi kapsar. Fitness, yoga, pilates, yüzme, dövüş sanatları ve benzeri sporları içerir.
                </p>
                <p>
                  Çalışanlar ayda 30 farklı aktiviteye hak kazanır, tesisleri günde bir kez kullanabilir ve kullanımlarını MultiSport mobil uygulaması üzerinden takip edebilir.
                </p>
                <p>
                  Üyelik türleri Classic ve Plus olmak üzere ikiye ayrılır. Maliyetler işveren, çalışan veya ortak ödeme modeli ile karşılanabilir.
                </p>
                <p>
                  Katılım yalnızca işverenler aracılığıyla gerçekleşir ve İnsan Kaynakları departmanı aracılığıyla programa dahil edilebilir.
                </p>
              </div>
            </div>
          </div>

          {/* İstatistikler Bar */}
          <div 
            className="mt-20 rounded-2xl p-12 text-white"
            style={{
              background: 'linear-gradient(to right, #1e40af, #7c3aed)'
            }}
          >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="text-5xl font-bold mb-2">2021</div>
                <div className="text-lg font-medium">Türkiye Faaliyet Başlangıcı</div>
              </div>
              <div className="text-center">
                <div className="text-5xl font-bold mb-2">3500+</div>
                <div className="text-lg font-medium">Spor Merkezi</div>
              </div>
              <div className="text-center">
                <div className="text-5xl font-bold mb-2">1000+</div>
                <div className="text-lg font-medium">Kurumsal Müşteri</div>
              </div>
              <div className="text-center">
                <div className="text-5xl font-bold mb-2">80+</div>
                <div className="text-lg font-medium">Spor Disiplini</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Derslerimizden Bölümü */}
      <section 
        id="derslerimizden" 
        ref={derslerimizdenSectionRef}
        className="relative z-10 bg-gray-50 py-16 px-6 lg:px-12"
      >
        <div className="mx-auto max-w-7xl">
          {/* Başlık */}
          <h2 className="text-5xl font-bold text-black mb-16 uppercase tracking-tight text-center">
            DERSLERİMİZDEN
          </h2>

          {/* Medya Grid - 2 satır, 3 sütun */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                id: 1,
                type: 'video',
                src: '/fitv1.mp4',
                thumbnail: '/fitv1.jpg'
              },
              {
                id: 2,
                type: 'image',
                src: '/fitf6.jpg'
              },
              {
                id: 3,
                type: 'video',
                src: '/fitv2.mp4',
                thumbnail: '/fitv2.jpg'
              },
              {
                id: 4,
                type: 'video',
                src: '/fitv3.mp4',
                thumbnail: '/fitv3.jpg'
              },
              {
                id: 5,
                type: 'video',
                src: '/fitv4.mp4',
                thumbnail: '/fitv4.jpg'
              },
              {
                id: 6,
                type: 'image',
                src: '/fitf2.jpg'
              }
            ].map((medya) => (
              <div
                key={medya.id}
                className="relative rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300"
                style={{ 
                  aspectRatio: '4/3',
                  border: medya.type === 'video' ? '2px solid #9333ea' : 'none'
                }}
              >
                {medya.type === 'video' ? (
                  <div className="relative w-full h-full">
                    <video
                      ref={(el) => {
                        if (el) {
                          videoRefs.current[medya.id] = el
                        }
                      }}
                      src={medya.src}
                      className="w-full h-full object-cover"
                      muted
                      playsInline
                      loop
                      controls={playingVideo === medya.id || videosAutoPlay}
                      onPlay={() => {
                        // Video oynatıldığında controls göster
                        if (!playingVideo && !videosAutoPlay) {
                          setPlayingVideo(medya.id)
                        }
                      }}
                      onLoadedMetadata={(e) => {
                        // Video yüklendiğinde ilk frame'i göster
                        const video = e.currentTarget
                        video.currentTime = 0.1
                      }}
                    />
                    {/* Play Butonu - Sadece otomatik oynatma kapalıyken ve video oynatılmıyorken göster */}
                    {!videosAutoPlay && playingVideo !== medya.id && (
                      <div
                        className="absolute inset-0 flex items-center justify-center cursor-pointer bg-black/10 hover:bg-black/20 transition-colors"
                        onClick={() => setPlayingVideo(medya.id)}
                      >
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 transition-transform">
                          <svg
                            className="w-8 h-8 text-gray-800 ml-1"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <img
                    src={medya.src}
                    alt={`Ders ${medya.id}`}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eğitimlerimiz Bölümü */}
      <section id="egitimlerimiz" className="relative z-10 bg-white py-16 px-6 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Başlık */}
          <h2 className="text-5xl font-bold text-black mb-16 uppercase tracking-tight text-center">
            EĞİTİMLERİMİZ
          </h2>

          {/* Eğitim Kartları Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { id: 1, ad: 'BİREYSEL', image: '/bireysel.jpg.jpg', link: '/egitimlerimiz/bireysel' },
              { id: 2, ad: 'GRUP', image: '/grup.jpg.jpg', link: '/egitimlerimiz/grup' },
              { id: 3, ad: 'ATLETİK PERFORMANS', image: '/atletik.jpg.jpg', link: '/egitimlerimiz/diger-egitimler' },
              { id: 4, ad: 'FONKSİYONEL FITNESS', image: '/fonksiyonel.jpg.jpg', link: '/egitimlerimiz/diger-egitimler' },
              { id: 5, ad: 'YOGA', image: '/yoga.jpg.webp', link: '/egitimlerimiz/diger-egitimler' },
              { id: 6, ad: 'PİLATES', image: '/pilates.jpg.webp', link: '/egitimlerimiz/dans-ve-dovus' },
              { id: 7, ad: 'ZUMBA', image: '/zumba.jpg.webp', link: '/egitimlerimiz/dans-ve-dovus' },
              { id: 8, ad: 'KICK BOKS', image: '/kickboks.jpg.png', link: '/egitimlerimiz/dans-ve-dovus' }
            ].map((egitim) => (
              <a
                key={egitim.id}
                href={egitim.link}
                className="relative rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] group cursor-pointer block"
                style={{ minHeight: '280px' }}
              >
                {/* Görsel */}
                <div className="absolute inset-0">
                  <img
                    src={egitim.image}
                    alt={egitim.ad}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect width="400" height="300" fill="%23e5e7eb"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle" font-family="Arial" font-size="24" fill="%239ca3af"%3E' + egitim.ad + '%3C/text%3E%3C/svg%3E'
                    }}
                  />
                </div>
                
                {/* Overlay - Görsel üzerinde koyu gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20"></div>
                
                {/* Başlık */}
                <div className="absolute bottom-0 left-0 right-0 p-6 z-10">
                  <h3 className="text-2xl lg:text-3xl font-extrabold text-white uppercase tracking-tight leading-tight">
                    {egitim.ad}
                  </h3>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Fit Yemek Bölümü */}
      <section id="fit-yemek" className="relative z-10 bg-gray-50 py-16 px-6 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Başlık */}
          <h2 className="text-5xl font-bold text-black mb-16 uppercase tracking-tight text-center">
            SPORCU FİT YEMEK ÖNERİLERİ
          </h2>

          {/* Yemek Kartları Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {[
              {
                id: 1,
                ad: 'IZGARA TAVUK BOWL',
                image: '/y1.jpg',
                icerik: '150 G IZGARA TAVUK, 1 PORSİYON KİNOA, BROKOLİ-HAVUÇ-KABAK',
                kalori: '480 KCAL',
                faydasi: 'YÜKSEK PROTEİN, KOMPLEKS KARBONHİDRAT, DENGELİ BİR ÖĞÜN.'
              },
              {
                id: 2,
                ad: 'SOMON SALATASI',
                image: '/y2.jpg',
                icerik: '120 G SOMON, KARIŞIK YEŞİLLİK, ½ AVOKADO, ZEYTİNYAĞI',
                kalori: '520 KCAL',
                faydasi: 'OMEGA-3 DESTEĞİ, TOPARLANMAYI HIZLANDIRIR.'
              },
              {
                id: 3,
                ad: 'SAĞLIKLI TİRAMİSU',
                image: '/y3.jpg',
                icerik: '1 SU BARDAĞI YULAF, 2 YEMEK KAŞIĞI DUT PEKMEZİ, 1 TATLI KAŞIĞI KAKAO, 1 YEMEK KAŞIĞI TOZ KAHVE, 2 YK LABNE, 1,5 ÇB SÜT',
                kalori: '358 KCAL',
                faydasi: 'UZUN SÜRE TOKLUK, KAN ŞEKERİNİ DENGELER, TATLI İHTİYACINIZ DÜŞÜK KALORİYLE KARŞILANIR.'
              },
              {
                id: 4,
                ad: 'SEBZELİ OMLET',
                image: '/y4.jpg',
                icerik: '3 YUMURTA BEYAZI + 1 TAM YUMURTA, ISPANAK, BİBER, MANTAR',
                kalori: '310 KCAL',
                faydasi: 'KAS ONARIMINA DESTEK - DÜŞÜK KARBONHİDRAT.',
                highlighted: true
              }
            ].map((yemek) => (
              <div
                key={yemek.id}
                className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200"
              >
                {/* Görsel */}
                <div className="relative w-full" style={{ aspectRatio: '4/3' }}>
                  <img
                    src={yemek.image}
                    alt={yemek.ad}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* İçerik */}
                <div className="p-6">
                  {/* Başlık */}
                  <h3 className="text-xl font-bold text-gray-900 mb-4 uppercase tracking-tight">
                    {yemek.ad}
                  </h3>

                  {/* İçerik Listesi */}
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-gray-700 mb-2">İÇERİK:</p>
                    <p className="text-sm text-gray-600 leading-relaxed">{yemek.icerik}</p>
                  </div>

                  {/* Kalori */}
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-gray-700 mb-1">KALORİ:</p>
                    <p className="text-sm text-gray-600">- {yemek.kalori}</p>
                  </div>

                  {/* Fayda */}
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-1">FAYDASI:</p>
                    <p className="text-sm text-gray-600 leading-relaxed">{yemek.faydasi}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* İletişim Bölümü */}
      <section id="iletisim" className="relative z-10 bg-white py-16 px-6 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            {/* Sol Taraf - Google Maps */}
            <div className="w-full h-[600px] rounded-2xl overflow-hidden shadow-2xl">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3125.123456789!2d27.142345!3d38.432156!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMzjCsDI1JzU1LjgiTiAyN8KwMDgnMzIuNCJF!5e0!3m2!1str!2str!4v1234567890123!5m2!1str!2str&q=Cumhuriyet+bulvarı+no:288+Kat:1+Daire:2+Deniz+apt.+Alsancak+İzmir"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Atlantis Training Studio Konum"
              ></iframe>
            </div>

            {/* Sağ Taraf - İletişim Bilgileri */}
            <div className="bg-gradient-to-br from-gray-900 via-indigo-900 to-gray-900 rounded-2xl p-12 shadow-2xl">
              <h2 className="text-4xl font-bold text-white mb-12 uppercase tracking-tight">İLETİŞİM</h2>
              
              <div className="space-y-8">
                {/* Email */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" strokeLinecap="round" strokeLinejoin="round"/>
                      <polyline points="22,6 12,13 2,6" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div>
                    <a 
                      href="mailto:feriha@admin.com" 
                      className="text-xl text-white hover:text-blue-300 transition-colors font-medium"
                    >
                      feriha@admin.com
                    </a>
                  </div>
                </div>

                {/* Telefon */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-pink-500 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div>
                    <a 
                      href="https://wa.me/905543790580" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xl text-white hover:text-pink-300 transition-colors font-medium"
                    >
                      +90 554 379 05 80
                    </a>
                  </div>
                </div>

                {/* Konum */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-pink-500 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="10" r="3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-xl text-white font-medium">
                      Cumhuriyet bulvarı no:288 Kat:1 Daire:2<br />
                      Deniz apt. Alsancak, İzmir
                    </p>
                  </div>
                </div>

                {/* Instagram */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="2" width="20" height="20" rx="5" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="12" r="4" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor"/>
                    </svg>
                  </div>
                  <div>
                    <a 
                      href="https://instagram.com/atlantistrainingstudio" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xl text-white hover:text-pink-300 transition-colors font-medium"
                    >
                      @atlantistrainingstudio
                    </a>
                  </div>
                </div>

                {/* Çalışma Saatleri */}
                <div className="flex items-center gap-4 pt-4 border-t border-gray-700">
                  <div className="flex-shrink-0 w-12 h-12 bg-indigo-500 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" strokeLinecap="round" strokeLinejoin="round"/>
                      <polyline points="12 6 12 12 16 14" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-lg text-gray-300 leading-relaxed">
                      Hafta İçi - Cumartesi: 07:00 - 19:00<br />
                      Pazar: Tatil
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Antrenörler Bölümü */}
      <section id="antrenorler" className="relative z-10 bg-gray-50 py-16 px-6 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-5xl font-bold text-black mb-16 uppercase tracking-tight text-center">ANTRENÖRLER</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
            {/* Sol Taraf - Fotoğraf */}
            <div className="sticky top-8">
              <div className="relative w-full h-full min-h-[800px] rounded-2xl overflow-hidden shadow-2xl transition-transform duration-300 hover:scale-[1.02]">
                <img 
                  src="/a3.jpg" 
                  alt="Antrenörler" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Sağ Taraf - Antrenör Kartları */}
            <div className="flex flex-col gap-8">
              {/* Ayçin Önder Kartı */}
              <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 hover:shadow-2xl transition-all duration-300">
                <h3 className="text-3xl font-bold text-black mb-6 uppercase tracking-tight">AYÇİN ÖNDER</h3>
                
                <ul className="space-y-3 mb-8">
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">Karşıyaka Besem Antrenörlüğü</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">UEFA C</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">Yüzme antrenörlüğü</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">1.Kademe Fitness Antrenörü</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">Özel Bireylerle Çalışma Sertifikası</span>
                  </li>
                </ul>
                
                {/* Üye Yorumu */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 border-l-4 border-indigo-600 shadow-md">
                  <div className="flex items-center mb-3">
                    <svg className="w-6 h-6 text-yellow-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span className="text-sm font-semibold text-gray-700">Üye Yorumu</span>
                  </div>
                  <p className="text-gray-700 italic leading-relaxed">
                    "Ayçin hocam sayesinde hedeflerime ulaştım. Profesyonel yaklaşımı ve motivasyonu için çok teşekkür ederim!"
                  </p>
                </div>
              </div>

              {/* Gizem Sarpkaya Kartı */}
              <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 hover:shadow-2xl transition-all duration-300">
                <h3 className="text-3xl font-bold text-black mb-6 uppercase tracking-tight">GİZEM SARPKAYA</h3>
                
                <ul className="space-y-3 mb-8">
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">Karşıyaka Besem Antrenörlüğü</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">UEFA C</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">Genetik Trainer</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">1.Kademe Fitness Antrenörü</span>
                  </li>
                  <li className="text-lg text-gray-800 flex items-start">
                    <span className="mr-3 text-indigo-600 font-bold mt-1 flex-shrink-0">✓</span>
                    <span className="flex-1">Özel Bireylerle Çalışma Sertifikası</span>
                  </li>
                </ul>
                
                {/* Üye Yorumu */}
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border-l-4 border-purple-600 shadow-md">
                  <div className="flex items-center mb-3">
                    <svg className="w-6 h-6 text-yellow-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span className="text-sm font-semibold text-gray-700">Üye Yorumu</span>
                  </div>
                  <p className="text-gray-700 italic leading-relaxed">
                    "Gizem hocamın genetik trainer yaklaşımı sayesinde vücut kompozisyonumda inanılmaz değişiklikler oldu. Herkese tavsiye ederim!"
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-gray-900 text-white py-12 px-6 lg:px-12">
        <FooterSection router={router} />
      </footer>

      {/* Chatbot */}
      {!isChatOpen ? (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110"
        >
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </button>
      ) : (
        <div className="fixed bottom-6 right-6 z-50 w-96 max-w-[calc(100vw-3rem)] h-[600px] max-h-[calc(100vh-8rem)] bg-white rounded-lg shadow-2xl flex flex-col">
          {/* Chat Header */}
          <div className="bg-indigo-600 text-white p-4 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="font-semibold">FitFlow Asistanı</span>
            </div>
            <button
              onClick={() => {
                setIsChatOpen(false)
                resetChat()
              }}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    message.sender === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  <div className="text-sm whitespace-pre-line">{message.text}</div>
                  
                  {/* Seçenekler */}
                  {message.type === 'options' && message.options && (
                    <div className="mt-3 space-y-2">
                      {message.options.map((option, index) => (
                        <button
                          key={index}
                          onClick={() => handleOptionClick(option)}
                          className="block w-full text-left text-sm bg-white text-gray-800 hover:bg-gray-50 rounded-md px-3 py-2 border border-gray-200 transition-colors"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          {conversationStep === 'name' && (
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentInput}
                  onChange={(e) => setCurrentInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handleNameSubmit()
                  }}
                  placeholder="Adınız ve soyadınız..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={handleNameSubmit}
                  className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 transition-colors"
                >
                  Gönder
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
