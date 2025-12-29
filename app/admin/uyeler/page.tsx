'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Uye = {
  id: string
  ad_soyad: string | null
  email: string | null
  rol: string | null
  created_at?: string | null
  dogum_tarihi?: string | null
  cinsiyet?: string | null
}

type UyeDetay = Uye & {
  pt_seans_sayisi?: number
  grup_dersi_sayisi?: number
  aktif_uyelik?: boolean
  toplam_harcama?: number
}

type SortField = 'ad_soyad' | 'email' | 'rol' | 'created_at'
type SortOrder = 'asc' | 'desc'

export default function UyelerPage() {
  const { user, role, loading } = useAuth('admin')
  const router = useRouter()
  const [uyeler, setUyeler] = useState<UyeDetay[]>([])
  const [filteredUyeler, setFilteredUyeler] = useState<UyeDetay[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUyeForm, setShowUyeForm] = useState(false)
  const [submittingUye, setSubmittingUye] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  
  // Filtreler
  const [searchTerm, setSearchTerm] = useState('')
  const [rolFiltresi, setRolFiltresi] = useState<string>('all')
  const [sortField, setSortField] = useState<SortField>('ad_soyad')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  
  // Sayfalama
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  
  // İstatistikler
  const [istatistikler, setIstatistikler] = useState({
    toplam: 0,
    uye: 0,
    pt: 0,
    admin: 0,
  })
  
  const [uyeFormData, setUyeFormData] = useState({
    ad_soyad: '',
    email: '',
    password: '',
    rol: 'uye',
    dogum_tarihi: '',
    cinsiyet: '',
  })
  const [syncing, setSyncing] = useState(false)
  const [syncStatus, setSyncStatus] = useState<{
    total?: number
    inAuth?: number
    missing?: number
    synced?: number
    failed?: number
  } | null>(null)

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
      fetchUyeler()
    }
  }, [user, role, loading, router])

  useEffect(() => {
    applyFiltersAndSort()
  }, [uyeler, searchTerm, rolFiltresi, sortField, sortOrder])

  const fetchUyeler = async () => {
    try {
      setLoadingData(true)
      setError(null)

      const { data, error: uyelerErr } = await supabase
        .from('uyeler')
        .select('*')
        .order('ad_soyad', { ascending: true })

      if (uyelerErr) {
        console.error('Uyeler fetch error:', uyelerErr)
        throw uyelerErr
      }

      if (data) {
        // Her üye için ek bilgileri çek
        const uyelerWithDetails = await Promise.all(
          (data as Uye[]).map(async (uye) => {
            const detaylar = await fetchUyeDetaylari(uye.id, uye.rol)
            return { ...uye, ...detaylar }
          })
        )

        setUyeler(uyelerWithDetails as UyeDetay[])
        
        // İstatistikleri hesapla
        const stats = {
          toplam: uyelerWithDetails.length,
          uye: uyelerWithDetails.filter((u) => u.rol === 'uye').length,
          pt: uyelerWithDetails.filter((u) => u.rol === 'pt').length,
          admin: uyelerWithDetails.filter((u) => u.rol === 'admin').length,
        }
        setIstatistikler(stats)
      } else {
        setUyeler([])
      }
    } catch (err: any) {
      console.error('Error fetching uyeler:', err)
      setError(`Bağlantı hatası: ${err.message}`)
    } finally {
      setLoadingData(false)
    }
  }

  const fetchUyeDetaylari = async (uyeId: string, rol: string | null) => {
    try {
      let ptSeansSayisi = 0
      let grupDersSayisi = 0
      let toplamHarcama = 0

      if (rol === 'pt') {
        // PT ise: eğitmen olduğu dersleri say
        // Bireysel dersler (PT seansları) - pt_id ile
        const { count: ptSeansCount } = await supabase
          .from('pt_seanslari')
          .select('*', { count: 'exact', head: true })
          .eq('pt_id', uyeId)

        // Grup dersleri - ders_oturumlari tablosunda pt_id ile
        const { count: grupDersCount } = await supabase
          .from('ders_oturumlari')
          .select('*', { count: 'exact', head: true })
          .eq('pt_id', uyeId)

        ptSeansSayisi = ptSeansCount || 0
        grupDersSayisi = grupDersCount || 0

        // PT'ler için harcama hesaplama (eğitmen oldukları için gelir sayılabilir ama burada harcama 0)
        toplamHarcama = 0
      } else {
        // Normal üye ise: katıldığı dersleri say
        // PT seans sayısı (katıldığı)
        const { count: ptSeansCount } = await supabase
          .from('pt_seanslari')
          .select('*', { count: 'exact', head: true })
          .eq('uye_id', uyeId)

        // Grup dersi sayısı (katıldığı)
        const { count: grupDersCount } = await supabase
          .from('grup_rezervasyonlari')
          .select('*', { count: 'exact', head: true })
          .eq('uye_id', uyeId)

        ptSeansSayisi = ptSeansCount || 0
        grupDersSayisi = grupDersCount || 0

        // Toplam harcama (PT seansları + grup dersleri)
        const { data: ptSeanslar } = await supabase
          .from('pt_seanslari')
          .select('ucret, durum')
          .eq('uye_id', uyeId)
          .eq('durum', 'onaylandi')

        const toplamPTGelir = ptSeanslar?.reduce((sum, s) => sum + Number(s.ucret || 0), 0) || 0
        const grupDersGelir = (grupDersCount || 0) * 200 // Grup dersi sabit ücreti
        toplamHarcama = toplamPTGelir + grupDersGelir
      }

      return {
        pt_seans_sayisi: ptSeansSayisi,
        grup_dersi_sayisi: grupDersSayisi,
        aktif_uyelik: false,
        toplam_harcama: toplamHarcama,
      }
    } catch (err) {
      console.error('Uye detayları fetch error:', err)
      return {
        pt_seans_sayisi: 0,
        grup_dersi_sayisi: 0,
        aktif_uyelik: false,
        toplam_harcama: 0,
      }
    }
  }

  const applyFiltersAndSort = () => {
    let filtered = [...uyeler]

    // Arama filtresi
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (uye) =>
          uye.ad_soyad?.toLowerCase().includes(term) ||
          uye.email?.toLowerCase().includes(term)
      )
    }

    // Rol filtresi
    if (rolFiltresi !== 'all') {
      filtered = filtered.filter((uye) => uye.rol === rolFiltresi)
    }

    // Sıralama
    filtered.sort((a, b) => {
      let aVal: any = a[sortField]
      let bVal: any = b[sortField]

      if (sortField === 'created_at') {
        // created_at varsa kullan, yoksa id'yi kullan (id genellikle zaman sırasına göre artar)
        aVal = aVal ? new Date(aVal).getTime() : ((a as any).id || '')
        bVal = bVal ? new Date(bVal).getTime() : ((b as any).id || '')
      } else if (aVal && bVal) {
        aVal = aVal.toString().toLowerCase()
        bVal = bVal.toString().toLowerCase()
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0
      } else {
        return aVal < bVal ? 1 : aVal > bVal ? -1 : 0
      }
    })

    setFilteredUyeler(filtered)
    setCurrentPage(1) // Filtre değiştiğinde ilk sayfaya dön
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  const handleEdit = (uye: UyeDetay) => {
    setEditingId(uye.id)
    setUyeFormData({
      ad_soyad: uye.ad_soyad || '',
      email: uye.email || '',
      password: '',
      rol: uye.rol || 'uye',
      dogum_tarihi: uye.dogum_tarihi || '',
      cinsiyet: uye.cinsiyet || '',
    })
    setShowUyeForm(true)
  }

  const handleDelete = async (uyeId: string, adSoyad: string | null) => {
    if (!confirm(`${adSoyad || 'Bu üyeyi'} silmek istediğinize emin misiniz? Bu işlem geri alınamaz. Kullanıcı hem veritabanından hem de Auth'tan silinecektir.`)) {
      return
    }

    try {
      setError(null)
      
      // API endpoint üzerinden sil (hem veritabanı hem Auth)
      const response = await fetch(`/api/admin/delete-user?userId=${uyeId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Üye silinirken bir hata oluştu')
      }

      // Başarılı - listeyi yenile
      await fetchUyeler()
    } catch (err: any) {
      console.error('Üye silme hatası:', err)
      setError(err.message || 'Üye silinirken bir hata oluştu')
    }
  }

  const checkSyncStatus = async () => {
    try {
      setSyncing(true)
      setError(null)

      const response = await fetch('/api/admin/sync-users', {
        method: 'GET',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Durum kontrol edilemedi')
      }

      setSyncStatus(data)
    } catch (err: any) {
      console.error('Sync status check error:', err)
      setError(err.message || 'Durum kontrol edilirken bir hata oluştu')
    } finally {
      setSyncing(false)
    }
  }

  const handleSyncUsers = async () => {
    if (!confirm('uyeler tablosundaki tüm üyeleri Auth\'a senkronize etmek istediğinize emin misiniz? Eksik olanlar otomatik olarak eklenecektir.')) {
      return
    }

    try {
      setSyncing(true)
      setError(null)
      setSyncStatus(null)

      const response = await fetch('/api/admin/sync-users', {
        method: 'POST',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Senkronizasyon başarısız')
      }

      setSyncStatus(data)
      
      // Başarılı olursa listeyi yenile
      if (data.synced > 0) {
        await fetchUyeler()
      }
    } catch (err: any) {
      console.error('Sync users error:', err)
      setError(err.message || 'Senkronizasyon sırasında bir hata oluştu')
    } finally {
      setSyncing(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittingUye(true)
    setError(null)

    try {
      if (editingId) {
        // Düzenleme - ad_soyad, email, rol, doğum tarihi ve cinsiyet güncellenebilir
        const updateData: any = {
          ad_soyad: uyeFormData.ad_soyad,
          email: uyeFormData.email,
          rol: uyeFormData.rol,
        }

        // Doğum tarihi ve cinsiyet - boş string ise null, değilse değeri gönder
        if (uyeFormData.dogum_tarihi && uyeFormData.dogum_tarihi.trim() !== '') {
          updateData.dogum_tarihi = uyeFormData.dogum_tarihi
        } else {
          updateData.dogum_tarihi = null
        }

        if (uyeFormData.cinsiyet && uyeFormData.cinsiyet.trim() !== '') {
          updateData.cinsiyet = uyeFormData.cinsiyet
        } else {
          updateData.cinsiyet = null
        }

        console.log('Form verileri:', uyeFormData)
        console.log('Güncellenecek veri:', updateData)
        console.log('Güncellenecek ID:', editingId)

        const { data: updateResult, error: updateError } = await supabase
          .from('uyeler')
          .update(updateData)
          .eq('id', editingId)
          .select()

        if (updateError) {
          console.error('Update error:', updateError)
          console.error('Update data that failed:', updateData)
          console.error('Editing ID:', editingId)
          
          // RLS hatası olabilir
          if (updateError.message?.includes('permission') || updateError.message?.includes('policy') || updateError.message?.includes('RLS')) {
            throw new Error(`Güncelleme yetkisi yok. Lütfen Supabase RLS politikalarını kontrol edin. Hata: ${updateError.message}`)
          }
          
          throw new Error(`Güncelleme hatası: ${updateError.message}`)
        }
        
        if (!updateResult || updateResult.length === 0) {
          console.warn('Güncelleme sonucu boş geldi')
          throw new Error('Güncelleme başarısız: Veri güncellenemedi')
        }
        
        console.log('Güncelleme sonucu:', updateResult)
        console.log('Başarıyla güncellendi:', editingId)
      } else {
        // Yeni üye ekleme
        const response = await fetch('/api/admin/create-user', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ad_soyad: uyeFormData.ad_soyad,
            email: uyeFormData.email,
            password: uyeFormData.password,
            rol: uyeFormData.rol,
            dogum_tarihi: uyeFormData.dogum_tarihi || null,
            cinsiyet: uyeFormData.cinsiyet || null,
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Üye eklenirken bir hata oluştu')
        }
      }

      // Formu sıfırla ve kapat
      setUyeFormData({
        ad_soyad: '',
        email: '',
        password: '',
        rol: 'uye',
        dogum_tarihi: '',
        cinsiyet: '',
      })
      setShowUyeForm(false)
      setEditingId(null)

      // Üyeleri yenile
      await fetchUyeler()
    } catch (err: any) {
      console.error('Üye işlemi hatası:', err)
      setError(err.message || 'İşlem sırasında bir hata oluştu')
    } finally {
      setSubmittingUye(false)
    }
  }

  const handleExportCSV = () => {
    let csv = 'Ad Soyad,Email,Rol,Kayıt Tarihi,PT Seans Sayısı,Grup Dersi Sayısı,Toplam Harcama\n'
    
    filteredUyeler.forEach((uye) => {
      csv += `${uye.ad_soyad || ''},${uye.email || ''},${getRolLabel(uye.rol)},${formatDate(getDateField(uye))},${uye.pt_seans_sayisi || 0},${uye.grup_dersi_sayisi || 0},${uye.toplam_harcama || 0}\n`
    })

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `uyeler_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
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
      return '-'
    }
  }

  const getDateField = (uye: UyeDetay): string | null => {
    // created_at veya updated_at varsa kullan, yoksa null döndür
    return (uye as any).created_at || (uye as any).updated_at || null
  }

  const getRolLabel = (rol: string | null): string => {
    if (rol === 'admin') return 'Admin'
    if (rol === 'pt') return 'PT'
    if (rol === 'uye') return 'Üye'
    return rol || '-'
  }

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return '↕️'
    return sortOrder === 'asc' ? '↑' : '↓'
  }

  // Sayfalama hesaplamaları
  const totalPages = Math.ceil(filteredUyeler.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentUyeler = filteredUyeler.slice(startIndex, endIndex)

  if (loading || loadingData) {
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
          <h1 className="text-xl font-bold text-white">FitFlow - Üyeler</h1>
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
              <div className="w-full rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-left text-sm font-semibold text-white">
                Üyeler
              </div>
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
              <div className="mb-4 rounded-md bg-red-900/30 border border-red-800 p-3">
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {/* İstatistikler */}
            <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
              <div className="rounded-lg border border-gray-800 bg-gray-900 p-3 shadow-sm">
                <h3 className="text-xs font-medium text-gray-400">Toplam</h3>
                <p className="mt-1 text-xl font-bold text-white">{istatistikler.toplam}</p>
              </div>
              <div className="rounded-lg border border-gray-800 bg-gray-900 p-3 shadow-sm">
                <h3 className="text-xs font-medium text-gray-400">Üye</h3>
                <p className="mt-1 text-xl font-bold text-green-400">{istatistikler.uye}</p>
              </div>
              <div className="rounded-lg border border-gray-800 bg-gray-900 p-3 shadow-sm">
                <h3 className="text-xs font-medium text-gray-400">PT</h3>
                <p className="mt-1 text-xl font-bold text-indigo-400">{istatistikler.pt}</p>
              </div>
              <div className="rounded-lg border border-gray-800 bg-gray-900 p-3 shadow-sm">
                <h3 className="text-xs font-medium text-gray-400">Admin</h3>
                <p className="mt-1 text-xl font-bold text-purple-400">{istatistikler.admin}</p>
              </div>
            </div>

            {/* Filtreler ve Aksiyonlar */}
            <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                {/* Arama */}
                <div className="flex-1 min-w-[200px]">
                  <input
                    type="text"
                    placeholder="Ad soyad veya email ile ara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                  />
                </div>

                {/* Rol Filtresi */}
                <div>
                  <select
                    value={rolFiltresi}
                    onChange={(e) => setRolFiltresi(e.target.value)}
                    className="rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                  >
                    <option value="all">Tüm Roller</option>
                    <option value="uye">Üye</option>
                    <option value="pt">PT</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                {/* Export Butonu */}
                <button
                  onClick={handleExportCSV}
                  className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                >
                  CSV İndir
                </button>

                {/* Yeni Üye Ekle Butonu */}
                <button
                  onClick={() => {
                    setShowUyeForm(!showUyeForm)
                    setEditingId(null)
                    setUyeFormData({
                      ad_soyad: '',
                      email: '',
                      password: '',
                      rol: 'uye',
                      dogum_tarihi: '',
                      cinsiyet: '',
                    })
                  }}
                  className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                >
                  {showUyeForm ? 'İptal' : '+ Yeni Üye Ekle'}
                </button>
              </div>

              {/* Sonuç sayısı */}
              <div className="mt-2 text-xs text-gray-400">
                {filteredUyeler.length} üye gösteriliyor
              </div>

              {/* Senkronizasyon Durumu */}
              {syncStatus && (
                <div className={`mt-3 rounded-md p-3 ${
                  syncStatus.missing === 0 || (syncStatus.synced !== undefined && syncStatus.failed === 0)
                    ? 'bg-green-900/30 border border-green-800'
                    : 'bg-yellow-900/30 border border-yellow-800'
                }`}>
                  <h3 className="text-xs font-semibold text-white mb-2">
                    {syncStatus.synced !== undefined ? 'Senkronizasyon Sonucu' : 'Auth Durumu'}
                  </h3>
                  <div className="text-xs text-gray-300 space-y-1">
                    <p>Toplam Üye: <span className="font-semibold text-white">{syncStatus.total || 0}</span></p>
                    {syncStatus.inAuth !== undefined && (
                      <p>Auth'ta Mevcut: <span className="font-semibold text-green-400">{syncStatus.inAuth}</span></p>
                    )}
                    {syncStatus.missing !== undefined && syncStatus.missing > 0 && (
                      <p>Auth'ta Eksik: <span className="font-semibold text-red-400">{syncStatus.missing}</span></p>
                    )}
                    {syncStatus.synced !== undefined && (
                      <>
                        <p>Başarıyla Eklendi: <span className="font-semibold text-green-400">{syncStatus.synced}</span></p>
                        {syncStatus.failed !== undefined && syncStatus.failed > 0 && (
                          <p>Başarısız: <span className="font-semibold text-red-400">{syncStatus.failed}</span></p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Yeni Üye Ekle/Düzenle Formu */}
            {showUyeForm && (
              <div className="mb-3 rounded-lg border border-gray-800 bg-gray-900 p-4 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-white">
                  {editingId ? 'Üye Düzenle' : 'Yeni Üye Ekle'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label htmlFor="ad_soyad" className="block text-xs font-medium text-gray-300">
                        Ad Soyad *
                      </label>
                      <input
                        type="text"
                        id="ad_soyad"
                        required
                        value={uyeFormData.ad_soyad}
                        onChange={(e) => setUyeFormData({ ...uyeFormData, ad_soyad: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="Örn: Ahmet Yılmaz"
                      />
                    </div>

                    <div>
                      <label htmlFor="email" className="block text-xs font-medium text-gray-300">
                        Email *
                      </label>
                      <input
                        type="email"
                        id="email"
                        required
                        value={uyeFormData.email}
                        onChange={(e) => setUyeFormData({ ...uyeFormData, email: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                        placeholder="ornek@email.com"
                      />
                    </div>

                    {!editingId && (
                      <div>
                        <label htmlFor="password" className="block text-xs font-medium text-gray-300">
                          Şifre *
                        </label>
                        <input
                          type="password"
                          id="password"
                          required={!editingId}
                          minLength={6}
                          value={uyeFormData.password}
                          onChange={(e) => setUyeFormData({ ...uyeFormData, password: e.target.value })}
                          className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500 placeholder-gray-500"
                          placeholder="En az 6 karakter"
                        />
                      </div>
                    )}

                    <div>
                      <label htmlFor="rol" className="block text-xs font-medium text-gray-300">
                        Rol *
                      </label>
                      <select
                        id="rol"
                        required
                        value={uyeFormData.rol}
                        onChange={(e) => setUyeFormData({ ...uyeFormData, rol: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="uye">Üye</option>
                        <option value="pt">PT (Personal Trainer)</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="dogum_tarihi" className="block text-xs font-medium text-gray-300">
                        Doğum Tarihi
                      </label>
                      <input
                        type="date"
                        id="dogum_tarihi"
                        value={uyeFormData.dogum_tarihi}
                        onChange={(e) => setUyeFormData({ ...uyeFormData, dogum_tarihi: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="cinsiyet" className="block text-xs font-medium text-gray-300">
                        Cinsiyet
                      </label>
                      <select
                        id="cinsiyet"
                        value={uyeFormData.cinsiyet}
                        onChange={(e) => setUyeFormData({ ...uyeFormData, cinsiyet: e.target.value })}
                        className="mt-1 block w-full rounded-md border border-gray-700 bg-gray-800 text-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-purple-500"
                      >
                        <option value="">Seçiniz</option>
                        <option value="Erkek">Erkek</option>
                        <option value="Kadın">Kadın</option>
                        <option value="Diğer">Diğer</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUyeForm(false)
                        setEditingId(null)
                        setUyeFormData({
                          ad_soyad: '',
                          email: '',
                          password: '',
                          rol: 'uye',
                          dogum_tarihi: '',
                          cinsiyet: '',
                        })
                      }}
                      className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={submittingUye}
                      className="rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      {submittingUye ? 'Kaydediliyor...' : editingId ? 'Güncelle' : 'Üye Ekle'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Üyeler Tablosu */}
            <div className="rounded-lg bg-gray-900 border border-gray-800 shadow-sm">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-base font-semibold text-white">Tüm Üyeler</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead className="bg-gray-800">
                    <tr>
                      <th
                        onClick={() => handleSort('ad_soyad')}
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300 cursor-pointer hover:bg-gray-700"
                      >
                        <div className="flex items-center gap-2">
                          Ad Soyad {getSortIcon('ad_soyad')}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort('email')}
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300 cursor-pointer hover:bg-gray-700"
                      >
                        <div className="flex items-center gap-2">
                          Email {getSortIcon('email')}
                        </div>
                      </th>
                      <th
                        onClick={() => handleSort('rol')}
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300 cursor-pointer hover:bg-gray-700"
                      >
                        <div className="flex items-center gap-2">
                          Rol {getSortIcon('rol')}
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        İstatistikler
                      </th>
                      <th
                        onClick={() => handleSort('created_at')}
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300 cursor-pointer hover:bg-gray-700"
                      >
                        <div className="flex items-center gap-2">
                          Kayıt Tarihi {getSortIcon('created_at')}
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-300">
                        İşlemler
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700 bg-gray-900">
                    {currentUyeler.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-4 text-center text-sm text-gray-400">
                          {searchTerm || rolFiltresi !== 'all'
                            ? 'Arama kriterlerinize uygun üye bulunamadı.'
                            : 'Henüz üye kaydı bulunmamaktadır.'}
                        </td>
                      </tr>
                    ) : (
                      currentUyeler.map((uye) => (
                        <tr key={uye.id} className="hover:bg-gray-800">
                          <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-white">
                            {uye.ad_soyad || '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {uye.email || '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            <span
                              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                uye.rol === 'admin'
                                  ? 'bg-purple-900/50 text-purple-300 border border-purple-700'
                                  : uye.rol === 'pt'
                                  ? 'bg-indigo-900/50 text-indigo-300 border border-indigo-700'
                                  : 'bg-green-900/50 text-green-300 border border-green-700'
                              }`}
                            >
                              {getRolLabel(uye.rol)}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-300">
                            <div className="flex flex-col gap-1">
                              {uye.rol === 'pt' ? (
                                <>
                                  <span>Bireysel Ders: {uye.pt_seans_sayisi || 0}</span>
                                  <span>Grup Dersi: {uye.grup_dersi_sayisi || 0}</span>
                                </>
                              ) : (
                                <>
                                  <span>PT Seans: {uye.pt_seans_sayisi || 0}</span>
                                  <span>Grup Dersi: {uye.grup_dersi_sayisi || 0}</span>
                                  <span className="font-medium text-white">
                                    Harcama: {uye.toplam_harcama?.toLocaleString('tr-TR') || 0} ₺
                                  </span>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-300">
                            {formatDate(getDateField(uye))}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-sm font-medium">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEdit(uye)}
                                className="text-indigo-400 hover:text-indigo-300"
                              >
                                Düzenle
                              </button>
                              <button
                                onClick={() => handleDelete(uye.id, uye.ad_soyad)}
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

              {/* Sayfalama */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-700 bg-gray-900 px-4 py-3 sm:px-6">
                  <div className="flex flex-1 justify-between sm:hidden">
                    <button
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 disabled:opacity-50"
                    >
                      Önceki
                    </button>
                    <button
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="relative ml-3 inline-flex items-center rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 disabled:opacity-50"
                    >
                      Sonraki
                    </button>
                  </div>
                  <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-300">
                        <span className="font-medium text-white">{startIndex + 1}</span> -{' '}
                        <span className="font-medium text-white">{Math.min(endIndex, filteredUyeler.length)}</span>{' '}
                        arası, toplam <span className="font-medium text-white">{filteredUyeler.length}</span> üye
                      </p>
                    </div>
                    <div>
                      <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                        <button
                          onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-700 hover:bg-gray-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                        >
                          Önceki
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                          if (
                            page === 1 ||
                            page === totalPages ||
                            (page >= currentPage - 1 && page <= currentPage + 1)
                          ) {
                            return (
                              <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                                  currentPage === page
                                    ? 'z-10 bg-purple-600 text-white focus:z-20'
                                    : 'text-gray-300 ring-1 ring-inset ring-gray-700 hover:bg-gray-800 focus:z-20 focus:outline-offset-0'
                                }`}
                              >
                                {page}
                              </button>
                            )
                          } else if (page === currentPage - 2 || page === currentPage + 2) {
                            return <span key={page} className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-500">...</span>
                          }
                          return null
                        })}
                        <button
                          onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                          className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-700 hover:bg-gray-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                        >
                          Sonraki
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
