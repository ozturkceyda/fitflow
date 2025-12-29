'use client'

import { useRouter } from 'next/navigation'
import PublicNavbar from '@/components/PublicNavbar'

export default function EgitimlerimizPage() {
  const router = useRouter()

  const egitimler = [
    {
      id: 1,
      ad: 'BİREYSEL',
      image: '/bireysel.jpg.jpg'
    },
    {
      id: 2,
      ad: 'GRUP',
      image: '/grup.jpg.jpg'
    },
    {
      id: 3,
      ad: 'ATLETİK PERFORMANS',
      image: '/atletik.jpg.jpg'
    },
    {
      id: 4,
      ad: 'FONKSİYONEL FITNESS',
      image: '/fonksiyonel.jpg.jpg'
    },
    {
      id: 5,
      ad: 'YOGA',
      image: '/yoga.jpg.webp'
    },
    {
      id: 6,
      ad: 'PİLATES',
      image: '/pilates.jpg.webp'
    },
    {
      id: 7,
      ad: 'ZUMBA',
      image: '/zumba.jpg.webp'
    },
    {
      id: 8,
      ad: 'KICK BOKS',
      image: '/kickboks.jpg.png'
    }
  ]

  return (
    <div className="min-h-screen bg-white relative pt-16">
      <PublicNavbar />

      {/* Ana İçerik */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        {/* Başlık */}
        <h2 className="text-5xl font-bold text-black mb-16 uppercase tracking-tight text-center">
          EĞİTİMLERİMİZ
        </h2>

        {/* Eğitim Kartları Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {egitimler.map((egitim) => {
            // Kart linklerini belirle
            let link = '#'
            if (egitim.ad === 'BİREYSEL') {
              link = '/egitimlerimiz/bireysel'
            } else if (egitim.ad === 'GRUP') {
              link = '/egitimlerimiz/grup'
            } else if (egitim.ad === 'ATLETİK PERFORMANS' || egitim.ad === 'FONKSİYONEL FITNESS' || egitim.ad === 'YOGA') {
              link = '/egitimlerimiz/diger-egitimler'
            } else if (egitim.ad === 'PİLATES' || egitim.ad === 'ZUMBA' || egitim.ad === 'KICK BOKS') {
              link = '/egitimlerimiz/dans-ve-dovus'
            }
            
            return (
              <a
                key={egitim.id}
                href={link}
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
                      // Görsel yoksa placeholder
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
            )
          })}
        </div>
      </div>
    </div>
  )
}

