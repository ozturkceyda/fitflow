'use client'

import { useRouter } from 'next/navigation'

export default function MultiSportsPage() {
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
              <a href="/multisports" className="text-sm font-medium text-indigo-600 font-semibold transition-colors whitespace-nowrap">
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
    </div>
  )
}

