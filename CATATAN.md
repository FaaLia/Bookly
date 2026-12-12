# Catatan Revisi & Detail Sistem Bookly

Dokumen ini merangkum revisi sinkronisasi client-server agar frontend dapat menampilkan dan mencari buku dari Google Books API, serta ringkasan arsitektur sistem Bookly saat ini.

---

## 1. Ringkasan Revisi Client

> Branch `sync_client_google_books` di-fast-forward ke `dev` (`136447f`) untuk membawa kode `client/` ke worktree sebelum penyesuaian dilakukan.

### A. API Client & Normalizer (`client/src/services/api.js`)
- **`normalizeBook(book)`**:
  - Menambahkan helper `stripHtml` untuk membersihkan tag HTML pada `description` dari Google Books.
  - Memperbaiki perhitungan `rating`: tetap `null` apabila `rating`, `average_rating`, dan `google_average_rating` tidak ada (tidak lagi dipalsukan ke `4.8`).
  - Memprioritaskan `ratings_count` dan `google_ratings_count` di atas `reviews_count`, karena endpoint `GET /api/books` mengembalikan `reviews_count: 0` meski `ratings_count` dari Google Books terisi.
  - Menambahkan `publishYear` (4 digit awal `published_date`) serta mengosongkan nilai palsu untuk `publisher`, `format`, dan `pages` (`null` bila tidak tersedia).
  - Mengubah `authorId` fallback ke nama penulis pertama (`authorsArr[0]`) agar bisa dicari melalui `/api/authors?q=...`.
- **`normalizeAuthor(author)`**:
  - Mengisi properti kompatibel untuk halaman daftar & detail penulis (`bio`, `bioExcerpt`, `metrics`, `popularBooks`, `books_count`, `books`).
- **`booksApi.getBookDetail(apiBookId)`**:
  - Mengembalikan `null` saat server membalas `404` dan hanya memakai fallback `mockData.js` untuk ID mock tertentu agar buku Google Books yang tidak ditemukan tidak menampilkan data palsu.
- **`authorsApi.getAuthorDetail(authorId)`**:
  - Mendukung lookup berdasarkan nama/slug jika `authorId` bukan angka (memanggil `GET /api/authors?q=...` untuk mendapatkan `author_id` numerik sebelum memanggil `GET /api/authors/:id`).
- **`reviewsApi.getBookReviews(apiBookId)`**:
  - Mengembalikan `{ total: 0, reviews: [] }` jika request gagal pada buku nyata (fallback mock hanya untuk `memory-of-water` saat offline).

### B. Routing, Sesi Auth & Search Global (`client/src/App.jsx`, `client/src/components/Navbar.jsx`)
- **Hash routing case-sensitive (`parseHash` & `navigateTo`)**: Menghapus `.toLowerCase()` saat mengekstrak `bookId` dan `authorId` dari `window.location.hash` karena `api_book_id` Google Books bersifat case-sensitive (contoh: `vzD-3U60S34C`), serta memakai `encodeURIComponent` / `decodeURIComponent`.
- **Restore sesi login**: Memanggil `authApi.getMe()` saat mount di `App.jsx` dan `authApi.logout()` saat keluar.
- **Global search Navbar**: Menghubungkan input pencarian `Navbar` (`onSearchChange`, `onSearchSubmit` saat menekan `Enter`) ke state `searchQuery` dan mengarahkannya ke `CatalogPage`.
- **Props `BookDetailPage`**: Mengirim `bookId={selectedBookId}` dan `isLoggedIn={isLoggedIn}` menggantikan `getActiveBookData()` yang sebelumnya hanya membaca `mockData.js`.

### C. Halaman Beranda (`client/src/components/HeroSection.jsx`, `client/src/components/TrendingSection.jsx`)
- **`HeroSection`**: Mengambil buku rating tertinggi lewat `booksApi.getBooks({ sort: 'rating', limit: 1 })`, lalu mengambil detail lengkapnya (`description`, rating, cover) lewat `booksApi.getBookDetail(topBook.api_book_id)`. Jika database masih kosong, fallback ke `booksApi.searchBooks({ q: 'Laskar Pelangi', limit: 1 })`.
- **`TrendingSection`**:
  - Memperbaiki bug crash `ReferenceError: trendingList is not defined`.
  - Memuat daftar buku melalui `booksApi.getBooks({ sort: 'rating', limit: 8, category: activeCategory })`, dengan fallback otomatis ke `booksApi.searchBooks` per kategori jika database kosong.
  - Menampilkan status rating aman (`Belum ada rating` saat `rating === null`) dan meneruskan `authorTarget` ke `onNavigateAuthor`.

### D. Halaman Katalog & Pencarian Google Books (`client/src/components/CatalogPage.jsx`)
- Menambahkan form pencarian langsung ke Google Books API (`booksApi.searchBooks({ q, page, limit: 20 })` dengan debounce 350ms dan submit form).
- Mengambil daftar koleksi lewat `booksApi.getBooks({ page, limit: 20, category, sort })`, serta fallback ke `booksApi.searchBooks` per kategori saat halaman 1 kosong agar buku dari Google Books tetap tampil walau database belum di-seed.
- Menghapus filter awal yang sebelumnya memblokir buku API (`selectedRating: '4.5'`, `selectedThickness: 'Sedang'`, `selectedGenres` tertentu, dan teks statis `dari 96 buku` / halaman `1..12`).
- Menampilkan empty state dengan tombol `Reset Filter` alih-alih menimpa hasil kosong dengan `CATALOG_BOOKS`.

### E. Halaman Detail Buku & Penulis
- **`BookDetailPage.jsx`**:
  - Mengambil detail buku (`GET /api/books/:apiBookId`) dan ulasan (`GET /api/reviews/book/:apiBookId`) berdasarkan `bookId` (yang sekaligus mengimpor buku Google Books ke database pada pembukaan pertama).
  - Menyinkronkan status favorit (`favoritesApi`) dan reading list (`readingListApi`) untuk user yang login, serta menyambungkan aksi Simpan Favorit, Ubah Status Membaca, dan Kirim Ulasan (`reviewsApi.createReview`) ke backend.
  - Menampilkan metadata nyata (`categories`, `pages`, `publisher`, `publishYear`, `isbn`/`api_book_id`, `description`, `rating_source`) dan memperbaiki tombol `Lihat Profil Penulis` yang sebelumnya di-hardcode ke `julian-cross`.
- **`AuthorsDirectoryPage.jsx`**:
  - Memperbaiki bug `ReferenceError: authorsList is not defined` dengan state `authorsList` yang dimuat dari `authorsApi.getAuthors(searchQuery)`.
- **`AuthorPage.jsx`**:
  - Memuat detail penulis lewat `authorsApi.getAuthorDetail(authorId)` dan menampilkan tahun/koleksi ketika buku penulis belum memiliki `rating`.

---

## 2. Detail Sistem Bookly

### Arsitektur & Teknologi
| Lapisan | Teknologi | Lokasi |
|---|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS, Lucide React | `client/` |
| **Backend** | Express 5, Node.js (CommonJS), JWT (`jsonwebtoken`), `bcrypt` | `server/` |
| **Database** | PostgreSQL (`pg`) | `server/database/schema.sql` |
| **External API** | Google Books Volumes API (`https://www.googleapis.com/books/v1/volumes`) | `server/src/services/googleBooks.js` |

### Alur Integrasi Client – Server – Google Books
1. **Dev Proxy**: `client/vite.config.js` meneruskan request `/api/*` dari port `5173` ke `http://localhost:5000`.
2. **Pencarian Langsung (`GET /api/books/search?q=...`)**:
   - Server memanggil Google Books API lewat `searchBooks()` di `server/src/services/googleBooks.js` dan memetakan hasilnya via `mapVolume()` + `mapCategories()` ke 7 kategori tetap.
   - Hasil pencarian belum memiliki `book_id` database dan belum disimpan ke PostgreSQL.
3. **Detail & Auto-Import (`GET /api/books/:apiBookId`)**:
   - Server menjalankan `getOrImportBook(apiBookId)` di `server/src/services/bookService.js`.
   - Jika buku belum ada di tabel `books`, server mengambil detailnya dari Google Books (`getBookById`), melengkapi kategori bila kosong (`findCategories`), lalu menyimpannya ke `books`, `authors`, `categories`, `book_authors`, dan `book_categories` dalam satu transaksi (`saveBook`).
   - Buku selanjutnya memiliki `book_id` untuk keperluan review, favorit, dan reading list.
4. **Koleksi Database (`GET /api/books`)**:
   - Mengambil daftar buku dari tabel `books` dengan pagination (`page`, `limit` maks 50), filter `category` (slug), dan `sort` (`newest`, `rating` tertimbang, `title`).
   - `withRating()` menggabungkan rating review internal Bookly (jika `reviews_count > 0`) dengan fallback rating Google Books (`google_average_rating`).

### Struktur Database (`server/database/schema.sql`)
- `users` (`user_id`, `name`, `email`, `password_hash`, `role` `'user'|'admin'`, `created_at`)
- `books` (`book_id`, `api_book_id` unique, `title`, `description`, `publisher`, `published_date`, `cover_image`, `google_average_rating`, `google_ratings_count`, `created_at`)
- `authors` (`author_id`, `author_name`, `biography`) & `book_authors`
- `categories` (`category_id`, `category_name` unique) & `book_categories`
- `reviews` (`review_id`, `user_id`, `book_id`, `rating` 1–5, `review_text`, `created_at`, `updated_at`, unique `(user_id, book_id)`)
- `favorites` (`user_id`, `book_id`, `created_at`)
- `reading_list` (`user_id`, `book_id`, `reading_status` `'want_to_read'|'reading'|'finished'`, `added_at`, `updated_at`)

### Daftar Endpoint Utama (`server/API.md` & `server/src/app.js`)
- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Buku**: `GET /api/books`, `GET /api/books/search`, `GET /api/books/:apiBookId`, serta endpoint admin `POST /api/books`, `PUT /api/books/:id`, `DELETE /api/books/:id`
- **Kategori**: `GET /api/categories` (7 kategori tetap: `literary-fiction`, `non-fiction`, `philosophy`, `art-design`, `poetry`, `nature-science`, `history`)
- **Penulis**: `GET /api/authors`, `GET /api/authors/:id`, serta endpoint admin `POST`/`PUT`/`DELETE /api/authors`
- **Review**: `GET /api/reviews/book/:apiBookId`, `GET /api/reviews/me`, `POST /api/reviews`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id`
- **Favorit**: `GET /api/favorites`, `POST /api/favorites`, `DELETE /api/favorites/:bookId`
- **Reading List**: `GET /api/reading-list`, `POST /api/reading-list`, `PUT /api/reading-list/:bookId`, `DELETE /api/reading-list/:bookId`

### Menjalankan Secara Lokal
1. **Server**:
   - Salin `server/.env.example` menjadi `server/.env` dan isi `DATABASE_URL`, `JWT_SECRET`, serta opsional `GOOGLE_BOOKS_API_KEY`.
   - Jalankan skema `server/database/schema.sql` ke PostgreSQL, lalu `npm install` di `server/`.
   - (Opsional) jalankan `npm run seed` (`server/scripts/seedBooks.js`) untuk mengisi koleksi awal dari Google Books.
   - Jalankan `npm run dev` atau `npm start` (default port `5000`).
2. **Client**:
   - Jalankan `npm install` lalu `npm run dev` di `client/` (port `5173`, proxy otomatis ke `/api`).
   - Build produksi diverifikasi dengan `npm run build` (`vite build` berhasil dengan 0 error).
