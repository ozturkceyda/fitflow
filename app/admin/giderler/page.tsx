'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Gider = {
  id: number
  tutar: number | null
  tarih: string | null
  tur?: string | null
  aciklama?: string | null
}

export default function GiderlerPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [giderler, setGiderler] = useState<Gider[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    tur: '',
    tutar: '',
    tarih: '',
    aciklama: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showMaasModal, setShowMaasModal] = useState(false)
  const [maasHesaplama, setMaasHesaplama] = useState({
    ay: '',
    yil: new Date().getFullYear().toString(),
    toplamTutar: '70000',
  })
  const [calculatingMaas, setCalculatingMaas] = useState(false)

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
      fetchGiderler()
    }
  }, [user, role, loading, router])

  const fetchGiderler = async () => {
    try {
      setLoadingData(true)
      setError(null)

      // Giderleri çek (aciklama kolonu yoksa hata vermemesi için)
      const { data: giderlerData, error: giderlerErr } = await supabase
        .from('giderler')
        .select('id, tutar, tarih, tur, aciklama')
        .order('tarih', { ascending: false })

      if (giderlerErr) {
        console.error('Giderler fetch error:', giderlerErr)
        throw giderlerErr
      }

      if (!giderlerData || giderlerData.length === 0) {
        console.log('No giderler data found')
        setGiderler([])
        setLoadingData(false)
        return
      }

      // Giderleri formatla
      const formattedData = giderlerData.map((gider: any) => ({
        id: gider.id,
        tutar: gider.tutar,
        tarih: gider.tarih,
        tur: gider.tur || gider.kategori || null,
        aciklama: gider.aciklama || null,
      }))

      console.log('Formatted giderler data:', formattedData)
      setGiderler(formattedData as Gider[])
    } catch (err: any) {
      console.error('Giderler fetch error:', err)
      setError(err.message || 'Giderler yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  // Form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const updateData: any = {
        tutar: parseFloat(formData.tutar),
        tarih: formData.tarih,
        tur: formData.tur || null,
      }

      // Eğer aciklama kolonu varsa ekle
      if (formData.aciklama) {
        updateData.aciklama = formData.aciklama
      }

      if (editingId) {
        // Güncelleme
        const { error: updateError } = await supabase
          .from('giderler')
          .update(updateData)
          .eq('id', editingId)

        if (updateError) {
          throw updateError
        }
      } else {
        // Yeni ekleme
        const { error: insertError } = await supabase.from('giderler').insert(updateData)

        if (insertError) {
          throw insertError
        }
      }

      // Formu sıfırla ve kapat
      setFormData({
        tur: '',
        tutar: '',
        tarih: '',
        aciklama: '',
      })
      setShowForm(false)
      setEditingId(null)
      
      // Listeyi yenile
      await fetchGiderler()
    } catch (err: any) {
      console.error('Gider ekleme/güncelleme hatası:', err)
      setError(err.message || 'Gider kaydedilirken bir hata oluştu')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (gider: Gider) => {
    setEditingId(gider.id)
    setFormData({
      tur: gider.tur || '',
      tutar: gider.tutar?.toString() || '',
      tarih: gider.tarih ? new Date(gider.tarih).toISOString().split('T')[0] : '',
      aciklama: gider.aciklama || '',
    })
    setShowForm(true)
    // Forma scroll yap
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({
      tur: '',
      tutar: '',
      tarih: '',
      aciklama: '',
    })
  }

  const formatDate = (date: string | null) => {
    if (!date) return '-'
    try {
      return new Date(date).toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    } catch {
      return date
    }
  }

  const formatTutar = (tutar: number | null) => {
    if (!tutar) return '-'
    return `${tutar.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Bu gideri silmek istediğinize emin misiniz?')) {
      return
    }

    setDeletingId(id)
    setError(null)

    try {
      const { error: deleteError } = await supabase.from('giderler').delete().eq('id', id)

      if (deleteError) {
        throw deleteError
      }

      // Listeyi yenile
      await fetchGiderler()
    } catch (err: any) {
      console.error('Gider silme hatası:', err)
      setError(err.message || 'Gider silinirken bir hata oluştu')
    } finally {
      setDeletingId(null)
    }
  }

  const handleMaasHesapla = async () => {
    if (!maasHesaplama.ay || !maasHesaplama.yil || !maasHesaplama.toplamTutar) {
      setError('Lütfen tüm alanları doldurun')
      return
    }

    setCalculatingMaas(true)
    setError(null)

    try {
      const toplamTutar = parseFloat(maasHesaplama.toplamTutar)
      if (isNaN(toplamTutar) || toplamTutar <= 0) {
        throw new Error('Geçerli bir toplam tutar giriniz')
      }

      // Ayın ilk ve son gününü hesapla
      const ayNumarasi = parseInt(maasHesaplama.ay)
      const yil = parseInt(maasHesaplama.yil)
      const baslangicTarih = `${yil}-${ayNumarasi.toString().padStart(2, '0')}-01`
      const sonGun = new Date(yil, ayNumarasi, 0).getDate()
      const bitisTarih = `${yil}-${ayNumarasi.toString().padStart(2, '0')}-${sonGun.toString().padStart(2, '0')}`

      // Tüm PT'leri çek
      const { data: ptList, error: ptError } = await supabase
        .from('uyeler')
        .select('id, ad_soyad')
        .eq('rol', 'pt')

      if (ptError) throw ptError
      if (!ptList || ptList.length === 0) {
        throw new Error('PT bulunamadı')
      }

      // Her PT için o ayki ders sayısını hesapla (bireysel + grup dersleri)
      const ptDersSayilari: Array<{ pt_id: string; pt_adi: string; ders_sayisi: number }> = []

      for (const pt of ptList) {
        // Bireysel dersler (pt_seanslari tablosunda pt_id ile)
        const { count: bireyselDersSayisi } = await supabase
          .from('pt_seanslari')
          .select('*', { count: 'exact', head: true })
          .eq('pt_id', pt.id)
          .gte('baslangic_saati', `${baslangicTarih}T00:00:00`)
          .lte('baslangic_saati', `${bitisTarih}T23:59:59`)

        // Grup dersleri (ders_oturumlari tablosunda pt_id ile)
        const { count: grupDersSayisi } = await supabase
          .from('ders_oturumlari')
          .select('*', { count: 'exact', head: true })
          .eq('pt_id', pt.id)
          .gte('baslangic_saati', `${baslangicTarih}T00:00:00`)
          .lte('baslangic_saati', `${bitisTarih}T23:59:59`)

        const toplamDers = (bireyselDersSayisi || 0) + (grupDersSayisi || 0)
        ptDersSayilari.push({
          pt_id: pt.id,
          pt_adi: pt.ad_soyad || 'Bilinmeyen',
          ders_sayisi: toplamDers,
        })
      }

      // Toplam ders sayısını hesapla
      const toplamDersSayisi = ptDersSayilari.reduce((sum, pt) => sum + pt.ders_sayisi, 0)

      if (toplamDersSayisi === 0) {
        throw new Error('Seçilen ayda hiç ders bulunamadı')
      }

      // Her PT için maaş hesapla ve güncelle/ekle
      const ayIsimleri = ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
      const ayIsmi = ayIsimleri[ayNumarasi]

      for (const pt of ptDersSayilari) {
        const oran = pt.ders_sayisi / toplamDersSayisi
        const ptMaasi = toplamTutar * oran

        // Mevcut maaş kaydını bul (aynı ay, aynı PT için)
        const maasTarih = `${yil}-${ayNumarasi.toString().padStart(2, '0')}-05`
        const aciklama = `${pt.pt_adi} ${ayIsmi} Ayı Maaş Ödemesi`

        const { data: mevcutMaas } = await supabase
          .from('giderler')
          .select('id')
          .eq('tur', 'Maaş')
          .eq('tarih', maasTarih)
          .ilike('aciklama', `%${pt.pt_adi}%${ayIsmi}%`)

        if (mevcutMaas && mevcutMaas.length > 0) {
          // Mevcut kaydı güncelle
          const { error: updateError } = await supabase
            .from('giderler')
            .update({
              tutar: ptMaasi,
              aciklama: aciklama,
            })
            .eq('id', mevcutMaas[0].id)

          if (updateError) {
            console.error(`${pt.pt_adi} için güncelleme hatası:`, updateError)
          }
        } else {
          // Yeni kayıt ekle
          const { error: insertError } = await supabase.from('giderler').insert({
            tur: 'Maaş',
            tutar: ptMaasi,
            tarih: maasTarih,
            aciklama: aciklama,
          })

          if (insertError) {
            console.error(`${pt.pt_adi} için ekleme hatası:`, insertError)
          }
        }
      }

      // Modalı kapat ve listeyi yenile
      setShowMaasModal(false)
      setMaasHesaplama({
        ay: '',
        yil: new Date().getFullYear().toString(),
        toplamTutar: '70000',
      })
      await fetchGiderler()

      alert(`Maaşlar başarıyla hesaplandı ve güncellendi!\n\nToplam ders: ${toplamDersSayisi}\n${ptDersSayilari.map(pt => `${pt.pt_adi}: ${pt.ders_sayisi} ders`).join('\n')}`)
    } catch (err: any) {
      console.error('Maaş hesaplama hatası:', err)
      setError(err.message || 'Maaş hesaplanırken bir hata oluştu')
    } finally {
      setCalculatingMaas(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-gray-400">Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4 lg:px-6">
          <h1 className="text-xl font-bold text-white">FitFlow - Giderler</h1>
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
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Giderler
              </div>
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
                <p className="text-sm text-red-300">Bağlantı hatası: {error}</p>
              </div>
            )}

            {/* Yeni Gider Ekle Butonu */}
            <div className="mb-3 flex justify-end">
              <button
                onClick={() => {
                  if (showForm) {
                    handleCancel()
                  } else {
                    setShowForm(true)
                    setEditingId(null)
                  }
                }}
                className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
              >
                {showForm ? 'İptal' : 'Yeni Gider Ekle'}
              </button>
            </div>

            {/* Yeni Gider Ekle / Düzenle Formu */}
            {showForm && (
              <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-white">
                  {editingId ? 'Gider Düzenle' : 'Yeni Gider Ekle'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label htmlFor="tur" className="block text-xs font-medium text-gray-300">
                        Gider Türü *
                      </label>
                      <select
                        id="tur"
                        required
                        value={formData.tur}
                        onChange={(e) => setFormData({ ...formData, tur: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Tür Seçin</option>
                        <option value="Yeme İçme">Yeme İçme</option>
                        <option value="Elektrik Faturası">Elektrik Faturası</option>
                        <option value="Su Faturası">Su Faturası</option>
                        <option value="Doğalgaz Faturası">Doğalgaz Faturası</option>
                        <option value="İnternet Faturası">İnternet Faturası</option>
                        <option value="Temizlik">Temizlik</option>
                        <option value="Bakım Onarım">Bakım Onarım</option>
                        <option value="Kira">Kira</option>
                        <option value="Maaş">Maaş</option>
                        <option value="Diğer">Diğer</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="tutar" className="block text-xs font-medium text-gray-300">
                        Tutar (₺) *
                      </label>
                      <input
                        type="number"
                        id="tutar"
                        required
                        step="0.01"
                        min="0"
                        value={formData.tutar}
                        onChange={(e) => setFormData({ ...formData, tutar: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="0.00"
                      />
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

                    <div className="md:col-span-3">
                      <label htmlFor="aciklama" className="block text-xs font-medium text-gray-300">
                        Açıklama (Opsiyonel)
                      </label>
                      <textarea
                        id="aciklama"
                        rows={2}
                        value={formData.aciklama}
                        onChange={(e) => setFormData({ ...formData, aciklama: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Gider hakkında açıklama..."
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleCancel}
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

            <div className="rounded-lg bg-gray-900 border border-gray-800 p-4 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-white">Giderler</h2>

              {loadingData ? (
                <p className="text-gray-400">Yükleniyor...</p>
              ) : giderler.length === 0 ? (
                <p className="text-gray-400 text-center py-8">Henüz gider bulunmuyor</p>
              ) : (
                <div className="space-y-6">
                  {(() => {
                    // Giderleri türlerine göre grupla
                    const groupedGiderler = giderler.reduce((acc, gider) => {
                      const tur = gider.tur || 'Diğer'
                      if (!acc[tur]) {
                        acc[tur] = []
                      }
                      acc[tur].push(gider)
                      return acc
                    }, {} as Record<string, Gider[]>)

                    // Türleri alfabetik sırala
                    const sortedTurler = Object.keys(groupedGiderler).sort()

                    return sortedTurler.map((tur) => {
                      const turGiderleri = groupedGiderler[tur]
                      const toplamTutar = turGiderleri.reduce((sum, gider) => sum + (gider.tutar || 0), 0)
                      const giderSayisi = turGiderleri.length

                      return (
                        <div key={tur} className="border border-gray-700 rounded-lg overflow-hidden">
                          {/* Grup Başlığı */}
                          <div className="bg-gray-800 px-4 py-3 border-b border-gray-700">
                            <div className="flex items-center justify-between">
                              <div>
                                <h3 className="text-sm font-semibold text-white">{tur}</h3>
                                <p className="text-xs text-gray-400 mt-1">{giderSayisi} gider kaydı</p>
                              </div>
                              <div className="flex items-center gap-3">
                                {tur === 'Maaş' && (
                                  <button
                                    onClick={() => setShowMaasModal(true)}
                                    className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                                  >
                                    Maaş Hesapla
                                  </button>
                                )}
                                <div className="text-right">
                                  <p className="text-sm font-medium text-red-400">Toplam</p>
                                  <p className="text-lg font-bold text-red-400">{formatTutar(toplamTutar)}</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Grup İçeriği - Tablo */}
                          <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-700">
                              <thead className="bg-gray-800/50">
                                <tr>
                                  <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                                    Tarih
                                  </th>
                                  <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                                    Tutar
                                  </th>
                                  <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                                    Açıklama
                                  </th>
                                  <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                                    İşlem
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-700 bg-gray-900">
                                {turGiderleri.map((gider) => (
                                  <tr key={gider.id} className="hover:bg-gray-800/50 transition-colors">
                                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-300">
                                      {formatDate(gider.tarih)}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-red-400">
                                      {formatTutar(gider.tutar)}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-400 max-w-xs truncate">
                                      {gider.aciklama || '-'}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-400">
                                      <div className="flex gap-2">
                                        <button
                                          onClick={() => handleEdit(gider)}
                                          disabled={deletingId === gider.id || editingId === gider.id}
                                          className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                          Düzenle
                                        </button>
                                        <button
                                          onClick={() => handleDelete(gider.id)}
                                          disabled={deletingId === gider.id || editingId === gider.id}
                                          className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                          {deletingId === gider.id ? 'Siliniyor...' : 'Sil'}
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )
                    })
                  })()}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Maaş Hesaplama Modalı */}
      {showMaasModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-gray-900 border border-gray-800 p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">Maaş Hesaplama</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Ay *
                </label>
                <select
                  value={maasHesaplama.ay}
                  onChange={(e) => setMaasHesaplama({ ...maasHesaplama, ay: e.target.value })}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                >
                  <option value="">Ay Seçin</option>
                  <option value="1">Ocak</option>
                  <option value="2">Şubat</option>
                  <option value="3">Mart</option>
                  <option value="4">Nisan</option>
                  <option value="5">Mayıs</option>
                  <option value="6">Haziran</option>
                  <option value="7">Temmuz</option>
                  <option value="8">Ağustos</option>
                  <option value="9">Eylül</option>
                  <option value="10">Ekim</option>
                  <option value="11">Kasım</option>
                  <option value="12">Aralık</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Yıl *
                </label>
                <input
                  type="number"
                  value={maasHesaplama.yil}
                  onChange={(e) => setMaasHesaplama({ ...maasHesaplama, yil: e.target.value })}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  placeholder="2024"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Toplam Maaş Tutarı (₺) *
                </label>
                <input
                  type="number"
                  value={maasHesaplama.toplamTutar}
                  onChange={(e) => setMaasHesaplama({ ...maasHesaplama, toplamTutar: e.target.value })}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  placeholder="70000"
                  step="0.01"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Bu tutar, PT'lerin ders sayılarına göre oransal olarak dağıtılacaktır.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowMaasModal(false)
                  setMaasHesaplama({
                    ay: '',
                    yil: new Date().getFullYear().toString(),
                    toplamTutar: '70000',
                  })
                }}
                className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700"
              >
                İptal
              </button>
              <button
                onClick={handleMaasHesapla}
                disabled={calculatingMaas || !maasHesaplama.ay || !maasHesaplama.yil || !maasHesaplama.toplamTutar}
                className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {calculatingMaas ? 'Hesaplanıyor...' : 'Hesapla ve Güncelle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

