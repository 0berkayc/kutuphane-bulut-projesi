# Bulut Tabanlı Kütüphane Ödünç Takip ve Kitap Öneri Sistemi

TBL345 Bulut Bilişimde Sanallaştırma Teknolojilerine Giriş dersi projesi.

Kütüphanedeki kitap, nüsha, üye ve ödünç kayıtlarını web arayüzü üzerinden yöneten, iade ve geciken ödünçleri takip eden, üyelerin okuma geçmişine göre kitap önerisi sunan sistem. Uygulama ve veritabanı Docker konteynerlerinde, Azure'daki bir Linux sanal makinede çalışır.

## Özellikler

**Üye**
- Kayıt, giriş, çıkış, şifre değiştirme
- Kitap listesi (sayfalama, arama, tür filtresi), kitap detayı ve nüsha durumu
- Müsait nüshayı ödünç alma (30 gün, aynı anda en fazla 3 kitap)
- Bir kez 14 günlük uzatma talebi (yönetici onayıyla)
- Profilde kalan gün, gecikme, ceza ve okuma geçmişi
- Okuma geçmişine göre kitap önerileri; geçmişi olmayan üyeye en çok ödünç alınanlar

**Yönetici**
- Özet paneli (ödünçteki, geciken, ödenmemiş ceza)
- Üye listesi ve üye geçmişi; iade alma, ödünç iptali, cezayı ödendi olarak işaretleme
- Uzatma taleplerini onaylama / reddetme
- Üye hesabını askıya alma ve askıyı kaldırma
- Kitap, tür ve nüsha ekleme; kitap düzenleme; nüshayı dolaşımdan çıkarma

**Kurallar** (`lib/rules.ts`): ödünç süresi 30 gün, uzatma 14 gün, en fazla 3 kitap, gecikme cezası günlük 2 TL. Ödenmemiş cezası veya gecikmiş kitabı olan üye yeni kitap alamaz.

## Teknolojiler
- Next.js 16 (App Router, Server Actions) + TypeScript, Tailwind CSS 4
- Prisma 7 ORM + PostgreSQL 16
- Oturum: imzalı JWT (jose) httpOnly çerezde, şifreler bcrypt ile
- Docker + Docker Compose
- Azure (Ubuntu sanal makine)

## Klasör yapısı
| Klasör | İçerik |
| --- | --- |
| `app/` | Sayfalar, sunucu işlemleri (`app/actions`), sağlık kontrolü (`app/api/health`) |
| `components/` | Arayüz bileşenleri |
| `lib/` | Oturum, yetki, kurallar, öneri, hız sınırı ve ortam değişkeni denetimi |
| `prisma/` | Şema, migration'lar ve seed (100 kitaplık katalog) |
| `docs/` | Diyagramlar ve ekran görüntüleri (rapor için) |
| `tests/` | Yük testi betikleri |

## Yerelde çalıştırma

Gerekenler: Node.js 20+, Docker Desktop.

```bash
# 1. Bağımlılıklar
npm install

# 2. Ortam değişkenleri: .env.example'ı kopyala ve değerleri doldur
cp .env.example .env
#    SESSION_SECRET için: openssl rand -base64 32

# 3. Veritabanını başlat (yalnızca 127.0.0.1:5432'ye açılır)
docker compose up -d db

# 4. Prisma istemcisini üret, tabloları oluştur, kataloğu ve admin hesabını yükle
npx prisma generate
npx prisma migrate deploy
npx prisma db seed

# 5. Uygulamayı başlat
npm run dev
```

Uygulama http://localhost:3000 adresinde açılır. Admin hesabı `.env` içindeki `ADMIN_EMAIL` ve `ADMIN_PASSWORD` ile oluşur.

`.env` içinde `SEED_DEMO_DATA=true` ise seed deneme üyeleri (`ayse@ornek.com`, `mehmet@ornek.com`, `zeynep@ornek.com`, şifre `uye12345`) ve örnek ödünçler ekler. Bu ayar yalnızca yerel geliştirme içindir; bulutta kullanılmaz.

## Ortam değişkenleri

| Değişken | Açıklama |
| --- | --- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Docker'daki PostgreSQL hesabı |
| `DATABASE_URL` | Uygulamanın veritabanı bağlantısı |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Seed'in oluşturduğu yönetici hesabı (bulutta en az 12 karakter) |
| `SESSION_SECRET` | Oturum çerezi imzası, en az 32 karakter |
| `COOKIE_SECURE` | HTTPS varsa `true`, düz HTTP ise `false` |
| `SEED_DEMO_DATA` | `true`: deneme üyeleri ve ödünçleri ekle (yalnızca yerel) |

Uygulama açılırken bu değerleri denetler (`instrumentation.ts`, `lib/env.ts`). Eksik ya da hatalı değer varsa sunucu başlamaz ve terminalde nedenini yazar.

## Sağlık kontrolü

`GET /api/health` uygulama ve veritabanı ayaktaysa `200` ve `{"status":"ok","database":"ok",...}` döner; veritabanına ulaşılamazsa `503` döner. Giriş gerektirmez.

## Kullanışlı komutlar

```bash
npm run lint        # kod denetimi
npm run build       # production derlemesi
npm start           # production sunucusu
npx prisma studio   # veritabanını tarayıcıda görüntüle
```
