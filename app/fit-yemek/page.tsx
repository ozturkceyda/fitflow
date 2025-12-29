'use client'

import { useRouter } from 'next/navigation'

export default function FitYemekPage() {
  const router = useRouter()

  const yemekler = [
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
      highlighted: true // Son kart mor border ile vurgulanacak
    }
  ]

  return (
    <div className="min-h-screen bg-white relative">
      {/* Üst Navigasyon Bar */}
      <nav className="relative z-10" style={{ 
        background: '#ffffff',
        borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
      }}>
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* FITFLOW Logo - Sol Üst */}
            <div className="flex items-center">
              <h1 
                className="text-4xl font-extrabold uppercase tracking-tight cursor-pointer transition-all duration-300 hover:scale-105 italic"
                onClick={() => router.push('/')}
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
                  className="text-white relative"
                  style={{ 
                    textShadow: '3px 3px 8px rgba(0,0,0,0.7), 0px 0px 20px rgba(255,255,255,0.4), 0px 0px 30px rgba(255,255,255,0.2)',
                    display: 'inline-block',
                    marginRight: '-2px',
                    fontWeight: 900,
                    letterSpacing: '-0.05em',
                    textTransform: 'uppercase',
                    verticalAlign: 'baseline'
                  }}
                >
                  FIT
                </span>
                <span 
                  className="text-gray-800 relative"
                  style={{ 
                    textShadow: '2px 2px 4px rgba(0,0,0,0.4), 0px 0px 10px rgba(0,0,0,0.15)',
                    display: 'inline-block',
                    marginLeft: '-2px',
                    verticalAlign: 'baseline'
                  }}
                >
                  FLOW
                </span>
              </h1>
            </div>

            {/* Navigasyon Linkleri - Orta (Mobilde gizli) */}
            <div className="hidden lg:flex lg:items-center lg:space-x-6 xl:space-x-8">
              <a href="/hakkimizda" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors whitespace-nowrap">
                HAKKIMIZDA
              </a>
              <a href="/multisports" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors whitespace-nowrap">
                MULTISPORTS
              </a>
              <a href="/egitimlerimiz" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors whitespace-nowrap">
                EĞİTİMLERİMİZ
              </a>
              <a href="/fit-yemek" className="text-sm font-medium text-indigo-600 font-semibold transition-colors whitespace-nowrap">
                FIT YEMEK
              </a>
              <a href="/iletisim" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors whitespace-nowrap">
                İLETİŞİM
              </a>
              <a href="/antrenorler" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors whitespace-nowrap">
                ANTRENÖRLER
              </a>
            </div>

            {/* GİRİŞ Butonu - Sağ */}
            <div className="flex items-center">
              <button
                onClick={() => router.push('/login')}
                className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-all duration-200 shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                GİRİŞ
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Ana İçerik */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        {/* Başlık */}
        <h2 className="text-5xl font-bold text-black mb-16 uppercase tracking-tight text-center">
          SPORCU FİT YEMEK ÖNERİLERİ
        </h2>

        {/* Yemek Kartları Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {yemekler.map((yemek) => (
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
    </div>
  )
}

