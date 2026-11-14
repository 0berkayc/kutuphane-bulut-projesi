// Ödünç iade edilmiş ya da iptal edilmişse, o ödünçteki bekleyen talep artık anlamsızdır.
// Sayaçlar ve admin listesi bu filtreyi kullanır, böylece "hayalet" talepler görünmez.
export const pendingRequestWhere = {
  status: "PENDING",
  loan: { returnedAt: null, cancelledAt: null },
} as const;
