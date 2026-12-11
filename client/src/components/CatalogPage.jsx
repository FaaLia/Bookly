import React, { useState, useEffect } from 'react'
import { booksApi, categoriesApi } from '../services/api'
import {
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  BookOpen
} from 'lucide-react'

// Opsi urutan sesuai instruksi server/API.md:
// "Kurasi Terbaik" -> sort=rating, "Terbaru" -> sort=newest, "Judul (A-Z)" -> sort=title
const SORT_OPTIONS = [
  { id: 'rating', label: 'Kurasi Terbaik' },
  { id: 'newest', label: 'Terbaru' },
  { id: 'title', label: 'Judul (A-Z)' }
]

// Fallback kategori default jika API sedang offline
const FALLBACK_CATEGORIES = [
  { slug: 'all', category_name: 'Semua' },
  { slug: 'literary-fiction', category_name: 'Fiksi Sastra' },
  { slug: 'non-fiction', category_name: 'Non-Fiksi' },
  { slug: 'philosophy', category_name: 'Filsafat & Esai' },
  { slug: 'art-design', category_name: 'Seni & Desain' },
  { slug: 'poetry', category_name: 'Puisi' },
  { slug: 'nature-science', category_name: 'Sains & Alam' },
  { slug: 'history', category_name: 'Sejarah' }
]

// Gambar sampul cadangan elegan bila cover_image bernilai null dari API
const DEFAULT_COVER_PLACEHOLDER = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=800&auto=format&fit=crop'

export default function CatalogPage({
  onNavigateHome,
  onNavigateBookDetail,
  onNavigateAuthor,
  initialCategory = 'all'
}) {
  // State kategori pill & pengurutan
  const [selectedQuickCategory, setSelectedQuickCategory] = useState(initialCategory)
  const [sortBy, setSortBy] = useState('rating') // default: 'rating' (Kurasi Terbaik)
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false)
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'list'
  const [currentPage, setCurrentPage] = useState(1)

  const [categoriesList, setCategoriesList] = useState([])

  useEffect(() => {
    let aktif = true
    categoriesApi.getCategories().then((data) => {
      if (aktif) setCategoriesList(data)
    })
    return () => {
      aktif = false
    }
  }, [])

  // State data murni dari API (tanpa CATALOG_BOOKS mock)
  const [categoriesList, setCategoriesList] = useState([])
  const [apiBooks, setApiBooks] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // 1. Ambil 7 kategori tetap dari GET /api/categories
  useEffect(() => {
    let isMounted = true
    categoriesApi.getCategories().then((cats) => {
      if (isMounted && Array.isArray(cats) && cats.length > 0) {
        setCategoriesList(cats)
      } else if (isMounted) {
        setCategoriesList(FALLBACK_CATEGORIES)
      }
    }).catch((err) => {
      console.warn('Gagal memuat kategori dari API, menggunakan fallback:', err)
      if (isMounted) {
        setCategoriesList(FALLBACK_CATEGORIES)
      }
    })
    return () => { isMounted = false }
  }, [])

  // 2. Ambil daftar buku dari GET /api/books
  // Klik pill -> kirim slug-nya sebagai ?category= ('all' = jangan kirim parameter category)
  // Urutan: "Kurasi Terbaik" -> sort=rating, "Terbaru" -> sort=newest, "Judul (A-Z)" -> sort=title
  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setErrorMessage('')

    const categoryParam = selectedQuickCategory && selectedQuickCategory !== 'all'
      ? selectedQuickCategory
      : undefined

    booksApi.getBooks({
      category: categoryParam,
      sort: sortBy,
      page: currentPage,
      limit: 20
    }).then((res) => {
      if (isMounted) {
        if (res && Array.isArray(res.books)) {
          setApiBooks(res.books)
        } else {
          setApiBooks([])
        }
        setIsLoading(false)
      }
    }).catch((err) => {
      console.warn('Gagal memuat buku dari API:', err)
      if (isMounted) {
        setApiBooks([])
        setErrorMessage(err.message || 'Gagal memuat koleksi buku dari server.')
        setIsLoading(false)
      }
    })

    return () => { isMounted = false }
  }, [selectedQuickCategory, sortBy, currentPage])

  // Helper tampilan nama penulis dari array authors
  const renderAuthors = (book) => {
    if (Array.isArray(book.authors) && book.authors.length > 0) {
      return book.authors.join(', ')
    }
    return book.author || 'Penulis Tidak Diketahui'
  }

  // Helper tampilan kategori dari array categories
  const renderCategory = (book) => {
    if (Array.isArray(book.categories) && book.categories.length > 0) {
      return book.categories[0]
    }
    return book.category || 'Koleksi Sastra'
  }

  // Helper slug penulis untuk navigasi profil penulis
  const getAuthorSlug = (book) => {
    if (Array.isArray(book.authors) && book.authors[0]) {
      return book.authors[0].toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')
    }
    if (book.authorId) return book.authorId
    if (book.author) return book.author.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')
    return 'julian-cross'
  }

  // Daftar kategori untuk pill: pastikan item 'all' ada di paling depan
  const displayCategories = categoriesList.length > 0 ? categoriesList : FALLBACK_CATEGORIES
  const hasAll = displayCategories.some(c => (c.slug || c.id) === 'all')
  const finalCategories = hasAll
    ? displayCategories
    : [{ slug: 'all', category_name: 'Semua', label: 'Semua' }, ...displayCategories]

  return (
    <div className="w-full bg-[#FAF7F2] text-[#2E2722] min-h-screen">
      <main className="max-w-[1280px] mx-auto flex flex-col items-center pb-20">
        
        {/* ========================================================================= */}
        {/* SECTION: HEADER KATALOG & FILTER KATEGORI PILL                            */}
        {/* ========================================================================= */}
        <section className="w-full px-6 py-10 pb-8 flex flex-col items-start gap-7 max-w-[1280px]">
          {/* Header Title & Subtitle */}
          <div className="max-w-[768px] flex flex-col items-start gap-2 pt-1">
            <span className="font-sans font-semibold text-[12px] leading-4 tracking-[0.6px] uppercase text-[#736E65]">
              Arsip &amp; Kurasi
            </span>

            <h1 className="font-serif text-[42px] sm:text-[48px] leading-[48px] tracking-[-1.2px] text-[#2E2722] font-normal">
              The Catalog
            </h1>

            <p className="font-sans font-normal text-[15px] sm:text-[16px] leading-[26px] text-[#666259]">
              Telusuri kurasi karya sastra terpilih, kumpulan esai kontemplatif, dan mahakarya pemikiran yang abadi langsung dari koleksi Bookly.
            </p>
          </div>

          {/* Pill Filter Kategori dari API */}
          <div className="w-full flex flex-row flex-wrap items-center gap-2.5 pt-1">
            {finalCategories.map((cat) => {
              const catSlug = cat.slug || cat.id || 'all'
              const catLabel = cat.category_name || cat.label || 'Kategori'
              const isActive = selectedQuickCategory === catSlug

              return (
                <button
                  key={catSlug}
                  type="button"
                  onClick={() => {
                    setSelectedQuickCategory(catSlug)
                    setCurrentPage(1) // reset ke halaman 1 saat ganti kategori
                  }}
                  className={`h-7 px-4 py-1.5 rounded-full font-sans text-[12px] leading-4 font-medium transition-all cursor-pointer flex items-center justify-center ${
                    isActive
                      ? 'bg-[#483E37] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]'
                      : 'bg-[#EEE9E0] text-[#3D3A35] hover:bg-[#E5DFD4]'
                  }`}
                >
                  {catLabel}
                </button>
              )
            })}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION: STRUKTUR KATALOG & GRID BUKU                                     */}
        {/* Catatan: Daftar centang genre, format, ketebalan, taraf kurasi, dan era     */}
        {/* telah dihapus/disembunyikan sesuai instruksi spesifikasi database API.     */}
        {/* ========================================================================= */}
        <section className="w-full px-6 flex flex-col items-start gap-6 max-w-[1280px]">
          
          {/* Kolom Buku Penuh (Clean & Focus) */}
          <div className="w-full flex-1 flex flex-col">
            
            {/* Bar Informasi & Pengurutan */}
            <div className="w-full bg-[#FBF9F5] border border-[#E8E2D8] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] px-5 py-3 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              {/* Left text */}
              <div className="flex flex-row items-center gap-2">
                <h3 className="font-serif font-medium text-[18px] leading-7 text-[#2E2722]">
                  Koleksi Buku
                </h3>
                <span className="font-sans text-[12px] leading-4 text-[#8C867C]">
                  {isLoading ? 'Memuat...' : `Menampilkan ${apiBooks.length} buku`}
                </span>
              </div>

              {/* Right controls */}
              <div className="flex flex-row items-center gap-4">
                {/* Sort dropdown: Kurasi Terbaik (rating), Terbaru (newest), Judul A-Z (title) */}
                <div className="flex flex-row items-center gap-2">
                  <span className="font-sans text-[12px] leading-4 text-[#736E65]">
                    Urutkan:
                  </span>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
                      className="h-7 px-3 bg-[#EEE9E0] rounded-lg font-sans text-[12px] text-[#26221F] flex items-center gap-2 cursor-pointer hover:bg-[#E5DFD4] transition-colors"
                    >
                      <span>
                        {SORT_OPTIONS.find((s) => s.id === sortBy)?.label || 'Kurasi Terbaik'}
                      </span>
                      <ChevronDown className="w-3 h-3 text-[#736E65]" />
                    </button>

                    {sortDropdownOpen && (
                      <div className="absolute right-0 mt-1 w-44 bg-white border border-[#E8E2D8] rounded-lg shadow-md py-1 z-30">
                        {SORT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.id)
                              setSortDropdownOpen(false)
                              setCurrentPage(1)
                            }}
                            className={`w-full px-3 py-1.5 text-left text-xs transition-colors flex items-center justify-between ${
                              sortBy === opt.id
                                ? 'bg-[#FAF7F2] text-[#2E2722] font-medium'
                                : 'text-[#524E47] hover:bg-[#FAF7F2]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {sortBy === opt.id && <Check className="w-3 h-3 text-[#483E37]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* View toggle (Grid / List) */}
                <div className="bg-[#EEE9E0] rounded-lg p-0.5 flex items-center">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Tampilan Grid"
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-white text-[#2E2722] shadow-xs'
                        : 'text-[#736E65] hover:text-[#2E2722]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="Tampilan Daftar"
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-white text-[#2E2722] shadow-xs'
                        : 'text-[#736E65] hover:text-[#2E2722]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Loading Indicator */}
            {isLoading ? (
              <div className="w-full py-24 flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-2 border-[#483E37] border-t-transparent rounded-full animate-spin" />
                <p className="font-serif text-[#666259] text-base italic">
                  Mengambil arsip kurasi buku dari koleksi...
                </p>
              </div>
            ) : errorMessage ? (
              <div className="w-full py-16 bg-[#FBF9F5] border border-[#E8E2D8] rounded-[12px] p-8 text-center flex flex-col items-center gap-3">
                <BookOpen className="w-10 h-10 text-[#8C867C]" />
                <h4 className="font-serif text-lg font-medium text-[#2E2722]">
                  Belum dapat menghubungkan ke koleksi
                </h4>
                <p className="font-sans text-xs text-[#736E65] max-w-md">
                  {errorMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedQuickCategory('all')}
                  className="mt-2 px-4 py-2 bg-[#483E37] text-white rounded-lg text-xs font-medium hover:bg-[#3D342E] transition-colors"
                >
                  Tampilkan Semua Kategori
                </button>
              </div>
            ) : apiBooks.length === 0 ? (
              /* Empty state jika tidak ada buku di kategori yang dipilih */
              <div className="w-full py-16 bg-[#FBF9F5] border border-[#E8E2D8] rounded-[12px] p-8 text-center flex flex-col items-center gap-3">
                <BookOpen className="w-10 h-10 text-[#8C867C]" />
                <h4 className="font-serif text-lg font-medium text-[#2E2722]">
                  Belum ada buku untuk kategori ini
                </h4>
                <p className="font-sans text-xs text-[#736E65] max-w-md">
                  Koleksi untuk kategori yang Anda pilih sedang dalam proses kurasi editorial. Silakan telusuri kategori lainnya.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedQuickCategory('all')}
                  className="mt-2 px-4 py-2 bg-[#483E37] text-white rounded-lg text-xs font-medium hover:bg-[#3D342E] transition-colors"
                >
                  Kembali ke Semua Buku
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              /* Grid Kartu Buku (Responsif 1/2/4 Kolom) */
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[22px]">
                {apiBooks.map((book) => {
                  const bookKey = book.api_book_id || (book.book_id ? String(book.book_id) : book.id)
                  const coverSrc = book.cover_image || book.coverImage || DEFAULT_COVER_PLACEHOLDER
                  const authorName = renderAuthors(book)
                  const authorSlug = getAuthorSlug(book)

                  return (
                    <article
                      key={bookKey}
                      onClick={() => onNavigateBookDetail && onNavigateBookDetail(bookKey)}
                      className="box-border bg-[#FBF9F5] border border-[#E8E2D8] rounded-[12px] overflow-hidden flex flex-col group cursor-pointer transition-all duration-300 hover:shadow-md hover:-translate-y-1 h-[396.75px]"
                    >
                      {/* Background Book Cover Preview */}
                      <div className="w-full bg-[#ECE7DF] p-4 h-[263.75px] flex items-center justify-center relative overflow-hidden flex-shrink-0">
                        <img
                          src={coverSrc}
                          alt={book.title || 'Sampul Buku'}
                          className="w-[179px] h-[231.75px] object-cover rounded shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-transform duration-500 group-hover:scale-102"
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_COVER_PLACEHOLDER
                          }}
                        />
                      </div>

                      {/* Book Information */}
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        {/* Title & Author */}
                        <div className="flex flex-col gap-0.5">
                          <h3 className="font-serif font-semibold text-[16px] leading-[22px] text-[#2E2722] line-clamp-2 group-hover:text-[#3D342E] transition-colors">
                            {book.title || 'Tanpa Judul'}
                          </h3>
                          <p 
                            onClick={(e) => {
                              if (onNavigateAuthor) {
                                e.stopPropagation()
                                onNavigateAuthor(authorSlug)
                              }
                            }}
                            className="font-sans font-normal text-[12px] leading-4 text-[#736E65] hover:underline"
                          >
                            {authorName}
                          </p>
                        </div>

                        {/* Divider & Rating info */}
                        <div className="border-t border-[#F0ECE4] pt-2 mt-auto flex flex-row justify-between items-center text-xs">
                          <span className="font-sans font-medium text-[#2E2722]">
                            {book.rating != null
                              ? `Rating ${Number(book.rating).toFixed(1)}`
                              : <span className="text-[#8C867C] font-normal">Belum ada rating</span>
                            }
                          </span>
                          <span className="font-sans font-normal text-[#8C867C]">
                            {(book.reviews_count || book.ratings_count)
                              ? `${book.reviews_count || book.ratings_count} ulasan`
                              : ''
                            }
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              /* List View Kartu Buku */
              <div className="w-full flex flex-col gap-4">
                {apiBooks.map((book) => {
                  const bookKey = book.api_book_id || (book.book_id ? String(book.book_id) : book.id)
                  const coverSrc = book.cover_image || book.coverImage || DEFAULT_COVER_PLACEHOLDER
                  const authorName = renderAuthors(book)
                  const categoryName = renderCategory(book)
                  const authorSlug = getAuthorSlug(book)
                  const year = book.published_date ? String(book.published_date).slice(0, 4) : ''

                  return (
                    <article
                      key={bookKey}
                      onClick={() => onNavigateBookDetail && onNavigateBookDetail(bookKey)}
                      className="box-border bg-[#FBF9F5] border border-[#E8E2D8] rounded-[12px] overflow-hidden flex flex-row group cursor-pointer transition-all duration-300 hover:shadow-md p-4 gap-6 items-center"
                    >
                      <div className="w-24 h-32 bg-[#ECE7DF] rounded-md p-2 flex items-center justify-center flex-shrink-0">
                        <img
                          src={coverSrc}
                          alt={book.title || 'Sampul Buku'}
                          className="w-full h-full object-cover rounded shadow-xs"
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_COVER_PLACEHOLDER
                          }}
                        />
                      </div>

                      <div className="flex-1 flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#8C867C]">
                            {categoryName}
                          </span>
                          {year && (
                            <span className="text-[11px] text-[#8C867C]">• {year}</span>
                          )}
                        </div>

                        <h3 className="font-serif font-semibold text-lg text-[#2E2722] group-hover:text-[#3D342E]">
                          {book.title || 'Tanpa Judul'}
                        </h3>
                        <p
                          onClick={(e) => {
                            if (onNavigateAuthor) {
                              e.stopPropagation()
                              onNavigateAuthor(authorSlug)
                            }
                          }}
                          className="font-sans text-xs text-[#736E65] hover:underline"
                        >
                          Oleh {authorName}
                        </p>
                        {book.description && (
                          <p className="font-sans text-xs text-[#666259] line-clamp-2 mt-1">
                            {book.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2 pr-2">
                        <span className="font-sans font-medium text-sm text-[#2E2722]">
                          {book.rating != null
                            ? `Rating ${Number(book.rating).toFixed(1)}`
                            : <span className="text-[#8C867C] font-normal text-xs">Belum ada rating</span>
                          }
                        </span>
                        <span className="font-sans text-xs text-[#8C867C]">
                          {(book.reviews_count || book.ratings_count)
                            ? `${book.reviews_count || book.ratings_count} ulasan`
                            : ''
                          }
                        </span>
                        <button
                          type="button"
                          className="mt-2 text-xs font-medium text-[#2E2722] bg-[#EEE9E0] px-3 py-1.5 rounded-lg group-hover:bg-[#483E37] group-hover:text-white transition-colors"
                        >
                          Detail Buku
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {/* Paginasi Minimalis Bersih */}
            {!isLoading && apiBooks.length > 0 && (
              <div className="w-full mt-10 bg-[#FBF9F5] border border-[#E8E2D8] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                {/* Page navigation */}
                <div className="flex flex-row items-center gap-1">
                  <button
                    type="button"
                    aria-label="Halaman sebelumnya"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      currentPage <= 1
                        ? 'opacity-40 cursor-not-allowed text-[#8C867C] bg-[#F2EDE4]'
                        : 'bg-[#EEE9E0] text-[#736E65] hover:bg-[#E5DFD4]'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span className="px-3 font-sans text-[13px] text-[#524E47]">
                    Halaman <strong className="text-[#2E2722]">{currentPage}</strong>
                  </span>

                  <button
                    type="button"
                    aria-label="Halaman berikutnya"
                    disabled={apiBooks.length < 20}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      apiBooks.length < 20
                        ? 'opacity-40 cursor-not-allowed text-[#8C867C] bg-[#F2EDE4]'
                        : 'bg-[#EEE9E0] text-[#38342E] hover:bg-[#E5DFD4]'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Next Page shortcut button */}
                {apiBooks.length >= 20 && (
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className="h-8 px-5 rounded-lg bg-[#EEE9E0] hover:bg-[#E5DFD4] transition-colors flex flex-row items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#2E2722]" />
                    <span className="font-sans font-medium text-[12px] leading-4 text-[#2E2722]">
                      Halaman Selanjutnya
                    </span>
                  </button>
                )}
              </div>
            )}

          </div>

        </section>

      </main>

      {/* ========================================================================= */}
      {/* FOOTER                                                                    */}
      {/* ========================================================================= */}
      <footer className="w-full bg-[#FAF7F2] border-t border-[#ECE7DF] py-8">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="font-sans font-normal text-[12px] leading-4 text-[#736E65]">
            © 2026 Bookly Media Nusantara. Hak Cipta Dilindungi.
          </p>
          <div className="flex flex-row items-center gap-6">
            <a
              href="#privacy"
              onClick={(e) => e.preventDefault()}
              className="font-sans font-normal text-[12px] leading-4 text-[#736E65] hover:text-[#2E2722] transition-colors"
            >
              Kebijakan Privasi
            </a>
            <a
              href="#terms"
              onClick={(e) => e.preventDefault()}
              className="font-sans font-normal text-[12px] leading-4 text-[#736E65] hover:text-[#2E2722] transition-colors"
            >
              Syarat &amp; Ketentuan
            </a>
            <a
              href="#contact"
              onClick={(e) => e.preventDefault()}
              className="font-sans font-normal text-[12px] leading-4 text-[#736E65] hover:text-[#2E2722] transition-colors"
            >
              Bantuan &amp; Kontak
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
