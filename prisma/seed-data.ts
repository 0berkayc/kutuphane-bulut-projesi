// Örnek katalog: [başlık, yazar, tür, nüsha sayısı]
export type BookSeed = [title: string, author: string, category: string, copies: number];

// Önceki seed'de zaten bulunan 14 kitap (aynen korunur, yinelenmez)
const EXISTING: BookSeed[] = [
  ["Suç ve Ceza", "Fyodor Dostoyevski", "Klasik", 3],
  ["Sefiller", "Victor Hugo", "Klasik", 2],
  ["Tutunamayanlar", "Oğuz Atay", "Klasik", 2],
  ["1984", "George Orwell", "Bilim Kurgu", 3],
  ["Dune", "Frank Herbert", "Bilim Kurgu", 2],
  ["Vakıf", "Isaac Asimov", "Bilim Kurgu", 1],
  ["Nutuk", "Mustafa Kemal Atatürk", "Tarih", 2],
  ["Sapiens", "Yuval Noah Harari", "Tarih", 2],
  ["Devlet", "Platon", "Felsefe", 1],
  ["Zerdüşt Böyle Buyurdu", "Friedrich Nietzsche", "Felsefe", 2],
  ["Zamanın Kısa Tarihi", "Stephen Hawking", "Bilim", 2],
  ["Kozmos", "Carl Sagan", "Bilim", 1],
  ["Küçük Prens", "Antoine de Saint-Exupéry", "Çocuk", 3],
  ["Pinokyo", "Carlo Collodi", "Çocuk", 1],
];

// Her türün en bilinen kitapları; nüsha sayısı aşağıda 1-3 arasında döngüyle verilir
const MORE: [title: string, author: string, category: string][] = [
  // Klasik
  ["Savaş ve Barış", "Lev Tolstoy", "Klasik"],
  ["Anna Karenina", "Lev Tolstoy", "Klasik"],
  ["Karamazov Kardeşler", "Fyodor Dostoyevski", "Klasik"],
  ["Madame Bovary", "Gustave Flaubert", "Klasik"],
  ["Gurur ve Önyargı", "Jane Austen", "Klasik"],
  ["Uğultulu Tepeler", "Emily Brontë", "Klasik"],
  ["Büyük Umutlar", "Charles Dickens", "Klasik"],
  ["Dava", "Franz Kafka", "Klasik"],
  ["Yabancı", "Albert Camus", "Klasik"],
  ["Don Kişot", "Miguel de Cervantes", "Klasik"],
  ["Dorian Gray'in Portresi", "Oscar Wilde", "Klasik"],
  ["Kürk Mantolu Madonna", "Sabahattin Ali", "Klasik"],
  ["Çalıkuşu", "Reşat Nuri Güntekin", "Klasik"],
  ["İnce Memed", "Yaşar Kemal", "Klasik"],
  ["Huzur", "Ahmet Hamdi Tanpınar", "Klasik"],

  // Bilim Kurgu
  ["Fahrenheit 451", "Ray Bradbury", "Bilim Kurgu"],
  ["Cesur Yeni Dünya", "Aldous Huxley", "Bilim Kurgu"],
  ["Hayvan Çiftliği", "George Orwell", "Bilim Kurgu"],
  ["Otostopçunun Galaksi Rehberi", "Douglas Adams", "Bilim Kurgu"],
  ["Ender'in Oyunu", "Orson Scott Card", "Bilim Kurgu"],
  ["Neuromancer", "William Gibson", "Bilim Kurgu"],
  ["Frankenstein", "Mary Shelley", "Bilim Kurgu"],
  ["Dünyalar Savaşı", "H. G. Wells", "Bilim Kurgu"],
  ["Zaman Makinesi", "H. G. Wells", "Bilim Kurgu"],
  ["Denizler Altında Yirmi Bin Fersah", "Jules Verne", "Bilim Kurgu"],
  ["Ben, Robot", "Isaac Asimov", "Bilim Kurgu"],
  ["Solaris", "Stanisław Lem", "Bilim Kurgu"],
  ["Marslı", "Andy Weir", "Bilim Kurgu"],
  ["Üç Cisim Problemi", "Liu Cixin", "Bilim Kurgu"],

  // Tarih
  ["Silahlar, Mikroplar ve Çelik", "Jared Diamond", "Tarih"],
  ["21. Yüzyıl İçin 21 Ders", "Yuval Noah Harari", "Tarih"],
  ["Osmanlı İmparatorluğu: Klasik Çağ (1300-1600)", "Halil İnalcık", "Tarih"],
  ["Bizans Devleti Tarihi", "Georg Ostrogorsky", "Tarih"],
  ["Roma İmparatorluğu'nun Gerileyiş ve Çöküş Tarihi", "Edward Gibbon", "Tarih"],
  ["Aşırılıklar Çağı", "Eric Hobsbawm", "Tarih"],
  ["Atatürk", "Andrew Mango", "Tarih"],
  ["Üçüncü Reich'in Yükselişi ve Çöküşü", "William L. Shirer", "Tarih"],
  ["Genç Okurlar İçin Kısa Dünya Tarihi", "E. H. Gombrich", "Tarih"],
  ["Cengiz Han ve Modern Dünyanın Yapılışı", "Jack Weatherford", "Tarih"],
  ["Modern Türkiye'nin Doğuşu", "Bernard Lewis", "Tarih"],
  ["Kudüs", "Simon Sebag Montefiore", "Tarih"],
  ["SPQR", "Mary Beard", "Tarih"],
  ["Homo Deus", "Yuval Noah Harari", "Tarih"],

  // Felsefe
  ["Sofie'nin Dünyası", "Jostein Gaarder", "Felsefe"],
  ["Varlık ve Hiçlik", "Jean-Paul Sartre", "Felsefe"],
  ["Saf Aklın Eleştirisi", "Immanuel Kant", "Felsefe"],
  ["Yöntem Üzerine Konuşma", "René Descartes", "Felsefe"],
  ["Nikomakos'a Etik", "Aristoteles", "Felsefe"],
  ["Sokrates'in Savunması", "Platon", "Felsefe"],
  ["Kendime Düşünceler", "Marcus Aurelius", "Felsefe"],
  ["Leviathan", "Thomas Hobbes", "Felsefe"],
  ["Toplum Sözleşmesi", "Jean-Jacques Rousseau", "Felsefe"],
  ["Özgürlük Üzerine", "John Stuart Mill", "Felsefe"],
  ["Batı Felsefesi Tarihi", "Bertrand Russell", "Felsefe"],
  ["Sisifos Söyleni", "Albert Camus", "Felsefe"],
  ["Prens", "Niccolò Machiavelli", "Felsefe"],
  ["Ahlakın Soykütüğü Üzerine", "Friedrich Nietzsche", "Felsefe"],

  // Bilim
  ["Türlerin Kökeni", "Charles Darwin", "Bilim"],
  ["Bencil Gen", "Richard Dawkins", "Bilim"],
  ["Soluk Mavi Nokta", "Carl Sagan", "Bilim"],
  ["Evrenin Zarafeti", "Brian Greene", "Bilim"],
  ["Fiziğe Dair Yedi Kısa Ders", "Carlo Rovelli", "Bilim"],
  ["Acele Eden Okurlar İçin Astrofizik", "Neil deGrasse Tyson", "Bilim"],
  ["Her Şeyin Kısa Tarihi", "Bill Bryson", "Bilim"],
  ["Descartes'in Yanılgısı", "Antonio Damasio", "Bilim"],
  ["Kaos", "James Gleick", "Bilim"],
  ["Fizik ve Felsefe", "Werner Heisenberg", "Bilim"],
  ["Zamanın Düzeni", "Carlo Rovelli", "Bilim"],
  ["Bilimsel Devrimlerin Yapısı", "Thomas S. Kuhn", "Bilim"],
  ["Madame Curie", "Ève Curie", "Bilim"],
  ["Tanrı Parçacığı", "Leon Lederman", "Bilim"],
  ["Gödel, Escher, Bach", "Douglas Hofstadter", "Bilim"],

  // Çocuk
  ["Harry Potter ve Felsefe Taşı", "J. K. Rowling", "Çocuk"],
  ["Narnia Günlükleri: Aslan, Cadı ve Dolap", "C. S. Lewis", "Çocuk"],
  ["Alice Harikalar Diyarında", "Lewis Carroll", "Çocuk"],
  ["Peter Pan", "J. M. Barrie", "Çocuk"],
  ["Pippi Uzunçorap", "Astrid Lindgren", "Çocuk"],
  ["Heidi", "Johanna Spyri", "Çocuk"],
  ["Charlie'nin Çikolata Fabrikası", "Roald Dahl", "Çocuk"],
  ["Matilda", "Roald Dahl", "Çocuk"],
  ["Oz Büyücüsü", "L. Frank Baum", "Çocuk"],
  ["Tom Sawyer'ın Maceraları", "Mark Twain", "Çocuk"],
  ["Huckleberry Finn'in Maceraları", "Mark Twain", "Çocuk"],
  ["Define Adası", "Robert Louis Stevenson", "Çocuk"],
  ["Orman Kitabı", "Rudyard Kipling", "Çocuk"],
  ["Momo", "Michael Ende", "Çocuk"],
];

const COPY_PATTERN = [2, 1, 3, 2, 1, 2];

export const BOOKS: BookSeed[] = [
  ...EXISTING,
  ...MORE.map(([title, author, category], i): BookSeed => [title, author, category, COPY_PATTERN[i % COPY_PATTERN.length]]),
];
