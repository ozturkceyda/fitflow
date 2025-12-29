'use client'

import { useRouter } from 'next/navigation'
import PublicNavbar from '@/components/PublicNavbar'

export default function YogaPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen relative overflow-hidden pt-16">
      {/* Arka Plan Görseli - Tam Ekran */}
      <div
        className="fixed inset-0 z-0"
        style={{
          backgroundImage: 'url(/yoga.jpg.webp)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed',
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
              YOGA
            </h1>

            {/* Açıklama Metni */}
            <p className="text-lg lg:text-xl text-white leading-relaxed">
              Yoga, hem bedeni hem zihni güçlendirir. Deneyimli eğitmenlerimiz eşliğinde yürütülen derslerimiz, esnekliği, dengeyi ve dayanıklılığı artırmayı hedeflerken stresi azaltır ve zihinsel huzur sağlar. Tüm seviyeler için farklı yoga programları sunuyoruz; başlangıç seviyesinden deneyimli uygulayıcılara kadar herkes kendine uygun bir yolculuk bulabilir. Grup dersleri motivasyon sağlarken, bireysel dersler kişisel ihtiyaçlara göre uyarlanabilir.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
