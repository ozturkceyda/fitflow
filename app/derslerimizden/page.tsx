'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function DerslerimizdenPage() {
  const router = useRouter()
  const [playingVideo, setPlayingVideo] = useState<number | null>(null)

  const medyalar = [
    {
      id: 1,
      type: 'video',
      src: '/fitv1.mp4',
      thumbnail: '/fitv1.jpg' // Thumbnail yoksa video ilk frame'i gösterilebilir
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
  ]

  const handleVideoClick = (id: number) => {
    setPlayingVideo(id)
  }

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
        {/* Başlık */}
        <h2 className="text-5xl font-bold text-black mb-16 uppercase tracking-tight text-center">
          DERSLERİMİZDEN
        </h2>

        {/* Medya Grid - 2 satır, 3 sütun */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {medyalar.map((medya) => (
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
                  {playingVideo === medya.id ? (
                    <video
                      src={medya.src}
                      controls
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <video
                        src={medya.src}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                        preload="metadata"
                        onLoadedMetadata={(e) => {
                          // Video yüklendiğinde ilk frame'i göster
                          const video = e.currentTarget
                          video.currentTime = 0.1
                        }}
                      />
                      {/* Play Butonu */}
                      <div
                        className="absolute inset-0 flex items-center justify-center cursor-pointer bg-black/10 hover:bg-black/20 transition-colors"
                        onClick={() => handleVideoClick(medya.id)}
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
                    </>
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
    </div>
  )
}

