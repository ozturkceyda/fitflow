'use client'

import { useRouter } from 'next/navigation'
import PublicNavbar from '@/components/PublicNavbar'

export default function BireyselDerslerPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen relative overflow-hidden pt-16">
      {/* Arka Plan Görseli - Tam Ekran */}
      <div 
        className="fixed inset-0 z-0"
        style={{
          backgroundImage: 'url(/bireysel.jpg.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        {/* Overlay - Arka planı koyulaştır */}
        <div className="absolute inset-0 bg-black/70"></div>
      </div>

      {/* İçerik */}
      <div className="relative z-10">
        <PublicNavbar />

        {/* Ana İçerik - Ortada Overlay Kutu */}
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-6 py-20">
          {/* Yarı Saydam Dark Overlay Kutu */}
          <div className="max-w-4xl w-full bg-black/70 backdrop-blur-sm rounded-2xl p-10 lg:p-12 shadow-2xl">
            {/* Başlık */}
            <h1 className="text-5xl lg:text-6xl font-bold text-white mb-8 uppercase tracking-tight">
              BİREYSEL DERSLER
            </h1>

            {/* Açıklama Metni */}
            <p className="text-lg lg:text-xl text-white leading-relaxed">
              Kişisel hedeflerine odaklanmak istiyorsan, bireysel dersler tam sana göre! Atlantis'te her antrenman, senin fiziksel seviyene, hedeflerine ve yaşam tarzına göre özel olarak planlanır. Uzman eğitmenlerimiz; doğru form, beslenme desteği ve motivasyon takibiyle seni en kısa sürede ideal forma ulaştırır. Zamanını verimli kullanır, tamamen sana özel bir programla maksimum sonuç elde edersin. Sessiz, odaklı ve profesyonel bir ortamda gelişimini adım adım hissedeceğin bireysel derslerle, kendi potansiyelini yeniden keşfet!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

