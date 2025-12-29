'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Ders = {
  id: number
  ders_adi?: string | null
  aciklama?: string | null
  sure?: number | null
  kapasite?: number | null
  pt_id?: string | null
  baslangic_saati?: string | null
  bitis_saati?: string | null
  tarih?: string | null
  pt?: {
    ad_soyad: string | null
    email: string | null
  } | null
}

type PT = {
  id: string
  ad_soyad: string | null
}

export default function DerslerPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [dersler, setDersler] = useState<Ders[]>([])
  const [ptList, setPtList] = useState<PT[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    ders_adi: '',
    aciklama: '',
    kapasite: '',
    pt_id: '',
    baslangic_saati: '',
    bitis_saati: '',
    tarih: '',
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
      fetchPTList()
    }
  }, [user, role, loading, router])

  const fetchPTList = async () => {
    try {
      const { data, error: err } = await supabase
        .from('uyeler')
        .select('id, ad_soyad')
        .eq('rol', 'pt')
        .order('ad_soyad')

      if (err) {
        console.error('PT list fetch error:', err)
        return
      }

      if (data) {
        setPtList(data as PT[])
      }
    } catch (err) {
      console.error('PT list fetch error:', err)
    }
  }

  const fetchDersler = async () => {
    try {
      setLoadingData(true)
      setError(null)

      // Önce dersleri çek - tüm kolonları çek (baslangic_saati, bitis_saati ve tarih eklendi)
      // dersler tablosunda 'ders_adi' yok, 'ad' kolonu kullanılıyor
      // 'kapasite' yok, 'varsayilan_kapasite' kolonu kullanılıyor
      const { data: derslerData, error: derslerErr } = await supabase
        .from('dersler')
        .select('id, ad, aciklama, varsayilan_kapasite, pt_id, baslangic_saati, bitis_saati, tarih')
        .order('id', { ascending: false })

      if (derslerErr) {
        console.error('Dersler fetch error:', derslerErr)
        throw derslerErr
      }

      if (!derslerData || derslerData.length === 0) {
        console.log('No dersler data found')
        setDersler([])
        setLoadingData(false)
        return
      }

      // Tablodaki kolonları görmek için log
      console.log('Dersler sample data:', derslerData[0])
      console.log('Dersler columns:', Object.keys(derslerData[0] || {}))

      // Eğer pt_id varsa, PT bilgilerini çek
      const ptIds = [...new Set(derslerData.map((d: any) => d.pt_id).filter(Boolean))]
      
      let ptMap = new Map()
      if (ptIds.length > 0) {
        const { data: ptData, error: ptErr } = await supabase
          .from('uyeler')
          .select('id, ad_soyad, email')
          .in('id', ptIds)

        if (!ptErr && ptData) {
          ptData.forEach((pt: any) => {
            ptMap.set(pt.id, { ad_soyad: pt.ad_soyad, email: pt.email })
          })
        }
      }

      // Dersleri formatla
      const formattedData = derslerData.map((ders: any) => {
        // baslangic_saati ve bitis_saati TIME tipinde olabilir, string'e çevir
        let baslangic_saati: string | null = null
        let bitis_saati: string | null = null
        
        if (ders.baslangic_saati) {
          // TIME tipi zaten HH:MM:SS formatında string olarak gelir
          baslangic_saati = typeof ders.baslangic_saati === 'string' 
            ? ders.baslangic_saati.substring(0, 5) // Sadece HH:MM kısmını al
            : ders.baslangic_saati
        }
        
        if (ders.bitis_saati) {
          bitis_saati = typeof ders.bitis_saati === 'string'
            ? ders.bitis_saati.substring(0, 5) // Sadece HH:MM kısmını al
            : ders.bitis_saati
        }
        
        // Tarih bilgisini formatla
        let tarih: string | null = null
        if (ders.tarih) {
          try {
            // DATE tipi zaten YYYY-MM-DD formatında gelir
            tarih = typeof ders.tarih === 'string' 
              ? ders.tarih.split('T')[0] // Eğer timestamp formatında gelirse sadece tarih kısmını al
              : new Date(ders.tarih).toISOString().split('T')[0]
          } catch (e) {
            tarih = ders.tarih
          }
        }
        
        return {
          id: ders.id,
          ders_adi: ders.ad || ders.ders_adi || ders.adi || ders.isim || ders.name || null,
          aciklama: ders.aciklama || ders.description || null,
          sure: null, // dersler tablosunda sure kolonu yok
          kapasite: ders.varsayilan_kapasite || ders.kapasite || ders.capacity || ders.max_kapasite || null,
          pt_id: ders.pt_id || null,
          baslangic_saati: baslangic_saati,
          bitis_saati: bitis_saati,
          tarih: tarih,
          pt: ders.pt_id ? (ptMap.get(ders.pt_id) || null) : null,
        }
      })

      console.log('Formatted dersler data:', formattedData)
      setDersler(formattedData as Ders[])
    } catch (err: any) {
      console.error('Dersler fetch error:', err)
      setError(err.message || 'Dersler yüklenirken bir hata oluştu')
    } finally {
      setLoadingData(false)
    }
  }

  // Düzenleme için ders bilgilerini yükle
  const handleEdit = (ders: Ders) => {
    setEditingId(ders.id)
      setFormData({
        ders_adi: ders.ders_adi || '',
        aciklama: ders.aciklama || '',
        kapasite: ders.kapasite?.toString() || '',
        pt_id: ders.pt_id || '',
        baslangic_saati: ders.baslangic_saati || '',
        bitis_saati: ders.bitis_saati || '',
        tarih: ders.tarih || '',
      })
    setShowForm(true)
  }

  // Ders silme
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const handleDelete = async (id: number) => {
    if (!confirm('Bu dersi silmek istediğinizden emin misiniz?')) {
      return
    }

    try {
      const { error } = await supabase
        .from('dersler')
        .delete()
        .eq('id', id)

      if (error) throw error

      await fetchDersler()
    } catch (err: any) {
      console.error('Ders silme hatası:', err)
      setError(err.message || 'Ders silinirken bir hata oluştu')
    }
  }

  // Form submit (ekleme ve düzenleme)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const data: any = {
        ad: formData.ders_adi, // dersler tablosunda 'ad' kolonu kullanılıyor
        aciklama: formData.aciklama || null,
        varsayilan_kapasite: formData.kapasite ? parseInt(formData.kapasite) : null,
      }

      // Eğitmen seçildiyse ekle
      if (formData.pt_id) {
        data.pt_id = formData.pt_id
      }

      // Başlangıç saati
      if (formData.baslangic_saati) {
        data.baslangic_saati = formData.baslangic_saati
      }

      // Bitiş saati
      if (formData.bitis_saati) {
        data.bitis_saati = formData.bitis_saati
      }

      // Tarih bilgisi
      if (formData.tarih) {
        data.tarih = formData.tarih
      }

      let error
      if (editingId) {
        // Düzenleme
        const { error: updateError } = await supabase
          .from('dersler')
          .update(data)
          .eq('id', editingId)
        error = updateError
      } else {
        // Yeni ekleme
        const { error: insertError } = await supabase.from('dersler').insert(data)
        error = insertError
      }

      if (error) {
        throw error
      }

      // Formu sıfırla ve kapat
      setFormData({
        ders_adi: '',
        aciklama: '',
        kapasite: '',
        pt_id: '',
        baslangic_saati: '',
        bitis_saati: '',
        tarih: '',
      })
      setEditingId(null)
      setShowForm(false)
      
      // Listeyi yenile
      await fetchDersler()
    } catch (err: any) {
      console.error('Ders ekleme/düzenleme hatası:', err)
      setError(err.message || 'Ders kaydedilirken bir hata oluştu')
    } finally {
      setSubmitting(false)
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
          <h1 className="text-xl font-bold text-white">FitFlow - Dersler</h1>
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
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Dersler
              </div>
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

            {/* Yeni Ders Ekle Butonu */}
            <div className="mb-3 flex justify-end">
              <button
                onClick={() => setShowForm(!showForm)}
                className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
              >
                {showForm ? 'İptal' : 'Yeni Ders Ekle'}
              </button>
            </div>

            {/* Yeni Ders Ekle Formu */}
            {showForm && (
              <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-white">Yeni Ders Ekle</h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label htmlFor="ders_adi" className="block text-xs font-medium text-gray-300">
                        Ders Adı *
                      </label>
                      <input
                        type="text"
                        id="ders_adi"
                        required
                        value={formData.ders_adi}
                        onChange={(e) => setFormData({ ...formData, ders_adi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Örn: Pilates, Yoga, Zumba"
                      />
                    </div>


                    <div>
                      <label htmlFor="kapasite" className="block text-xs font-medium text-gray-300">
                        Kapasite (Opsiyonel)
                      </label>
                      <input
                        type="number"
                        id="kapasite"
                        min="1"
                        value={formData.kapasite}
                        onChange={(e) => setFormData({ ...formData, kapasite: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="20"
                      />
                    </div>

                    <div>
                      <label htmlFor="pt_id" className="block text-xs font-medium text-gray-300">
                        Eğitmen (Opsiyonel)
                      </label>
                      <select
                        id="pt_id"
                        value={formData.pt_id}
                        onChange={(e) => setFormData({ ...formData, pt_id: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Eğitmen Seçin (Opsiyonel)</option>
                        {ptList.map((pt) => (
                          <option key={pt.id} value={pt.id}>
                            {pt.ad_soyad || pt.id}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="baslangic_saati" className="block text-xs font-medium text-gray-300">
                        Başlangıç Saati (Opsiyonel)
                      </label>
                      <input
                        type="time"
                        id="baslangic_saati"
                        value={formData.baslangic_saati}
                        onChange={(e) => setFormData({ ...formData, baslangic_saati: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="bitis_saati" className="block text-xs font-medium text-gray-300">
                        Bitiş Saati (Opsiyonel)
                      </label>
                      <input
                        type="time"
                        id="bitis_saati"
                        value={formData.bitis_saati}
                        onChange={(e) => setFormData({ ...formData, bitis_saati: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="tarih" className="block text-xs font-medium text-gray-300">
                        Tarih (Opsiyonel)
                      </label>
                      <input
                        type="date"
                        id="tarih"
                        value={formData.tarih}
                        onChange={(e) => setFormData({ ...formData, tarih: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label htmlFor="aciklama" className="block text-xs font-medium text-gray-300">
                        Açıklama (Opsiyonel)
                      </label>
                      <textarea
                        id="aciklama"
                        rows={3}
                        value={formData.aciklama}
                        onChange={(e) => setFormData({ ...formData, aciklama: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Ders hakkında açıklama..."
                      />
                    </div>

                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false)
                        setEditingId(null)
                        setFormData({
                          ders_adi: '',
                          aciklama: '',
                          kapasite: '',
                          pt_id: '',
                          baslangic_saati: '',
                          bitis_saati: '',
                          tarih: '',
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
                      {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="rounded-lg bg-gray-900 border border-gray-800 p-4 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-white">Dersler</h2>

              {loadingData ? (
                <p className="text-gray-400">Yükleniyor...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-800">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Ders Adı
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Açıklama
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          Kapasite
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          PT
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                          İşlemler
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700 bg-gray-900">
                      {dersler.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-4 text-center text-sm text-gray-400">
                            Henüz ders bulunmuyor
                          </td>
                        </tr>
                      ) : (
                        dersler.map((ders) => (
                          <tr key={ders.id} className="hover:bg-gray-800 transition-colors">
                            <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-white">
                              {ders.ders_adi || '-'}
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-300 max-w-xs truncate">
                              {ders.aciklama || '-'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {ders.kapasite || '-'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                              {ders.pt?.ad_soyad || '-'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-sm">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleEdit(ders)}
                                  className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                                >
                                  Düzenle
                                </button>
                                <button
                                  onClick={() => handleDelete(ders.id)}
                                  className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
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
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

