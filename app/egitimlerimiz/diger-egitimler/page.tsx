'use client'

import { useRouter } from 'next/navigation'
import PublicNavbar from '@/components/PublicNavbar'

export default function DigerEgitimlerPage() {
  const router = useRouter()

  const egitimler = [
    {
      id: 1,
      ad: 'ATLETİK PERFORMANS',
      image: '/atletik.jpg.jpg',
      aciklama: 'Atlantis Spor Salonu\'nda atletik performans dersleri; hız, güç, çeviklik ve dayanıklılığı yüksek tempolu bir antrenman programında birleştirir. Profesyonel eğitmenlerimiz eşliğinde yürütülen bu dersler, patlayıcı gücü artırmayı ve günlük hayatta kendini daha güçlü, dinamik hissetmeyi hedefler. Kısa sürede maksimum performans hedefleyenler için ideal!'
    },
    {
      id: 2,
      ad: 'FONKSİYONEL FITNESS',
      image: '/fonksiyonel.jpg.jpg',
      aciklama: 'Fonksiyonel fitness, sadece kas yapmak değil, günlük hayatta daha güçlü, dengeli ve çevik olmanın anahtarıdır. Atlantis\'in fonksiyonel antrenmanları, doğal vücut hareketlerine dayalı olarak kas gruplarını birlikte çalıştıran egzersizlerle dayanıklılık ve performans kazandırır, sadece estetik değil. Uzman eğitmenlerimiz, kettlebell, TRX, ip ve vücut ağırlığı egzersizlerini dinamik, eğlenceli ve etkili bir antrenman deneyimi için birleştirir.'
    },
    {
      id: 3,
      ad: 'YOGA',
      image: '/yoga.jpg.webp',
      aciklama: 'Yoga, hem bedeni hem zihni güçlendirir. Deneyimli eğitmenlerimiz eşliğinde yürütülen derslerimiz, esnekliği, dengeyi ve dayanıklılığı artırmayı hedeflerken stresi azaltır ve zihinsel huzur sağlar. Tüm seviyeler için farklı yoga programları sunuyoruz; başlangıç seviyesinden deneyimli uygulayıcılara kadar herkes kendine uygun bir yolculuk bulabilir. Grup dersleri motivasyon sağlarken, bireysel dersler kişisel ihtiyaçlara göre uyarlanabilir.'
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

