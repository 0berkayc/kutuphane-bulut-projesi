# Kütüphane uygulaması - çok aşamalı Docker imajı
# deps: bağımlılıklar  ->  build: derleme  ->  migrate: veritabanı hazırlığı  ->  runner: çalışan uygulama

# 1) Bağımlılıklar (package dosyaları değişmedikçe önbellekten gelir)
FROM node:22-slim AS deps
# Prisma CLI (migrate aşaması) OpenSSL sürümünü denetler; slim imajda yok
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2) Derleme
FROM deps AS build
COPY . .
# Telemetri ve Prisma'nın güncelleme bildirimi kapalı (sürüm bilerek sabitlendi)
ENV NEXT_TELEMETRY_DISABLED=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=true
# Prisma istemcisi üretilir. prisma.config.ts DATABASE_URL okur ama generate bağlanmaz;
# derleme sırasında gerçek şifre gerekmesin diye yer tutucu verilir (imaja gizli bilgi girmez).
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npm run build

# 3) Veritabanı hazırlığı: tabloları oluşturur/günceller, kataloğu ve admin hesabını yükler.
#    Tekrar çalıştırmak güvenlidir (var olan kayıtlar atlanır). Bitince konteyner kapanır.
FROM build AS migrate
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed"]

# 4) Çalışan uygulama: yalnızca standalone çıktı, geliştirme araçları yok
FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Root yerine imajdaki yetkisiz "node" kullanıcısıyla çalışır
USER node
EXPOSE 3000
# Docker, /api/health'e bakarak konteynerin sağlıklı olup olmadığını izler
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
