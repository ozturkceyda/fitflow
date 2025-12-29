'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Paket = {
  id: number
  ad: string
  aciklama?: string | null
  ders_sayisi: number
  fiyat: number
  indirim_yuzdesi?: number | null
  aktif: boolean
  gecerlilik_suresi_gun: number
  kapasite?: number | null
  ders_id?: number | null
  ders_adi?: string | null
}

type Ders = {
  id: number
  ad: string | null
}

export default function PaketlerPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [paketler, setPaketler] = useState<Paket[]>([])
  const [dersler, setDersler] = useState<Ders[]>([])
  const [kapasiteler, setKapasiteler] = useState<number[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    ad: '',
    aciklama: '',
    ders_sayisi: '',
    fiyat: '',
    indirim_yuzdesi: '0',
    aktif: true,
    gecerlilik_suresi_gun: '90',
    kapasite: '8',
    ders_id: '',
  })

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
      fetchDersler()
      fetchPaketler()
      // Dersler için otomatik paket oluştur
      ensurePackagesForClasses()
    }
  }, [user, role, loading, router])

  const fetchDersler = async () => {
    try {
      const { data, error: err } = await supabase
        .from('dersler')
        .select('id, ad, varsayilan_kapasite')
        .order('ad')

      if (err) {
        console.error('Dersler fetch error:', err)
        return
      }

      if (data) {
        setDersler(data as Ders[])
        
        // Dersler tablosundaki tüm benzersiz kapasite değerlerini çek
        const uniqueKapasiteler = [...new Set(
          data
            .map((d: any) => d.varsayilan_kapasite)
            .filter((k: any) => k !== null && k !== undefined)
        )].sort((a: any, b: any) => a - b) as number[]
        
        setKapasiteler(uniqueKapasiteler.length > 0 ? uniqueKapasiteler : [4, 6, 8, 10, 12, 15])
      }
    } catch (err) {
      console.error('Dersler fetch error:', err)
    }
  }

  const fetchPaketler = async () => {
    try {
      setLoadingData(true)
      setError(null)

      const { data, error: err } = await supabase
        .from('grup_ders_paketleri')
        .select('*')
        .order('fiyat', { ascending: true })

      if (err) throw err

      // Ders ID'leri topla
      const dersIds = [...new Set((data || []).map((p: any) => p.ders_id).filter(Boolean))]
      
      // Ders bilgilerini çek
      let dersMap = new Map()
      if (dersIds.length > 0) {
        const { data: derslerData, error: derslerErr } = await supabase
          .from('dersler')
          .select('id, ad')
          .in('id', dersIds)

        if (!derslerErr && derslerData) {
          derslerData.forEach((ders: any) => {
            dersMap.set(ders.id, ders.ad)
          })
        }
      }

      // Ders bilgilerini paket objesine ekle
      const paketlerWithDers = (data || []).map((paket: any) => ({
        ...paket,
        ders_adi: paket.ders_id ? (dersMap.get(paket.ders_id) || null) : null,
      }))

      setPaketler(paketlerWithDers as Paket[])
    } catch (err: any) {
      console.error('Paketler fetch error:', err)
      setError(err.message || 'Paketler yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  // Dersler tablosundaki her ders için otomatik paket oluştur
  const ensurePackagesForClasses = async () => {
    try {
      // Dersler tablosundaki tüm dersleri çek (Yoga, Pilates, Zumba, Kick Boks)
      const { data: derslerData, error: derslerErr } = await supabase
        .from('dersler')
        .select('id, ad, aciklama, varsayilan_kapasite')
        .in('ad', ['Yoga', 'Pilates', 'Zumba', 'Kick Boks'])

      if (derslerErr || !derslerData) return

      // Her ders için paket var mı kontrol et
      for (const ders of derslerData) {
        const { data: existingPaket } = await supabase
          .from('grup_ders_paketleri')
          .select('id')
          .eq('ders_id', ders.id)
          .single()

        // Eğer paket yoksa, oluştur
        if (!existingPaket) {
          await supabase
            .from('grup_ders_paketleri')
            .insert({
              ad: `${ders.ad} Paketi`,
              aciklama: ders.aciklama ? `${ders.aciklama} için özel paket` : `${ders.ad} için özel paket`,
              ders_sayisi: 10,
              fiyat: 1500.00,
              indirim_yuzdesi: 10,
              aktif: true,
              gecerlilik_suresi_gun: 90,
              kapasite: ders.varsayilan_kapasite || 8,
              ders_id: ders.id,
            })
        }
      }

      // Paketleri yeniden yükle
      await fetchPaketler()
    } catch (err) {
      console.error('Otomatik paket oluşturma hatası:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const paketData: any = {
        ad: formData.ad,
        aciklama: formData.aciklama || null,
        ders_sayisi: parseInt(formData.ders_sayisi),
        fiyat: parseFloat(formData.fiyat),
        indirim_yuzdesi: parseFloat(formData.indirim_yuzdesi) || 0,
        aktif: formData.aktif,
        gecerlilik_suresi_gun: parseInt(formData.gecerlilik_suresi_gun) || 90,
        kapasite: parseInt(formData.kapasite) || 8,
      }

      // Ders ID varsa ekle
      if (formData.ders_id) {
        paketData.ders_id = parseInt(formData.ders_id)
      }

      if (editingId) {
        // Güncelleme
        const { error: updateError } = await supabase
          .from('grup_ders_paketleri')
          .update(paketData)
          .eq('id', editingId)

        if (updateError) throw updateError
      } else {
        // Yeni paket ekleme
        const { error: insertError } = await supabase
          .from('grup_ders_paketleri')
          .insert(paketData)

        if (insertError) throw insertError
      }

      // Formu sıfırla
      setFormData({
        ad: '',
        aciklama: '',
        ders_sayisi: '',
        fiyat: '',
        indirim_yuzdesi: '0',
        aktif: true,
        gecerlilik_suresi_gun: '90',
        kapasite: '8',
        ders_id: '',
      })
      setShowForm(false)
      setEditingId(null)

      // Listeyi yenile
      await fetchPaketler()
    } catch (err: any) {
      console.error('Paket işlemi hatası:', err)
      setError(err.message || 'Paket kaydedilirken bir hata oluştu')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (paket: Paket) => {
    setEditingId(paket.id)
    setFormData({
      ad: paket.ad,
      aciklama: paket.aciklama || '',
      ders_sayisi: paket.ders_sayisi.toString(),
      fiyat: paket.fiyat.toString(),
      indirim_yuzdesi: (paket.indirim_yuzdesi || 0).toString(),
      aktif: paket.aktif,
      gecerlilik_suresi_gun: paket.gecerlilik_suresi_gun.toString(),
      kapasite: (paket.kapasite || 8).toString(),
      ders_id: paket.ders_id ? paket.ders_id.toString() : '',
    })
    setShowForm(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Bu paketi silmek istediğinizden emin misiniz? Bu paketi satın alan kullanıcılar etkilenmeyecektir.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('grup_ders_paketleri')
        .delete()
        .eq('id', id)

      if (error) throw error

      await fetchPaketler()
    } catch (err: any) {
      console.error('Paket silme hatası:', err)
      setError(err.message || 'Paket silinirken bir hata oluştu')
    }
  }

  const calculateFinalPrice = (fiyat: number, indirim: number) => {
    return fiyat - (fiyat * indirim / 100)
  }

  const calculatePricePerClass = (finalPrice: number, dersSayisi: number) => {
    return dersSayisi > 0 ? finalPrice / dersSayisi : 0
  }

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
          <h1 className="text-xl font-bold text-white">FitFlow - Paketler</h1>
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
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Paketler
              </div>
              <Link
                href="/admin/raporlar"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Raporlar
              </Link>
              <Link
                href="/admin/olcumler"
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors text-gray-300 hover:bg-purple-600/20 hover:text-purple-400"
              >
                Ölçümler
              </Link>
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

            {/* Yeni Paket Ekle Butonu */}
            <div className="mb-3 flex justify-end">
              <button
                onClick={() => {
                  setShowForm(!showForm)
                  setEditingId(null)
                  setFormData({
                    ad: '',
                    aciklama: '',
                    ders_sayisi: '',
                    fiyat: '',
                    indirim_yuzdesi: '0',
                    aktif: true,
                    gecerlilik_suresi_gun: '90',
                    kapasite: '8',
                    ders_id: '',
                  })
                }}
                className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"
              >
                {showForm ? 'İptal' : '+ Yeni Paket Ekle'}
              </button>
            </div>

            {/* Paket Ekle/Düzenle Formu */}
            {showForm && (
              <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-white">
                  {editingId ? 'Paket Düzenle' : 'Yeni Paket Ekle'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label htmlFor="ad" className="block text-xs font-medium text-gray-300">
                        Paket Adı *
                      </label>
                      <input
                        type="text"
                        id="ad"
                        required
                        value={formData.ad}
                        onChange={(e) => setFormData({ ...formData, ad: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Örn: 10 Derslik Paket"
                      />
                    </div>

                    <div>
                      <label htmlFor="ders_sayisi" className="block text-xs font-medium text-gray-300">
                        Ders Sayısı *
                      </label>
                      <input
                        type="number"
                        id="ders_sayisi"
                        required
                        min="1"
                        value={formData.ders_sayisi}
                        onChange={(e) => setFormData({ ...formData, ders_sayisi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="fiyat" className="block text-xs font-medium text-gray-300">
                        Fiyat (₺) *
                      </label>
                      <input
                        type="number"
                        id="fiyat"
                        required
                        step="0.01"
                        min="0"
                        value={formData.fiyat}
                        onChange={(e) => setFormData({ ...formData, fiyat: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="indirim_yuzdesi" className="block text-xs font-medium text-gray-300">
                        İndirim Yüzdesi (%)
                      </label>
                      <input
                        type="number"
                        id="indirim_yuzdesi"
                        step="0.01"
                        min="0"
                        max="100"
                        value={formData.indirim_yuzdesi}
                        onChange={(e) => setFormData({ ...formData, indirim_yuzdesi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="gecerlilik_suresi_gun" className="block text-xs font-medium text-gray-300">
                        Geçerlilik Süresi (Gün) *
                      </label>
                      <input
                        type="number"
                        id="gecerlilik_suresi_gun"
                        required
                        min="1"
                        value={formData.gecerlilik_suresi_gun}
                        onChange={(e) => setFormData({ ...formData, gecerlilik_suresi_gun: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="kapasite" className="block text-xs font-medium text-gray-300">
                        Grup Kapasitesi (Kişi) *
                      </label>
                      <select
                        id="kapasite"
                        required
                        value={formData.kapasite}
                        onChange={(e) => setFormData({ ...formData, kapasite: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        {kapasiteler.length > 0 ? (
                          kapasiteler.map((kapasite) => (
                            <option key={kapasite} value={kapasite.toString()}>
                              {kapasite} Kişilik Grup
                            </option>
                          ))
                        ) : (
                          <>
                            <option value="4">4 Kişilik Grup</option>
                            <option value="6">6 Kişilik Grup</option>
                            <option value="8">8 Kişilik Grup</option>
                            <option value="10">10 Kişilik Grup</option>
                            <option value="12">12 Kişilik Grup</option>
                            <option value="15">15 Kişilik Grup</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="aktif"
                        checked={formData.aktif}
                        onChange={(e) => setFormData({ ...formData, aktif: e.target.checked })}
                        className="h-4 w-4 rounded border-gray-700 bg-gray-800 text-purple-600 focus:ring-purple-500"
                      />
                      <label htmlFor="aktif" className="ml-2 block text-xs font-medium text-gray-300">
                        Aktif (Paket satışta görünsün)
                      </label>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="aciklama" className="block text-xs font-medium text-gray-300">
                      Açıklama
                    </label>
                    <textarea
                      id="aciklama"
                      rows={3}
                      value={formData.aciklama}
                      onChange={(e) => setFormData({ ...formData, aciklama: e.target.value })}
                      className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                      placeholder="Paket açıklaması..."
                    />
                  </div>

                  {/* Hesaplanan Fiyat Bilgisi */}
                  {formData.fiyat && formData.ders_sayisi && (
                    <div className="rounded-md bg-purple-900/30 border border-purple-700 p-3">
                      <p className="text-xs font-medium text-purple-300">
                        Fiyat Bilgisi:
                      </p>
                      <div className="mt-2 space-y-1 text-xs text-purple-200">
                        <p>
                          Orijinal Fiyat: {parseFloat(formData.fiyat).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                        </p>
                        {parseFloat(formData.indirim_yuzdesi) > 0 && (
                          <p>
                            İndirim (%{formData.indirim_yuzdesi}): -{(parseFloat(formData.fiyat) * parseFloat(formData.indirim_yuzdesi) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                          </p>
                        )}
                        <p className="font-bold text-white">
                          İndirimli Fiyat: {calculateFinalPrice(parseFloat(formData.fiyat), parseFloat(formData.indirim_yuzdesi)).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                        </p>
                        <p>
                          Ders Başına: {calculatePricePerClass(calculateFinalPrice(parseFloat(formData.fiyat), parseFloat(formData.indirim_yuzdesi)), parseInt(formData.ders_sayisi)).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false)
                        setEditingId(null)
                      }}
                      className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                    >
                      {submitting ? 'Kaydediliyor...' : editingId ? 'Güncelle' : 'Paket Ekle'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Paketler Tablosu */}
            <div className="rounded-lg bg-gray-900 border border-gray-800 shadow-sm">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-base font-semibold text-white">Tüm Paketler</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead className="bg-gray-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Paket Adı
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Ders
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Ders Sayısı
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Fiyat
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        İndirimli Fiyat
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Ders Başına
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Kapasite
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        Durum
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        İşlemler
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700 bg-gray-900">
                    {paketler.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-4 text-center text-sm text-gray-400">
                          Henüz paket bulunmuyor
                        </td>
                      </tr>
                    ) : (
                      paketler.map((paket) => {
                        const finalPrice = calculateFinalPrice(paket.fiyat, paket.indirim_yuzdesi || 0)
                        const pricePerClass = calculatePricePerClass(finalPrice, paket.ders_sayisi)
                        
                        return (
                          <tr key={paket.id} className="hover:bg-gray-800">
                            <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-white">
                              {paket.ad}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {paket.ders_adi || '-'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {paket.ders_sayisi} ders
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {paket.fiyat.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-white">
                              {finalPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                              {paket.indirim_yuzdesi && paket.indirim_yuzdesi > 0 && (
                                <span className="ml-2 text-xs text-green-400">
                                  (%{paket.indirim_yuzdesi} indirim)
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {pricePerClass.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {paket.kapasite || 8} kişi
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm">
                              <span
                                className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                  paket.aktif
                                    ? 'bg-green-900/50 text-green-300 border border-green-700'
                                    : 'bg-gray-800 text-gray-400 border border-gray-700'
                                }`}
                              >
                                {paket.aktif ? 'Aktif' : 'Pasif'}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm font-medium">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleEdit(paket)}
                                  className="text-indigo-400 hover:text-indigo-300"
                                >
                                  Düzenle
                                </button>
                                <button
                                  onClick={() => handleDelete(paket.id)}
                                  className="text-red-400 hover:text-red-300"
                                >
                                  Sil
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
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




