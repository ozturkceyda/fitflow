'use client'

import { useRouter } from 'next/navigation'

export default function AntrenorlerPage() {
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
              <a href="/antrenorler" className="text-sm font-medium text-indigo-600 font-semibold transition-colors whitespace-nowrap">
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
    </div>
  )
}

