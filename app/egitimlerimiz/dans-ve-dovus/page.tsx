'use client'

import { useRouter } from 'next/navigation'
import PublicNavbar from '@/components/PublicNavbar'

export default function DansVeDovusPage() {
  const router = useRouter()

  const egitimler = [
    {
      id: 1,
      ad: 'PİLATES',
      image: '/pilates.jpg.webp',
      aciklama: 'Pilates, bedeninle zihnin arasındaki dengeyi yeniden kurmanın en zarif yoludur. Atlantis Spor Salonu\'nda profesyonel eğitmenler eşliğinde yapılan pilates dersleriyle esnekliğini artırır, duruşunu düzeltir ve kaslarını derinlemesine güçlendirirsin. Düzenli pilates antrenmanları; stresi azaltır, beden farkındalığını geliştirir ve seni daha enerjik bir yaşama hazırlar.'
    },
    {
      id: 2,
      ad: 'ZUMBA',
      image: '/zumba.jpg.webp',
      aciklama: 'Ritmi hissedin, eğlenin ve formda kalın! Zumba derslerimiz, enerjik müzikler eşliğinde dans ederek kalori yakmanızı ve kardiyo kondisyonunuzu artırmanızı sağlar. Profesyonel eğitmenler rehberliğinde, hem grup enerjisinden faydalanabilir hem de kendinizi özgürce hareket ettirmenin keyfini çıkarabilirsiniz.'
    },
    {
      id: 3,
      ad: 'KICK BOKS',
      image: '/kickboks.jpg.png',
      aciklama: 'Kendinizi güçlendirin, enerjinizi yükseltin ve sınırlarınızı zorlayın! Kick Boks derslerimiz, profesyonel eğitmenler eşliğinde hem doğru teknikleri öğrenmenizi hem de formda kalmanızı sağlıyor. İster bireysel ister grup dersleriyle, her seviyeye uygun, heyecan dolu bir antrenman deneyimi sizleri bekliyor!'
    }
  ]

  return (
    <div className="min-h-screen bg-white relative pt-16">
      <PublicNavbar />

      {/* Ana İçerik */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        {/* Üç Kart Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
          {egitimler.map((egitim) => (
            <div key={egitim.id} className="flex flex-col">
              {/* Kart Görseli */}
              <div className="relative rounded-2xl overflow-hidden shadow-lg mb-6" style={{ minHeight: '280px' }}>
                <img
                  src={egitim.image}
                  alt={egitim.ad}
                  className="w-full h-full object-cover"
                  style={{ minHeight: '280px' }}
                />
                
                {/* Overlay - Görsel üzerinde koyu gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20"></div>
                
                {/* Başlık */}
                <div className="absolute bottom-0 left-0 right-0 p-6 z-10">
                  <h3 className="text-xl lg:text-2xl font-extrabold text-white uppercase tracking-tight leading-tight">
                    {egitim.ad}
                  </h3>
                </div>
              </div>

              {/* Açıklama Metni */}
              <div className="flex-1">
                <p className="text-base text-gray-700 leading-relaxed">
                  {egitim.aciklama}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

