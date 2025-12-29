'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type PublicNavbarProps = {
  /** Ana sayfa için true; anchorlar sayfa içi # olur. Diğer sayfalarda '/#' kullanılır. */
  isHome?: boolean
}

export default function PublicNavbar({ isHome = false }: PublicNavbarProps) {
  const router = useRouter()
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const prefix = isHome ? '#' : '/#'

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: isScrolled ? 'rgba(255, 255, 255, 0.95)' : 'transparent',
        backdropFilter: isScrolled ? 'blur(10px)' : 'none',
        boxShadow: isScrolled ? '0 2px 10px rgba(0, 0, 0, 0.1)' : 'none',
      }}
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <h1
              className="text-4xl font-extrabold uppercase tracking-tight cursor-pointer transition-all duration-300 hover:scale-105 italic"
              style={{
                fontFamily: 'var(--font-poppins), "Poppins", sans-serif',
                letterSpacing: '-0.02em',
                fontWeight: 900,
                lineHeight: '1.2',
                fontStyle: 'italic',
                display: 'flex',
                alignItems: 'baseline',
              }}
              onClick={() => router.push('/')}
            >
              <span
                style={{
                  color: isScrolled ? '#000000' : '#ffffff',
                  display: 'inline-block',
                  marginRight: '-2px',
                  fontWeight: 900,
                  letterSpacing: '-0.05em',
                  textTransform: 'uppercase',
                  verticalAlign: 'baseline',
                  textShadow: isScrolled
                    ? 'none'
                    : '2px 2px 4px rgba(0,0,0,0.8), 0px 0px 8px rgba(0,0,0,0.6)',
                }}
              >
                FIT
              </span>
              <span
                style={{
                  color: '#9b5cff',
                  display: 'inline-block',
                  marginLeft: '-2px',
                  fontWeight: 700,
                  letterSpacing: '-0.05em',
                  textTransform: 'uppercase',
                  verticalAlign: 'baseline',
                  textShadow: isScrolled
                    ? '0 0 8px rgba(155, 92, 255, 0.5)'
                    : '0 0 10px rgba(155, 92, 255, 0.8), 0 0 20px rgba(155, 92, 255, 0.6), 2px 2px 4px rgba(0,0,0,0.8)',
                }}
              >
                FLOW
              </span>
            </h1>
          </div>

          {/* Links */}
          <div className="hidden lg:flex lg:items-center lg:space-x-6 xl:space-x-8">
            <a
              href={`${prefix}hakkimizda`}
              className={`text-sm font-medium transition-colors whitespace-nowrap ${
                isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'
              }`}
              style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
            >
              HAKKIMIZDA
            </a>
            <a
              href={`${prefix}multisports`}
              className={`text-sm font-medium transition-colors whitespace-nowrap ${
                isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'
              }`}
              style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
            >
              MULTISPORTS
            </a>
            <a
              href={`${prefix}derslerimizden`}
              className={`text-sm font-medium transition-colors whitespace-nowrap ${
                isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'
              }`}
              style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
            >
              DERSLERİMİZDEN
            </a>
            <a
              href={`${prefix}egitimlerimiz`}
              className={`text-sm font-medium transition-colors whitespace-nowrap ${
                isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'
              }`}
              style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
            >
              EĞİTİMLERİMİZ
            </a>
            <a
              href={`${prefix}fit-yemek`}
              className={`text-sm font-medium transition-colors whitespace-nowrap ${
                isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'
              }`}
              style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
            >
              FIT YEMEK
            </a>
            <a
              href={`${prefix}iletisim`}
              className={`text-sm font-medium transition-colors whitespace-nowrap ${
                isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'
              }`}
              style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
            >
              İLETİŞİM
            </a>
            <a
              href={`${prefix}antrenorler`}
              className={`text-sm font-medium transition-colors whitespace-nowrap ${
                isScrolled ? 'text-gray-800 hover:text-indigo-600' : 'text-white hover:text-indigo-300'
              }`}
              style={{ textShadow: isScrolled ? 'none' : '1px 1px 3px rgba(0,0,0,0.8)' }}
            >
              ANTRENÖRLER
            </a>
          </div>

          {/* Login */}
          <div className="flex items-center">
            <button
              onClick={() => router.push('/login')}
              className={`rounded-lg px-6 py-2.5 text-sm font-semibold text-white transition-all duration-200 ${
                isScrolled ? 'bg-indigo-600 hover:bg-indigo-700 shadow-md' : 'bg-purple-700/80 backdrop-blur-sm hover:bg-purple-600/80 shadow-lg'
              }`}
            >
              GİRİŞ
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

