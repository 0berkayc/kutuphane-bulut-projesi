-- Elle yazıldı: bir ödünç için aynı anda en fazla bir BEKLEYEN uzatma talebi olabilir.
-- Üye butona iki kez basarsa ya da iki sekmeden talep gönderirse ikincisi veritabanı seviyesinde reddedilir
-- (Prisma kısmi benzersiz indeksi şemada tanımlayamaz).
CREATE UNIQUE INDEX "extension_requests_one_pending_per_loan"
ON "extension_requests"("loanId")
WHERE "status" = 'PENDING';
