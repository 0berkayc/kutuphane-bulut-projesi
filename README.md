# Bulut Tabanlı Kütüphane Ödünç Takip ve Kitap Öneri Sistemi

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-EC2-FF9900?logo=amazonaws&logoColor=white)

**TBL345 Bulut Bilişimde Sanallaştırma Teknolojilerine Giriş** dersi projesi (Kocaeli Üniversitesi, Bilişim Sistemleri Mühendisliği).

Kütüphanedeki kitap, nüsha, üye ve ödünç kayıtlarını web arayüzünden yöneten; iade, gecikme ve cezaları izleyen; üyelere okuma geçmişine göre kitap öneren bir sistem. Uygulama ve veritabanı **Docker konteynerleri** olarak, **AWS EC2** üzerindeki bir Linux sanal makinesinde **Docker Compose** ile çalışır.

> **Canlı örnek:** http://13.61.135.22 
> **Sağlık denetimi:** [`/api/health`](http://13.61.135.22/api/health)

---

## İçindekiler

1. [Öne çıkanlar](#öne-çıkanlar)
2. [Mimari](#mimari)
3. [Nasıl çalışır?](#nasıl-çalışır)
4. [Veri modeli](#veri-modeli)
5. [Deneysel sonuçlar](#deneysel-sonuçlar)
6. [Özellikler ve kurallar](#özellikler-ve-kurallar)
7. [Teknolojiler](#teknolojiler)
8. [Yerelde çalıştırma](#yerelde-çalıştırma)
9. [Docker ile çalıştırma ve bulut dağıtımı](#docker-ile-çalıştırma-ve-bulut-dağıtımı)
10. [Testleri çalıştırma](#testleri-çalıştırma)
11. [Sınırlamalar ve gelecek çalışmalar](#sınırlamalar-ve-gelecek-çalışmalar)

---

## Öne çıkanlar

| | |
|---|---|
|  **Bulutta çalışır** | AWS EC2 sanal makinesi, Elastic IP, güvenlik grubu; tek komutla kurulum (`docker compose up -d --build`) |
|  **Sanallaştırma** | Sunucu sanallaştırma (EC2), uygulama sanallaştırma (Docker), ağ (Compose köprü ağı, güvenlik grubu) ve depolama (Docker volume) |
|  **Çifte ödünç yok** | Üye başına işlem kilidi + nüsha başına tek aktif ödünç indeksi; 30 üyenin yarış testinde tam 1 ödünç |
|  **Ölçüldü** | Yük testi (10/50/100 kullanıcı), yarış testi, 100 → 1000 kitap sayfalama deneyi |
|  **Öneri** | Okuma geçmişindeki türlere göre kişisel liste; yeni üyeler için en çok ödünç alınanlar |
|  **Sağlık denetimi** | Compose bağımlılık sırası ve `/api/health` ile uygulama + veritabanı kontrolü |

---

## Mimari

```mermaid
flowchart LR
    U["Kullanıcı / Yönetici<br/>(tarayıcı)"]
    subgraph AWS["☁️ AWS · eu-north-1"]
      SG["Güvenlik grubu<br/>80 herkese · 22 yalnızca yönetici IP"]
      subgraph VM["EC2 sanal makinesi · Ubuntu · 2 vCPU · 4 GB · Elastic IP"]
        subgraph DC["Docker Compose"]
          WEB["web<br/>Next.js 16 · Node 22<br/>:3000 → :80"]
          MIG["migrate<br/>prisma migrate + seed<br/>(tek seferlik)"]
          DB[("db<br/>PostgreSQL 16<br/>127.0.0.1:5432")]
          VOL[("pgdata<br/>Docker volume")]
        end
      end
    end
    U -- "HTTP :80" --> SG --> WEB
    WEB -- "Prisma / SQL" --> DB
    MIG -- "şema + başlangıç verisi" --> DB
    MIG -. "bitince başlar" .-> WEB
    DB --- VOL
```

**Başlatma sırası** (`docker-compose.yml`): `db` sağlıklı olur → `migrate` şemayı ve başlangıç verisini yükleyip çıkar → `web` başlar ve `/api/health` ile kendini denetler. Veritabanı portu ana makinede yalnızca `127.0.0.1:5432` adresine bağlıdır, dış ağa açılmaz açılmaz, uygulama erişimi Docker iç köprü ağı üzerinden yapılır.   

---

## Nasıl çalışır?

### Ödünç alma akışı

```mermaid
flowchart TD
    A([Başla]) --> B{Giriş yapılmış mı?}
    B -- Hayır --> L[Giriş sayfasına yönlendir] --> Z([Bitiş])
    B -- Evet --> C["İşlem başlat<br/>üye başına advisory lock"]
    C --> D{"Engel var mı?<br/>3 kitap sınırı · ceza · gecikme · aynı kitap"}
    D -- Evet --> E[Hata mesajı]
    D -- Hayır --> F{Müsait nüsha var mı?}
    F -- Hayır --> E
    F -- Evet --> G["Ödünç kaydı oluştur<br/>vade = bugün + 30 gün"]
    G --> H{"Benzersizlik ihlali?<br/>(son nüsha aynı anda alındı)"}
    H -- Evet --> E
    H -- Hayır --> I[Onayla · profile yönlendir]
    E --> Z
    I --> Z
```

### Son nüshaya iki üye aynı anda basarsa

```mermaid
sequenceDiagram
    autonumber
    participant A as Üye A
    participant B as Üye B
    participant W as Web (Next.js)
    participant D as PostgreSQL
    A->>W: Ödünç al (kitap 40, son nüsha)
    B->>W: Ödünç al (kitap 40, son nüsha)
    W->>D: A için işlem + kilit(A) → nüsha seç → ödünç ekle
    W->>D: B için işlem + kilit(B) → nüsha seç → ödünç ekle
    D-->>W: A: kayıt eklendi ✅
    D-->>W: B: benzersiz indeks ihlali ❌ (nüsha başına tek aktif ödünç)
    W-->>A: Ödünç alındı
    W-->>B: "Son nüsha az önce başka bir üye tarafından alındı"
```

> Üye kilidi, *aynı üyenin* eşzamanlı isteklerinin "en fazla 3 kitap" sınırını aşmasını önler. *Farklı üyelerin* aynı nüshaya yarışması ise veritabanındaki kısmi benzersiz indeksle (`loans_one_active_per_copy`) çözülür. Doğruluk uygulama koduna değil veritabanına dayanır.

### Ödünç ve nüsha durumları

```mermaid
stateDiagram-v2
    direction LR
    state "Rafta (müsait)" as Rafta
    state "Ödünçte" as Odunc
    state "Uzatma talebi bekliyor" as Uzatma
    state "Gecikmiş" as Gecikmis
    state "İade edildi<br/>(gecikmişse ceza)" as Iade
    state "İptal edildi" as Iptal
    state "Dolaşım dışı" as Disi

    [*] --> Rafta
    Rafta --> Odunc: üye ödünç alır (30 gün)
    Odunc --> Uzatma: üye uzatma ister (tek hak)
    Uzatma --> Odunc: yönetici onaylar (+14 gün) / reddeder
    Odunc --> Gecikmis: vade geçer
    Uzatma --> Gecikmis: vade geçer
    Odunc --> Iade: yönetici iade alır
    Gecikmis --> Iade: yönetici iade alır
    Odunc --> Iptal: yönetici iptal eder
    Iade --> Rafta
    Iptal --> Rafta
    Rafta --> Disi: kayıp / hasarlı
```

*Müsait* ve *gecikmiş* gibi durumlar ayrı bir alanda saklanmaz; ödünç tablosundaki tarihlerden hesaplanır. Böylece durum alanı ile tarihlerin çelişmesi riski olmaz.

### Öneri algoritması

```mermaid
flowchart LR
    H["Üyenin ödünç geçmişi<br/>(iptaller hariç)"] --> T["Tür sayıları"]
    H --> R["Okunan kitaplar"]
    P["Kitap başına<br/>toplam ödünç sayısı"] --> S1
    C["Dolaşımdaki kitaplar"] --> A["Aday = kitaplar − okunanlar"]
    R --> A
    T --> S1["Kişisel liste<br/>tür sayısı ↓, popülerlik ↓"]
    A --> S1
    A --> S2["Popüler liste<br/>popülerlik ↓, yeni önce"]
    P --> S2
    S1 --> O(["Üyeye gösterilen öneriler"])
    S2 --> O
```

---

## Veri modeli

```mermaid
erDiagram
    users ||--o{ loans : "alır"
    users ||--o{ fines : "öder"
    categories ||--o{ books : "içerir"
    books ||--o{ copies : "nüshaları"
    copies ||--o{ loans : "ödünç verilir"
    loans ||--o{ extension_requests : "uzatma talebi"
    loans ||--o| fines : "gecikme cezası"

    users {
        int id PK
        string email UK
        string passwordHash
        enum role "USER | ADMIN"
        int tokenVersion
        datetime suspendedAt
    }
    categories {
        int id PK
        string name UK
    }
    books {
        int id PK
        string title
        string author
        int categoryId FK
    }
    copies {
        int id PK
        string code UK
        int bookId FK
        boolean isActive
    }
    loans {
        int id PK
        int userId FK
        int copyId FK
        datetime dueDate
        datetime returnedAt
        datetime cancelledAt
        boolean extended
    }
    extension_requests {
        int id PK
        int loanId FK
        enum status "PENDING | APPROVED | REJECTED"
    }
    fines {
        int id PK
        int loanId FK, UK
        int userId FK
        int daysLate
        int amount
        datetime paidAt
    }
    auth_attempts {
        string key PK
        int failedCount
        datetime lockedUntil
    }
```

Veritabanı düzeyinde zorlanan kurallar: nüsha başına en fazla bir **aktif** ödünç, ödünç başına en fazla bir **bekleyen** uzatma talebi, ödünç başına en fazla bir ceza. `auth_attempts` kullanıcı tablosundan ayrı tutulur; böylece olmayan e-postalar da aynı şekilde sınırlanır ve "hesap kilitlendi" mesajı hesabın varlığını ele vermez.

---

## Deneysel sonuçlar

Ölçümler AWS üzerindeki tek EC2 örneğinde (2 vCPU, 4 GB) yapıldı; yük, internet üzerinden bir geliştirme bilgisayarından üretildi, bu yüzden süreler ağ gecikmesini de içerir. Ham sonuçlar [`tests/results/`](tests/results) altındadır.

### Yük testi (30 sn / düzey)

| Eşzamanlı kullanıcı | İstek/sn | Ort. | p95 | Hata |
|---:|---:|---:|---:|---:|
| 10 | 34.0 | 291 ms | 609 ms | 0 |
| 50 | **74.4** | 662 ms | 1278 ms | 0 |
| 100 | 55.0 | 1772 ms | 2592 ms | 1 / 1746 (%0.06) |

| Konteyner | CPU (tepe) | Bellek (tepe) |
|---|---:|---:|
| web (Next.js) | %83 | 280 MiB |
| db (PostgreSQL) | %17 | 83 MiB |

![Yük testi sonuçları](docs/results/load.png)

**Yorum:** Veritabanı boşta; web konteyneri tek çekirdeğe yakın doluyor. Next.js tek Node.js süreci olarak çalıştığı için bir çekirdeğin ötesine çıkamaz; verim 50 kullanıcıda doyuyor. Bu, en olası açıklamadır; iki web kopyasıyla sınanmamıştır.

### Yarış testi

30 üye aynı anda tek nüshalı kitabı almaya çalıştı: **1 başarılı, 29 kontrollü ret** (28 "müsait nüsha yok", 1 "başka bir üye aldı"), beklenmeyen hata 0, toplam 898 ms. Üye profilleri taranarak nüshanın yalnızca bir üyede olduğu doğrulandı.

### Katalog büyümesi (100 → 1000 kitap)

| Adres (ort. / p95) | 100 kitap | 1000 kitap |
|---|---:|---:|
| Liste, 1. sayfa | 183 / 232 ms | 167 / 185 ms |
| Liste, orta sayfa | 168 / 210 ms | 163 / 188 ms |
| Liste, son sayfa | 176 / 200 ms | 178 / 210 ms |
| Arama | 153 / 182 ms | 172 / 234 ms |
| Tür filtresi, 2. sayfa | 165 / 206 ms | 168 / 202 ms |

![Sayfalama sonuçları](docs/results/pagination.png)

On kat büyük katalogda sayfa numarasının etkisi gözlenmedi; arama biraz yavaşladı (tarama yaptığı için beklenen bir durum).

---

## Özellikler ve kurallar

**Üye**
- Kayıt, giriş, çıkış, şifre değiştirme
- Kitap listesi (sayfalama, arama, tür filtresi), kitap detayı ve nüsha durumu
- Müsait nüshayı ödünç alma (30 gün, aynı anda en fazla 3 kitap)
- Bir kez 14 günlük uzatma talebi (yönetici onayıyla)
- Profilde kalan gün, gecikme, ceza ve okuma geçmişi
- Okuma geçmişine göre kitap önerileri

**Yönetici**
- Özet paneli (ödünçteki, geciken, ödenmemiş ceza)
- Üye listesi ve geçmişi; iade alma, ödünç iptali, cezayı ödendi işaretleme
- Uzatma taleplerini onaylama / reddetme
- Üye hesabını askıya alma ve kaldırma
- Kitap, tür ve nüsha ekleme; kitap düzenleme; nüshayı dolaşımdan çıkarma

**Kurallar** ([`lib/rules.ts`](lib/rules.ts)): ödünç süresi 30 gün · uzatma 14 gün (bir kez) · en fazla 3 kitap · gecikme cezası günlük 2 TL. Ödenmemiş cezası veya gecikmiş kitabı olan üye yeni kitap alamaz.

**Güvenlik:** bcrypt parola özeti · imzalı JWT httpOnly çerez · veritabanı tabanlı giriş hız sınırı · yönetici sayfalarında gerçek 403 · başlangıçta ortam değişkeni denetimi · gizli değerler imaja girmez (`.dockerignore`).

---

## Teknolojiler

| Katman | Teknoloji |
|---|---|
| Arayüz + sunucu | Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS 4 |
| Veri | PostgreSQL 16, Prisma 7 (pg sürücü bağdaştırıcısı) |
| Oturum | jose (JWT), bcryptjs |
| Paketleme | Docker (çok aşamalı imaj), Docker Compose |
| Bulut | AWS EC2 (Ubuntu), Elastic IP, güvenlik grubu |
| Test | Node.js betikleri (yük, yarış, sayfalama) |

### Klasör yapısı

| Klasör | İçerik |
|---|---|
| `app/` | Sayfalar, sunucu işlemleri (`app/actions`), sağlık ucu (`app/api/health`) |
| `components/` | Arayüz bileşenleri |
| `lib/` | Oturum, yetki, kurallar, öneri, hız sınırı, ortam değişkeni denetimi |
| `prisma/` | Şema, migration'lar, seed (100 kitaplık katalog), toplu kitap betiği |
| `tests/` | Yük, yarış ve sayfalama betikleri; `tests/results/` ham sonuçlar |
| `docs/` | Diyagramlar ve sonuç grafikleri |

---

## Yerelde çalıştırma

Gerekenler: Node.js 20+, Docker Desktop.

```bash
npm install                       # 1. bağımlılıklar
cp .env.example .env              # 2. değerleri doldur (SESSION_SECRET: openssl rand -base64 32)
docker compose up -d db           # 3. veritabanı (yalnızca 127.0.0.1:5432)
npx prisma generate               # 4. istemci, tablolar, katalog ve yönetici
npx prisma migrate deploy
npx prisma db seed
npm run dev                       # 5. http://localhost:3000
```

`SEED_DEMO_DATA=true` ise seed deneme üyeleri (`ayse@ornek.com`, `mehmet@ornek.com`, `zeynep@ornek.com`, şifre `uye12345`) ve örnek ödünçler ekler. **Yalnızca yerel geliştirme içindir**, bulutta kullanılmaz.

### Ortam değişkenleri

| Değişken | Açıklama |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Docker'daki PostgreSQL hesabı |
| `DATABASE_URL` | Uygulamanın veritabanı bağlantısı |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Seed'in oluşturduğu yönetici (bulutta en az 12 karakter) |
| `SESSION_SECRET` | Oturum çerezi imzası, en az 32 karakter |
| `COOKIE_SECURE` | HTTPS varsa `true`, düz HTTP ise `false` |
| `WEB_PORT` | Sunucuda dışarı açılan port (bulutta `80`) |
| `SEED_DEMO_DATA` | `true`: deneme verisi (yalnızca yerel) |

Uygulama açılırken bu değerleri denetler ([`lib/env.ts`](lib/env.ts)); eksik ya da zayıf değerde başlamaz ve nedenini yazar.

### Sağlık denetimi

`GET /api/health` → uygulama ve veritabanı ayaktaysa `200 {"status":"ok","database":"ok",...}`, veritabanına ulaşılamazsa `503`. Giriş gerektirmez.

---

## Docker ile çalıştırma ve bulut dağıtımı

```bash
cp .env.example .env              # parola, SESSION_SECRET, WEB_PORT=80 değerlerini doldur
docker compose up -d --build
docker compose ps                 # db ve web "healthy" olmalı
curl http://localhost/api/health
```

Güncelleme: `git pull && docker compose up -d --build` · Veriyi sıfırlama: `docker compose down -v`

### AWS EC2 kurulumu

1. **Güvenlik grubu:** 22 (SSH) yalnızca kendi IP'den, 80 (HTTP) herkese.
2. **Sunucu:** Ubuntu EC2 (2 vCPU, 4 GB); Docker, Compose eklentisi ve git kurulur, kullanıcı `docker` grubuna eklenir.
3. **Kod:** Özel depo, salt okunur *deploy key* ile klonlanır.
4. **Gizli değerler:** `.env` yalnızca sunucuda oluşturulur (`chmod 600`), depoya girmez.
5. **Çalıştırma:** `docker compose up -d --build`; sabit adres için **Elastic IP** bağlanır.

---

## Testleri çalıştırma

Betikler çalışan bir sunucuya karşı ölçüm yapar ve sonuçları `tests/results/` altına yazar.

```bash
BASE_URL=http://SUNUCU node tests/load-test.mjs              # LEVELS=10,50,100 DURATION=30
BASE_URL=http://SUNUCU BOOK_ID=40 node tests/race-test.mjs   # 30 üye tek nüshaya aynı anda
BASE_URL=http://SUNUCU node tests/pagination-test.mjs        # sayfalama ve arama süreleri

# Kataloğu 1000 kitaba çıkar / geri al (sunucuda):
docker compose run --rm migrate npx tsx prisma/seed-bulk.ts
docker compose run --rm -e BULK_REMOVE=true migrate npx tsx prisma/seed-bulk.ts
```

> Bu betikler test üyeleri kaydeder. Sunucudaki veriyi sıfırlamak için `docker compose down -v` kullanılabilir.

Diğer komutlar: `npm run lint` · `npm run build` · `npm start` · `npx prisma studio`

---

## Sınırlamalar ve gelecek çalışmalar

- **HTTPS yok:** Alan adı ve sertifika kullanılmadı, trafik HTTP üzerindedir (`COOKIE_SECURE=false`). Üretimde Caddy/nginx ile HTTPS ve `COOKIE_SECURE=true`.
- **E-posta doğrulama ve parola sıfırlama yok;** giriş sınırı e-posta tabanlı; çıkışta JWT sunucuda iptal edilmez (parola değişiminde sürüm artırılarak geçersiz kılınır).
- **Öneri ölçeği:** Adaylar bellekte hesaplanır; çok büyük kataloglarda veritabanı tarafına veya önbelleğe taşınmalı. Arama için `pg_trgm` indeksi eklenebilir.
- **Tek sanal makine:** Yüksek erişilebilirlik ve yatay ölçekleme yok. Web konteynerini çoğaltıp önüne yük dağıtıcı koymak, yönetilen veritabanı ve Kubernetes sonraki adımlardır.
- **Yedekleme ve izleme** otomatik değil.
- **Ölçüm sınırları:** Yük tek istemciden ve internet üzerinden üretildi; yerel ve bulut ölçümleri birbiriyle kıyaslanamaz.
