'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

type Olcum = {
  id: number
  uye_id: string
  tarih: string | null
  kilo?: number | null
  yag_orani?: number | null
  kas_kutlesi?: number | null
  su_orani?: number | null
  bel_cevresi?: number | null
  gogus_cevresi?: number | null
  kalca_cevresi?: number | null
  boy?: number | null
  vki?: number | null
  notlar?: string | null
}

type Uye = {
  id: string
  ad_soyad: string | null
  email: string | null
}

export default function OlcumlerPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [olcumler, setOlcumler] = useState<Olcum[]>([])
  const [filteredOlcumler, setFilteredOlcumler] = useState<Olcum[]>([])
  const [uyeler, setUyeler] = useState<Uye[]>([])
  const [selectedUyeId, setSelectedUyeId] = useState<string>('all')
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    uye_id: '',
    tarih: '',
    kilo: '',
    yag_orani: '',
    kas_kutlesi: '',
    su_orani: '',
    bel_cevresi: '',
    gogus_cevresi: '',
    kalca_cevresi: '',
    boy: '',
    vki: '',
    notlar: '',
  })
  const [uyeBoyu, setUyeBoyu] = useState<number | null>(null) // Üyenin daha önce girilmiş boyu
  const [boyReadonly, setBoyReadonly] = useState(false) // Boy alanı readonly mi?

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      router.push('/login')
    } catch (err: any) {
      console.error('Logout error:', err)
    }
  }

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
      return
    }

    if (user && role === 'admin') {
      fetchOlcumler()
      fetchUyeler()
    }
  }, [user, role, loading, router])

  useEffect(() => {
    // Seçilen üyeye göre filtrele
    if (selectedUyeId === 'all') {
      setFilteredOlcumler(olcumler)
    } else {
      setFilteredOlcumler(olcumler.filter((o) => o.uye_id === selectedUyeId))
    }
  }, [selectedUyeId, olcumler])

  const fetchUyeler = async () => {
    try {
      const { data, error: err } = await supabase
        .from('uyeler')
        .select('id, ad_soyad, email')
        .eq('rol', 'uye')
        .order('ad_soyad')

      if (err) {
        console.error('Uyeler fetch error:', err)
        return
      }

      if (data) {
        setUyeler(data as Uye[])
      }
    } catch (err) {
      console.error('Uyeler fetch error:', err)
    }
  }

  const fetchOlcumler = async () => {
    try {
      setLoadingData(true)
      setError(null)

      const { data, error: olcumlerErr } = await supabase
        .from('olcumler')
        .select('*')
        .order('tarih', { ascending: false })

      if (olcumlerErr) {
        console.error('Ölçümler fetch error:', olcumlerErr)
        throw olcumlerErr
      }

      if (data) {
        setOlcumler(data as Olcum[])
      } else {
        setOlcumler([])
      }
    } catch (err: any) {
      console.error('Error fetching olcumler:', err)
      setError(`Bağlantı hatası: ${err.message}`)
    } finally {
      setLoadingData(false)
    }
  }

  // Üye seçildiğinde, o üyenin daha önce girilmiş boy bilgisini çek
  const fetchUyeBoyu = async (uyeId: string): Promise<number | null> => {
    if (!uyeId) {
      setUyeBoyu(null)
      setBoyReadonly(false)
      return null
    }

    try {
      // Bu üyenin daha önce girilmiş boy bilgisini bul (en eski ölçümden)
      const { data, error } = await supabase
        .from('olcumler')
        .select('boy')
        .eq('uye_id', uyeId)
        .not('boy', 'is', null)
        .order('tarih', { ascending: true })
        .limit(1)
        .maybeSingle()

      if (error) {
        console.error('Üye boyu fetch error:', error)
        setUyeBoyu(null)
        setBoyReadonly(false)
        return null
      }

      if (data && data.boy) {
        // Üyenin daha önce girilmiş boyu var
        setUyeBoyu(data.boy)
        setBoyReadonly(true)
        // FormData'ya otomatik ekle
        setFormData((prev) => ({
          ...prev,
          boy: data.boy.toString(),
        }))
        return data.boy
      } else {
        // Üyenin daha önce girilmiş boyu yok, girilebilir
        setUyeBoyu(null)
        setBoyReadonly(false)
        return null
      }
    } catch (err) {
      console.error('Üye boyu fetch error:', err)
      setUyeBoyu(null)
      setBoyReadonly(false)
      return null
    }
  }

  const handleEdit = async (olcum: Olcum) => {
    setEditingId(olcum.id)
    // Üyenin boy bilgisini çek
    const uyeBoyuDegeri = await fetchUyeBoyu(olcum.uye_id)
    // fetchUyeBoyu zaten formData.boy'u doldurur, ama diğer alanları da set edelim
    setFormData((prev) => ({
      ...prev,
      uye_id: olcum.uye_id,
      tarih: olcum.tarih ? olcum.tarih.split('T')[0] : '',
      kilo: olcum.kilo?.toString() || '',
      yag_orani: olcum.yag_orani?.toString() || '',
      kas_kutlesi: olcum.kas_kutlesi?.toString() || '',
      su_orani: olcum.su_orani?.toString() || '',
      bel_cevresi: olcum.bel_cevresi?.toString() || '',
      gogus_cevresi: olcum.gogus_cevresi?.toString() || '',
      kalca_cevresi: olcum.kalca_cevresi?.toString() || '',
      boy: uyeBoyuDegeri ? uyeBoyuDegeri.toString() : (olcum.boy?.toString() || prev.boy),
      vki: olcum.vki?.toString() || '',
      notlar: olcum.notlar || '',
    }))
    setShowForm(true)
  }

  const handleDelete = async (id: number, uyeAdi: string | null) => {
    if (!confirm(`${uyeAdi || 'Bu üyeye ait'} ölçümü silmek istediğinize emin misiniz?`)) {
      return
    }

    try {
      const { error } = await supabase.from('olcumler').delete().eq('id', id)

      if (error) throw error

      await fetchOlcumler()
    } catch (err: any) {
      console.error('Ölçüm silme hatası:', err)
      setError(err.message || 'Ölçüm silinirken bir hata oluştu')
    }
  }

  const calculateVKI = (boy: number, kilo: number): number => {
    if (boy <= 0 || kilo <= 0) return 0
    const boyMetre = boy / 100
    return Number((kilo / (boyMetre * boyMetre)).toFixed(2))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const data: any = {
        uye_id: formData.uye_id,
        tarih: formData.tarih || new Date().toISOString().split('T')[0],
        notlar: formData.notlar || null,
      }

      // Sayısal değerleri ekle
      if (formData.kilo) data.kilo = parseFloat(formData.kilo)
      if (formData.yag_orani) data.yag_orani = parseFloat(formData.yag_orani)
      if (formData.kas_kutlesi) data.kas_kutlesi = parseFloat(formData.kas_kutlesi)
      if (formData.su_orani) data.su_orani = parseFloat(formData.su_orani)
      if (formData.bel_cevresi) data.bel_cevresi = parseFloat(formData.bel_cevresi)
      if (formData.gogus_cevresi) data.gogus_cevresi = parseFloat(formData.gogus_cevresi)
      if (formData.kalca_cevresi) data.kalca_cevresi = parseFloat(formData.kalca_cevresi)
      // Boy
      if (formData.boy) {
        data.boy = parseFloat(formData.boy)
      }
      if (formData.vki) {
        data.vki = parseFloat(formData.vki)
      } else if (formData.boy && formData.kilo) {
        // VKI otomatik hesapla
        data.vki = calculateVKI(parseFloat(formData.boy), parseFloat(formData.kilo))
      }

      let error
      if (editingId) {
        // Düzenleme
        const { error: updateError } = await supabase
          .from('olcumler')
          .update(data)
          .eq('id', editingId)

        error = updateError
      } else {
        // Yeni ekleme
        const { error: insertError } = await supabase.from('olcumler').insert(data)
        error = insertError
      }

      if (error) throw error

      // Formu sıfırla ve kapat
      setFormData({
        uye_id: '',
        tarih: '',
        kilo: '',
        yag_orani: '',
        kas_kutlesi: '',
        su_orani: '',
        bel_cevresi: '',
        gogus_cevresi: '',
        kalca_cevresi: '',
        boy: '',
        vki: '',
        notlar: '',
      })
      setUyeBoyu(null)
      setBoyReadonly(false)
      setShowForm(false)
      setEditingId(null)

      // Listeyi yenile
      await fetchOlcumler()
    } catch (err: any) {
      console.error('Ölçüm işlemi hatası:', err)
      setError(err.message || 'İşlem sırasında bir hata oluştu')
    } finally {
      setSubmitting(false)
    }
  }

  const getUyeAdi = (uyeId: string): string => {
    const uye = uyeler.find((u) => u.id === uyeId)
    return uye?.ad_soyad || uyeId
  }

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '-'
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    } catch {
      return dateString
    }
  }

  // Grafik verilerini hazırla (tarih sıralı)
  const getChartData = () => {
    if (filteredOlcumler.length === 0) return []
    
    return filteredOlcumler
      .slice()
      .sort((a, b) => {
        const dateA = a.tarih ? new Date(a.tarih).getTime() : 0
        const dateB = b.tarih ? new Date(b.tarih).getTime() : 0
        return dateA - dateB
      })
      .map((olcum) => ({
        tarih: olcum.tarih ? new Date(olcum.tarih).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }) : '',
        kilo: olcum.kilo || null,
        yag_orani: olcum.yag_orani || null,
        vki: olcum.vki || null,
        kas_kutlesi: olcum.kas_kutlesi || null,
        bel_cevresi: olcum.bel_cevresi || null,
      }))
  }

  // Gelişim analizi
  const getGelisimAnalizi = () => {
    if (filteredOlcumler.length < 2) return null

    const sortedOlcumler = [...filteredOlcumler].sort((a, b) => {
      const dateA = a.tarih ? new Date(a.tarih).getTime() : 0
      const dateB = b.tarih ? new Date(b.tarih).getTime() : 0
      return dateA - dateB
    })

    const ilk = sortedOlcumler[0]
    const son = sortedOlcumler[sortedOlcumler.length - 1]

    const analiz = {
      kilo: ilk.kilo && son.kilo ? {
        degisim: Number((son.kilo - ilk.kilo).toFixed(2)),
        yon: son.kilo > ilk.kilo ? 'artis' : son.kilo < ilk.kilo ? 'azalis' : 'sabit',
      } : null,
      yag_orani: ilk.yag_orani && son.yag_orani ? {
        degisim: Number((son.yag_orani - ilk.yag_orani).toFixed(2)),
        yon: son.yag_orani < ilk.yag_orani ? 'iyi' : son.yag_orani > ilk.yag_orani ? 'koti' : 'sabit',
      } : null,
      kas_kutlesi: ilk.kas_kutlesi && son.kas_kutlesi ? {
        degisim: Number((son.kas_kutlesi - ilk.kas_kutlesi).toFixed(2)),
        yon: son.kas_kutlesi > ilk.kas_kutlesi ? 'iyi' : son.kas_kutlesi < ilk.kas_kutlesi ? 'koti' : 'sabit',
      } : null,
      bel_cevresi: ilk.bel_cevresi && son.bel_cevresi ? {
        degisim: Number((son.bel_cevresi - ilk.bel_cevresi).toFixed(2)),
        yon: son.bel_cevresi < ilk.bel_cevresi ? 'iyi' : son.bel_cevresi > ilk.bel_cevresi ? 'koti' : 'sabit',
      } : null,
      vki: ilk.vki && son.vki ? {
        degisim: Number((son.vki - ilk.vki).toFixed(2)),
        yon: son.vki < ilk.vki ? 'iyi' : son.vki > ilk.vki ? 'koti' : 'sabit',
      } : null,
    }

    return analiz
  }

  const chartData = getChartData()
  const gelisimAnalizi = getGelisimAnalizi()

  if (loading || loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-400">Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4 lg:px-6">
          <h1 className="text-xl font-bold text-white">FitFlow - Ölçümler</h1>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-4 lg:px-6">
        <div className="flex gap-3">
          {/* Sidebar */}
          <aside className="w-64 flex-shrink-0">
            <nav className="space-y-1 rounded-lg bg-gray-900 p-3 shadow-sm border border-gray-800">
              <Link
                href="/admin"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Dashboard
              </Link>
              <Link
                href="/admin/uyeler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Üyeler
              </Link>
              <Link
                href="/admin/gelirler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Gelirler
              </Link>
              <Link
                href="/admin/giderler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Giderler
              </Link>
              <Link
                href="/admin/pt-seanslari"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                PT Seansları
              </Link>
              <Link
                href="/admin/dersler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Dersler
              </Link>
              <Link
                href="/admin/grup-dersleri"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Grup Dersleri
              </Link>
              <Link
                href="/admin/paketler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Paketler
              </Link>
              <Link
                href="/admin/raporlar"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Raporlar
              </Link>
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Ölçümler
              </div>
              <button
                onClick={handleLogout}
                className="mt-4 w-full rounded-md bg-red-600 px-3 py-2 text-left text-sm font-medium text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              >
                Çıkış Yap
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {error && (
              <div className="mb-3 rounded-md bg-red-900/30 border border-red-800 p-3">
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {/* Üye Seçimi ve Yeni Ölçüm Ekle Butonu */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[250px]">
                <label htmlFor="uye_secimi" className="block text-xs font-medium text-gray-300 mb-1">
                  Üye Seçin (Gelişim Analizi İçin)
                </label>
                <select
                  id="uye_secimi"
                  value={selectedUyeId}
                  onChange={(e) => setSelectedUyeId(e.target.value)}
                  className="block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                >
                  <option value="all">Tüm Üyeler</option>
                  {uyeler.map((uye) => (
                    <option key={uye.id} value={uye.id}>
                      {uye.ad_soyad || uye.email || uye.id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={async () => {
                    setShowForm(!showForm)
                    setEditingId(null)
                    setUyeBoyu(null)
                    setBoyReadonly(false)
                    setFormData({
                      uye_id: '',
                      tarih: new Date().toISOString().split('T')[0],
                      kilo: '',
                      yag_orani: '',
                      kas_kutlesi: '',
                      su_orani: '',
                      bel_cevresi: '',
                      gogus_cevresi: '',
                      kalca_cevresi: '',
                      boy: '',
                      vki: '',
                      notlar: '',
                    })
                  }}
                  className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                >
                  {showForm ? 'İptal' : '+ Yeni Ölçüm Ekle'}
                </button>
              </div>
            </div>

            {/* Gelişim Analizi Kartları */}
            {selectedUyeId !== 'all' && gelisimAnalizi && filteredOlcumler.length >= 2 && (
              <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-5">
                {gelisimAnalizi.kilo && (
                  <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 shadow-sm">
                    <h3 className="text-xs font-medium text-gray-400">Kilo Değişimi</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`text-xl font-bold ${
                        gelisimAnalizi.kilo.yon === 'artis' ? 'text-red-400' :
                        gelisimAnalizi.kilo.yon === 'azalis' ? 'text-green-400' : 'text-gray-400'
                      }`}>
                        {gelisimAnalizi.kilo.degisim > 0 ? '+' : ''}{gelisimAnalizi.kilo.degisim} kg
                      </span>
                      <span className={`text-lg ${
                        gelisimAnalizi.kilo.yon === 'artis' ? 'text-red-400' : 'text-green-400'
                      }`}>
                        {gelisimAnalizi.kilo.yon === 'artis' ? '↑' : gelisimAnalizi.kilo.yon === 'azalis' ? '↓' : '→'}
                      </span>
                    </div>
                  </div>
                )}
                {gelisimAnalizi.yag_orani && (
                  <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 shadow-sm">
                    <h3 className="text-xs font-medium text-gray-400">Yağ Oranı</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`text-xl font-bold ${
                        gelisimAnalizi.yag_orani.yon === 'iyi' ? 'text-green-400' :
                        gelisimAnalizi.yag_orani.yon === 'koti' ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {gelisimAnalizi.yag_orani.degisim > 0 ? '+' : ''}{gelisimAnalizi.yag_orani.degisim}%
                      </span>
                      <span className={`text-lg ${
                        gelisimAnalizi.yag_orani.yon === 'iyi' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {gelisimAnalizi.yag_orani.yon === 'iyi' ? '↓' : gelisimAnalizi.yag_orani.yon === 'koti' ? '↑' : '→'}
                      </span>
                    </div>
                  </div>
                )}
                {gelisimAnalizi.kas_kutlesi && (
                  <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 shadow-sm">
                    <h3 className="text-xs font-medium text-gray-400">Kas Kütlesi</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`text-xl font-bold ${
                        gelisimAnalizi.kas_kutlesi.yon === 'iyi' ? 'text-green-400' :
                        gelisimAnalizi.kas_kutlesi.yon === 'koti' ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {gelisimAnalizi.kas_kutlesi.degisim > 0 ? '+' : ''}{gelisimAnalizi.kas_kutlesi.degisim} kg
                      </span>
                      <span className={`text-lg ${
                        gelisimAnalizi.kas_kutlesi.yon === 'iyi' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {gelisimAnalizi.kas_kutlesi.yon === 'iyi' ? '↑' : gelisimAnalizi.kas_kutlesi.yon === 'koti' ? '↓' : '→'}
                      </span>
                    </div>
                  </div>
                )}
                {gelisimAnalizi.bel_cevresi && (
                  <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 shadow-sm">
                    <h3 className="text-xs font-medium text-gray-400">Bel Çevresi</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`text-xl font-bold ${
                        gelisimAnalizi.bel_cevresi.yon === 'iyi' ? 'text-green-400' :
                        gelisimAnalizi.bel_cevresi.yon === 'koti' ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {gelisimAnalizi.bel_cevresi.degisim > 0 ? '+' : ''}{gelisimAnalizi.bel_cevresi.degisim} cm
                      </span>
                      <span className={`text-lg ${
                        gelisimAnalizi.bel_cevresi.yon === 'iyi' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {gelisimAnalizi.bel_cevresi.yon === 'iyi' ? '↓' : gelisimAnalizi.bel_cevresi.yon === 'koti' ? '↑' : '→'}
                      </span>
                    </div>
                  </div>
                )}
                {gelisimAnalizi.vki && (
                  <div className="rounded-lg border border-gray-700 bg-gray-800 p-3 shadow-sm">
                    <h3 className="text-xs font-medium text-gray-400">VKI Değişimi</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`text-xl font-bold ${
                        gelisimAnalizi.vki.yon === 'iyi' ? 'text-green-400' :
                        gelisimAnalizi.vki.yon === 'koti' ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {gelisimAnalizi.vki.degisim > 0 ? '+' : ''}{gelisimAnalizi.vki.degisim}
                      </span>
                      <span className={`text-lg ${
                        gelisimAnalizi.vki.yon === 'iyi' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {gelisimAnalizi.vki.yon === 'iyi' ? '↓' : gelisimAnalizi.vki.yon === 'koti' ? '↑' : '→'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Grafikler */}
            {selectedUyeId !== 'all' && chartData.length > 0 && (
              <div className="mb-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
                {/* Kilo ve VKI Grafiği */}
                {chartData.some((d) => d.kilo !== null || d.vki !== null) && (
                  <div className="rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                    <h3 className="mb-3 text-base font-semibold text-white">Kilo ve VKI Trendi</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="tarih" />
                        <YAxis yAxisId="left" />
                        <YAxis yAxisId="right" orientation="right" />
                        <Tooltip />
                        <Legend />
                        {chartData.some((d) => d.kilo !== null) && (
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="kilo"
                            stroke="#8884d8"
                            strokeWidth={2}
                            name="Kilo (kg)"
                            dot={{ r: 4 }}
                          />
                        )}
                        {chartData.some((d) => d.vki !== null) && (
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="vki"
                            stroke="#82ca9d"
                            strokeWidth={2}
                            name="VKI"
                            dot={{ r: 4 }}
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Yağ Oranı ve Kas Kütlesi Grafiği */}
                {chartData.some((d) => d.yag_orani !== null || d.kas_kutlesi !== null) && (
                  <div className="rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                    <h3 className="mb-3 text-base font-semibold text-white">Yağ Oranı ve Kas Kütlesi</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="tarih" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {chartData.some((d) => d.yag_orani !== null) && (
                          <Line
                            type="monotone"
                            dataKey="yag_orani"
                            stroke="#ff7300"
                            strokeWidth={2}
                            name="Yağ Oranı (%)"
                            dot={{ r: 4 }}
                          />
                        )}
                        {chartData.some((d) => d.kas_kutlesi !== null) && (
                          <Line
                            type="monotone"
                            dataKey="kas_kutlesi"
                            stroke="#0088FE"
                            strokeWidth={2}
                            name="Kas Kütlesi (kg)"
                            dot={{ r: 4 }}
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Bel Çevresi Grafiği */}
                {chartData.some((d) => d.bel_cevresi !== null) && (
                  <div className="rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                    <h3 className="mb-3 text-base font-semibold text-white">Bel Çevresi Trendi</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="tarih" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="bel_cevresi"
                          stroke="#ffc658"
                          strokeWidth={2}
                          name="Bel Çevresi (cm)"
                          dot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

            {/* Yeni Ölçüm Ekle/Düzenle Formu */}
            {showForm && (
              <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-white">
                  {editingId ? 'Ölçüm Düzenle' : 'Yeni Ölçüm Ekle'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label htmlFor="uye_id" className="block text-xs font-medium text-gray-300">
                        Üye *
                      </label>
                      <select
                        id="uye_id"
                        required
                        value={formData.uye_id}
                        onChange={async (e) => {
                          const selectedUyeId = e.target.value
                          setFormData({ ...formData, uye_id: selectedUyeId })
                          // Üye seçildiğinde boy bilgisini çek
                          await fetchUyeBoyu(selectedUyeId)
                        }}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Üye Seçin</option>
                        {uyeler.map((uye) => (
                          <option key={uye.id} value={uye.id}>
                            {uye.ad_soyad || uye.email || uye.id}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="tarih" className="block text-xs font-medium text-gray-300">
                        Tarih *
                      </label>
                      <input
                        type="date"
                        id="tarih"
                        required
                        value={formData.tarih}
                        onChange={(e) => setFormData({ ...formData, tarih: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="boy" className="block text-xs font-medium text-gray-300">
                        Boy (cm)
                      </label>
                      <input
                        type="number"
                        id="boy"
                        step="0.1"
                        min="0"
                        value={formData.boy}
                        onChange={(e) => {
                          const newBoy = e.target.value
                          setFormData({ ...formData, boy: newBoy })
                          // VKI otomatik hesapla
                          if (newBoy && formData.kilo) {
                            const vki = calculateVKI(parseFloat(newBoy), parseFloat(formData.kilo))
                            setFormData((prev) => ({ ...prev, vki: vki > 0 ? vki.toString() : '' }))
                          }
                        }}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="175.0"
                      />
                    </div>

                    <div>
                      <label htmlFor="kilo" className="block text-xs font-medium text-gray-300">
                        Kilo (kg)
                      </label>
                      <input
                        type="number"
                        id="kilo"
                        step="0.1"
                        min="0"
                        value={formData.kilo}
                        onChange={(e) => {
                          const newKilo = e.target.value
                          setFormData({ ...formData, kilo: newKilo })
                          // VKI otomatik hesapla
                          if (newKilo && formData.boy) {
                            const vki = calculateVKI(parseFloat(formData.boy), parseFloat(newKilo))
                            setFormData((prev) => ({ ...prev, vki: vki > 0 ? vki.toString() : '' }))
                          }
                        }}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="75.5"
                      />
                    </div>

                    <div>
                      <label htmlFor="vki" className="block text-xs font-medium text-gray-300">
                        VKI (Vücut Kitle İndeksi)
                      </label>
                      <input
                        type="number"
                        id="vki"
                        step="0.01"
                        min="0"
                        value={formData.vki}
                        onChange={(e) => setFormData({ ...formData, vki: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Otomatik hesaplanır"
                        readOnly={!!(formData.boy && formData.kilo)}
                      />
                      {formData.boy && formData.kilo && (
                        <p className="mt-1 text-xs text-gray-400">Boy ve kilo girildiğinde otomatik hesaplanır</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="yag_orani" className="block text-xs font-medium text-gray-300">
                        Yağ Oranı (%)
                      </label>
                      <input
                        type="number"
                        id="yag_orani"
                        step="0.1"
                        min="0"
                        max="100"
                        value={formData.yag_orani}
                        onChange={(e) => setFormData({ ...formData, yag_orani: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="15.2"
                      />
                    </div>

                    <div>
                      <label htmlFor="kas_kutlesi" className="block text-xs font-medium text-gray-300">
                        Kas Kütlesi (kg)
                      </label>
                      <input
                        type="number"
                        id="kas_kutlesi"
                        step="0.1"
                        min="0"
                        value={formData.kas_kutlesi}
                        onChange={(e) => setFormData({ ...formData, kas_kutlesi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="60.0"
                      />
                    </div>

                    <div>
                      <label htmlFor="su_orani" className="block text-xs font-medium text-gray-300">
                        Su Oranı (%)
                      </label>
                      <input
                        type="number"
                        id="su_orani"
                        step="0.1"
                        min="0"
                        max="100"
                        value={formData.su_orani}
                        onChange={(e) => setFormData({ ...formData, su_orani: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="55.0"
                      />
                    </div>

                    <div>
                      <label htmlFor="bel_cevresi" className="block text-xs font-medium text-gray-300">
                        Bel Çevresi (cm)
                      </label>
                      <input
                        type="number"
                        id="bel_cevresi"
                        step="0.1"
                        min="0"
                        value={formData.bel_cevresi}
                        onChange={(e) => setFormData({ ...formData, bel_cevresi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="80.0"
                      />
                    </div>

                    <div>
                      <label htmlFor="gogus_cevresi" className="block text-xs font-medium text-gray-300">
                        Göğüs Çevresi (cm)
                      </label>
                      <input
                        type="number"
                        id="gogus_cevresi"
                        step="0.1"
                        min="0"
                        value={formData.gogus_cevresi}
                        onChange={(e) => setFormData({ ...formData, gogus_cevresi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="100.0"
                      />
                    </div>

                    <div>
                      <label htmlFor="kalca_cevresi" className="block text-xs font-medium text-gray-300">
                        Kalça Çevresi (cm)
                      </label>
                      <input
                        type="number"
                        id="kalca_cevresi"
                        step="0.1"
                        min="0"
                        value={formData.kalca_cevresi}
                        onChange={(e) => setFormData({ ...formData, kalca_cevresi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="95.0"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label htmlFor="notlar" className="block text-xs font-medium text-gray-300">
                        Notlar
                      </label>
                      <textarea
                        id="notlar"
                        rows={3}
                        value={formData.notlar}
                        onChange={(e) => setFormData({ ...formData, notlar: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Ölçüm hakkında notlar..."
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false)
                        setEditingId(null)
                        setUyeBoyu(null)
                        setBoyReadonly(false)
                        setFormData({
                          uye_id: '',
                          tarih: new Date().toISOString().split('T')[0],
                          kilo: '',
                          yag_orani: '',
                          kas_kutlesi: '',
                          su_orani: '',
                          bel_cevresi: '',
                          gogus_cevresi: '',
                          kalca_cevresi: '',
                          boy: '',
                          vki: '',
                          notlar: '',
                        })
                      }}
                      className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      {submitting ? 'Kaydediliyor...' : editingId ? 'Güncelle' : 'Kaydet'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Ölçümler Tablosu */}
            <div className="rounded-lg bg-gray-900 border border-gray-800 shadow-sm">
              <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">
                  {selectedUyeId === 'all' ? 'Tüm Ölçümler' : `${getUyeAdi(selectedUyeId)} - Ölçümler`}
                </h2>
                {filteredOlcumler.length > 0 && (
                  <span className="text-xs text-gray-400">
                    {filteredOlcumler.length} ölçüm kaydı
                  </span>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead className="bg-gray-800">
                    <tr>
                      {selectedUyeId === 'all' && (
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Üye
                        </th>
                      )}
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Tarih
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Boy
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Kilo
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        VKI
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Yağ Oranı
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Kas Kütlesi
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Bel Çevresi
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        İşlemler
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700 bg-gray-900">
                    {filteredOlcumler.length === 0 ? (
                      <tr>
                        <td colSpan={selectedUyeId === 'all' ? 9 : 8} className="px-4 py-4 text-center text-sm text-gray-400">
                          {selectedUyeId === 'all' 
                            ? 'Henüz ölçüm bulunmuyor'
                            : 'Bu üye için henüz ölçüm bulunmuyor'}
                        </td>
                      </tr>
                    ) : (
                      filteredOlcumler
                        .sort((a, b) => {
                          const dateA = a.tarih ? new Date(a.tarih).getTime() : 0
                          const dateB = b.tarih ? new Date(b.tarih).getTime() : 0
                          return dateB - dateA // En yeni önce
                        })
                        .map((olcum) => (
                        <tr key={olcum.id} className="hover:bg-gray-800">
                          {selectedUyeId === 'all' && (
                            <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-white">
                              {getUyeAdi(olcum.uye_id)}
                            </td>
                          )}
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {formatDate(olcum.tarih)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {olcum.boy ? `${olcum.boy} cm` : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-300">
                            {olcum.kilo ? `${olcum.kilo} kg` : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {olcum.vki ? Number(olcum.vki).toFixed(2) : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {olcum.yag_orani ? `${olcum.yag_orani}%` : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {olcum.kas_kutlesi ? `${olcum.kas_kutlesi} kg` : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {olcum.bel_cevresi ? `${olcum.bel_cevresi} cm` : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm font-medium">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEdit(olcum)}
                                className="text-indigo-400 hover:text-indigo-300"
                              >
                                Düzenle
                              </button>
                              <button
                                onClick={() => handleDelete(olcum.id, getUyeAdi(olcum.uye_id))}
                                className="text-red-400 hover:text-red-300"
                              >
                                Sil
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

