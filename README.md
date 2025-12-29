# FitFlow - Spor Salonu Yönetim Sistemi

FitFlow, Next.js 14 App Router, TypeScript, Tailwind CSS ve Supabase kullanılarak geliştirilmiş bir spor salonu yönetim web uygulamasıdır.

## 📥 Projeyi İndirme ve Kurulum

### Arkadaşlarınız için Adım Adım Talimatlar:

#### 1. Projeyi GitHub'dan İndirin

**Seçenek A: Git ile klonlama (Önerilen)**
```bash
git clone https://github.com/ozturkceyda/fitflow.git
cd fitflow
```

**Seçenek B: ZIP olarak indirme**
1. https://github.com/ozturkceyda/fitflow adresine gidin
2. Yeşil "Code" butonuna tıklayın
3. "Download ZIP" seçeneğini seçin
4. ZIP dosyasını açın ve klasöre çıkarın
5. Terminal/Command Prompt'u açın ve klasöre gidin:
   ```bash
   cd fitflow
   ```

#### 2. Bağımlılıkları Yükleyin

Proje klasörüne girdikten sonra:

```bash
npm install
```

Bu işlem birkaç dakika sürebilir. Tüm gerekli paketler yüklenecektir.

#### 3. Environment Variables (Gerekli Ayarlar)

Proje kök dizininde `.env.local` dosyası oluşturun ve aşağıdaki değişkenleri ekleyin:

**Windows'ta:**
- Klasörde sağ tıklayın → "Yeni" → "Metin Belgesi"
- Dosya adını `.env.local` olarak değiştirin (başındaki nokta önemli!)
- İçine aşağıdakileri yazın:

**Mac/Linux'ta:**
```bash
touch .env.local
```

Sonra dosyayı bir metin editörü ile açın ve aşağıdakileri ekleyin:

```env
NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"
```

**⚠️ ÖNEMLİ:** Bu değerleri proje sahibinden (Ceyda) almanız gerekiyor. Bu bilgiler güvenlik nedeniyle GitHub'a yüklenmez.

**Supabase Key'lerini Nereden Bulurum?**
1. Supabase Dashboard → Projenizi seçin
2. Settings → API bölümüne gidin
3. `NEXT_PUBLIC_SUPABASE_URL`: Project URL (örnek: `https://xxxxx.supabase.co`)
4. `NEXT_PUBLIC_SUPABASE_ANON_KEY`: `anon` `public` key (client-side kullanım için)
5. `SUPABASE_SERVICE_ROLE_KEY`: `service_role` `secret` key (server-side, admin işlemleri için - ASLA client-side'da kullanmayın!)

**Uyarı:** `SUPABASE_SERVICE_ROLE_KEY` çok hassastır ve sadece server-side API route'larda kullanılmalıdır. Bu key'i asla client-side kodda veya tarayıcıda kullanmayın!

#### 4. Development Server'ı Başlatın

```bash
npm run dev
```

Başarılı olduğunda şu mesajı göreceksiniz:
```
✓ Ready in X seconds
○ Local:        http://localhost:3000
```

Tarayıcınızda [http://localhost:3000](http://localhost:3000) adresine gidin.

## 🔄 Güncellemeleri Almak

Proje güncellendiğinde, güncel versiyonu almak için:

```bash
git pull origin main
npm install  # Yeni paketler varsa
```

## 🆘 Sorun Giderme

### "npm: command not found" hatası alıyorsanız:
- Node.js yüklü değil. https://nodejs.org/ adresinden indirip yükleyin (LTS versiyonu önerilir)

### "Port 3000 already in use" hatası:
- Başka bir uygulama 3000 portunu kullanıyor. Farklı bir port kullanmak için:
  ```bash
  npm run dev -- -p 3001
  ```

### Environment variables hatası:
- `.env.local` dosyasının proje kök dizininde olduğundan emin olun
- Dosya adının tam olarak `.env.local` olduğundan emin olun (başında nokta var!)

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
