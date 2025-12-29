# FitFlow - Spor Salonu Yönetim Sistemi

FitFlow, Next.js 14 App Router, TypeScript, Tailwind CSS ve Supabase kullanılarak geliştirilmiş bir spor salonu yönetim web uygulamasıdır.

## 🚀 Kurulum

### 1. Bağımlılıkları Yükle

```bash
npm install
```

### 2. Environment Variables

Proje kök dizininde `.env.local` dosyası oluşturun ve aşağıdaki değişkenleri ekleyin:

```env
NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"
```

**Önemli:** `.env.local` dosyasını manuel olarak oluşturmanız gerekiyor. Supabase projenizden değerleri alıp bu dosyaya ekleyin.

**Supabase Key'lerini Nereden Bulurum?**
1. Supabase Dashboard → Projenizi seçin
2. Settings → API bölümüne gidin
3. `NEXT_PUBLIC_SUPABASE_URL`: Project URL (örnek: `https://xxxxx.supabase.co`)
4. `NEXT_PUBLIC_SUPABASE_ANON_KEY`: `anon` `public` key (client-side kullanım için)
5. `SUPABASE_SERVICE_ROLE_KEY`: `service_role` `secret` key (server-side, admin işlemleri için - ASLA client-side'da kullanmayın!)

**Uyarı:** `SUPABASE_SERVICE_ROLE_KEY` çok hassastır ve sadece server-side API route'larda kullanılmalıdır. Bu key'i asla client-side kodda veya tarayıcıda kullanmayın!

### 3. Development Server'ı Başlat

```bash
npm run dev
```

Uygulama [http://localhost:3000](http://localhost:3000) adresinde çalışacaktır.

## 📁 Proje Yapısı

```
fitflow_deneme/
├── app/
│   ├── admin/          # Admin paneli
│   ├── login/          # Giriş sayfası
│   ├── pt/             # PT paneli
│   ├── uye/            # Üye paneli
│   ├── layout.tsx      # Ana layout
│   └── page.tsx        # Ana sayfa (login'e yönlendirir)
├── lib/
│   ├── hooks/
│   │   └── useAuth.ts  # Rol bazlı authentication hook
│   └── supabaseClient.ts  # Supabase client
└── .env.local          # Environment variables (manuel oluşturulmalı)
```

## 🔐 Kullanıcı Rolleri

Uygulama üç farklı kullanıcı rolü destekler:

- **admin**: Tüm üyeleri, üyelikleri ve ödemeleri görüntüleyebilir
- **pt**: Kendi PT seanslarını görüntüleyebilir
- **uye**: Kendi üyelik bilgileri, grup dersleri, PT seansları, ölçümler ve ödemelerini görüntüleyebilir

## 🗄️ Supabase Tabloları

Uygulama aşağıdaki Supabase tablolarını kullanır:

- `public.uyeler` - Kullanıcı bilgileri (id, ad_soyad, email, rol)
- `public.uyelikler` - Üyelik kayıtları
- `public.dersler` - Ders tanımları
- `public.ders_oturumlari` - Ders oturumları
- `public.pt_seanslari` - PT seansları
- `public.grup_rezervasyonlari` - Grup dersi rezervasyonları
- `public.olcumler` - Üye ölçümleri
- `public.gelirler` - Gelir kayıtları (üyelik ödemeleri, PT seans ödemeleri vb.)
- `public.giderler` - Gider kayıtları (faturalar, maaşlar, kira vb.)

**Önemli:** `gelirler` tablosunu oluşturmak için proje kök dizinindeki `supabase_gelirler_tablo.sql` dosyasını Supabase SQL Editor'de çalıştırın.

**Not:** Tabloların ve RLS (Row Level Security) ayarlarının Supabase tarafında yapılmış olduğu varsayılmaktadır.

## 🛠️ Teknolojiler

- **Next.js 14** - App Router
- **TypeScript** - Tip güvenliği
- **Tailwind CSS** - Styling
- **Supabase** - Backend ve Authentication

## 📝 Özellikler

### Login Sayfası (`/login`)
- Email ve şifre ile giriş
- Rol bazlı otomatik yönlendirme
- Hata mesajları

### Admin Paneli (`/admin`)
- Üyeler listesi
- Üyelikler listesi
- Ödemeler listesi
- Sidebar navigasyon

### PT Paneli (`/pt`)
- PT seansları listesi
- Üye bilgileri ile birlikte görüntüleme

### Üye Paneli (`/uye`)
- Üyelik bilgileri
- Grup dersleri
- PT seansları
- Ölçümler
- Ödemeler

## 🔒 Güvenlik

- Client-side rol bazlı koruma
- Supabase RLS ile veri güvenliği
- Authentication kontrolü

## 🚧 Build

Production build için:

```bash
npm run build
npm start
```

## 📄 Lisans

Bu proje özel bir projedir.
