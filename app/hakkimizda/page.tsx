'use client'

import { useRouter } from 'next/navigation'

export default function HakkimizdaPage() {
  const router = useRouter()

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
              <a href="/fit-yemek" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors whitespace-nowrap">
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

        {/* DERSLERİMİZDEN Butonu */}
        <div className="mt-16 text-center">
          <button
            onClick={() => router.push('/derslerimizden')}
            className="inline-block rounded-lg bg-indigo-600 px-8 py-4 text-lg font-semibold text-white hover:bg-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            DERSLERİMİZDEN
          </button>
        </div>
      </div>
    </div>
  )
}

