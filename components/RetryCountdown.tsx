"use client";

import { useEffect, useState } from "react";

// Sunucu kilit süresini söyler, burada yalnızca saniye saniye gösterilir.
// Doğruluk kaynağı sunucudur: süre dolmadan tekrar denenirse sunucu yine reddeder.
// Her yeni kilit yanıtında üst bileşen `key` değiştirir, sayaç baştan başlar.
export default function RetryCountdown({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const timer = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  return left > 0 ? (
    <>Çok fazla hatalı deneme. {left} saniye sonra tekrar deneyebilirsin.</>
  ) : (
    <>Bekleme süresi doldu, şimdi tekrar deneyebilirsin.</>
  );
}
