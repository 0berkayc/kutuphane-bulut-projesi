# Bulut Tabanlı Kütüphane Ödünç Takip ve Kitap Öneri Sistemi

TBL345 Bulut Bilişimde Sanallaştırma Teknolojilerine Giriş dersi projesi.

Kütüphanedeki kitap, üye ve ödünç kayıtlarını web arayüzü üzerinden yöneten, iade ve geciken ödünçleri takip eden, üyelerin okuma geçmişine göre kitap önerisi sunan; Docker konteynerleri ile Azure bulutundaki bir sanal makinede çalışan sistem.

## Teknolojiler
- Next.js (App Router) + TypeScript, Tailwind CSS
- Prisma ORM + PostgreSQL
- Docker + Docker Compose
- Azure (Ubuntu sanal makine)

## Klasör yapısı
- `app/`, `components/`, `lib/`: uygulama kodu (Next.js)
- `prisma/`: veritabanı şeması
- `docs/`: diyagramlar ve ekran görüntüleri (rapor için)
- `tests/`: yük testi betikleri

## Yerelde çalıştırma
```bash
cp .env.example .env
docker compose up -d db
```
