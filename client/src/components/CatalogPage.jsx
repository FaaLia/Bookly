import React, { useState, useMemo, useEffect } from 'react'
import { booksApi, categoriesApi } from '../services/api'
import BookCover from './BookCover'
import {
  SlidersHorizontal,
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  Search,
  BookOpen,
  X
} from 'lucide-react'

const CATEGORY_SEARCH_MAP = {
  all: 'bestseller literature',
  'literary-fiction': 'subject:fiction',
  'non-fiction': 'subject:nonfiction',
  philosophy: 'subject:philosophy',
  'art-design': 'subject:art',
  poetry: 'subject:poetry',
  'nature-science': 'subject:science',
  history: 'subject:history'
}

const RATING_OPTIONS = [
  { id: 'all', label: 'Semua Rating', minRating: 0 },
  { id: '4.5', label: '4.5 ke atas', minRating: 4.5 },
  { id: '4.0', label: '4.0 ke atas', minRating: 4.0 }
]

const ERA_OPTIONS = [
  { id: 'all', label: 'Semua Era' },
  { id: 'klasik', label: 'Klasik (Pra-1950)' },
  { id: 'modernis', label: 'Modernis (1950-1999)' },
  { id: 'kontemporer', label: 'Kontemporer (2000+)' }
]

const SORT_OPTIONS = [
  { id: 'curated', label: 'Terbaru', apiSort: 'newest' },
  { id: 'rating-desc', label: 'Rating Tertinggi', apiSort: 'rating' },
  { id: 'title-asc', label: 'Judul (A-Z)', apiSort: 'title' }
]

export default function CatalogPage({
  onNavigateHome,
  onNavigateBookDetail,
  onNavigateAuthor,
  initialCategory = 'all',
  searchQuery = '',
  onSearchQueryChange
}) {
  const [selectedQuickCategory, setSelectedQuickCategory] = useState(initialCategory)
  const [localSearch, setLocalSearch] = useState(searchQuery)
  const [submittedSearch, setSubmittedSearch] = useState(searchQuery)
  const [selectedRating, setSelectedRating] = useState('all')
  const [selectedEra, setSelectedEra] = useState('all')
  const [sortBy, setSortBy] = useState('curated')
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false)
  const [viewMode, setViewMode] = useState('grid')
  const [currentPage, setCurrentPage] = useState(1)

  const [categoriesList, setCategoriesList] = useState([])
  const [books, setBooks] = useState([])
  const [totalBooks, setTotalBooks] = useState(null)
  const [isGoogleResult, setIsGoogleResult] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setSelectedQuickCategory(initialCategory || 'all')
    setCurrentPage(1)
  }, [initialCategory])

  useEffect(() => {
    setLocalSearch(searchQuery)
    setSubmittedSearch(searchQuery)
    setCurrentPage(1)
  }, [searchQuery])

  useEffect(() => {
    const timer = setTimeout(() => {
      setSubmittedSearch(localSearch)
      setCurrentPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [localSearch])

  useEffect(() => {
    let aktif = true
    categoriesApi
      .getCategories()
      .then((data) => {
        if (aktif) setCategoriesList(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (aktif) setCategoriesList([])
      })
    return () => { aktif = false }
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const q = submittedSearch.trim()
    const apiSort = SORT_OPTIONS.find((s) => s.id === sortBy)?.apiSort || 'newest'

    const load = async () => {
      if (q) {
        const res = await booksApi.searchBooks({ q, page: currentPage, limit: 20 })
        if (!active) return
        setBooks(res.books || [])
        setTotalBooks(res.total ?? (res.books || []).length)
        setIsGoogleResult(true)
      } else {
        const res = await booksApi.getBooks({
          page: currentPage,
          limit: 20,
          category: selectedQuickCategory,
          sort: apiSort
        })
        if (!active) return
        if ((res.books || []).length === 0 && currentPage === 1) {
          const fallbackQ = CATEGORY_SEARCH_MAP[selectedQuickCategory] || CATEGORY_SEARCH_MAP.all
          const gRes = await booksApi.searchBooks({ q: fallbackQ, page: 1, limit: 20 })
          if (!active) return
          setBooks(gRes.books || [])
          setTotalBooks(gRes.total ?? (gRes.books || []).length)
          setIsGoogleResult(true)
        } else {
          setBooks(res.books || [])
          setTotalBooks(res.total ?? (res.books || []).length)
          setIsGoogleResult(false)
        }
      }
    }

    load()
      .catch((err) => {
        if (active) {
          setBooks([])
          setError(err.message || 'Gagal memuat buku dari server.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [submittedSearch, selectedQuickCategory, sortBy, currentPage])

  const handleResetFilters = () => {
    setSelectedQuickCategory('all')
    setLocalSearch('')
    setSubmittedSearch('')
    if (onSearchQueryChange) onSearchQueryChange('')
    setSelectedRating('all')
    setSelectedEra('all')
    setSortBy('curated')
    setCurrentPage(1)
  }

  const filteredBooks = useMemo(() => {
    let result = [...books]

    if (selectedRating !== 'all') {
      const min = parseFloat(selectedRating)
      result = result.filter((b) => b.rating != null && b.rating >= min)
    }

    if (selectedEra !== 'all') {
      result = result.filter((b) => {
        const yr = parseInt(b.year, 10)
        if (!yr) return false
        if (selectedEra === 'klasik') return yr < 1950
        if (selectedEra === 'modernis') return yr >= 1950 && yr < 2000
        return yr >= 2000
      })
    }

    if (isGoogleResult) {
      if (sortBy === 'rating-desc') {
        result.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
      } else if (sortBy === 'title-asc') {
        result.sort((a, b) => a.title.localeCompare(b.title))
      }
    }

    return result
  }, [books, selectedRating, selectedEra, sortBy, isGoogleResult])

  const totalPages = totalBooks ? Math.max(1, Math.min(20, Math.ceil(totalBooks / 20))) : (books.length === 20 ? currentPage + 1 : currentPage)

  return (
    <div className="w-full bg-[#FAF7F2] text-[#2E2722] min-h-screen">
      <main className="max-w-[1280px] mx-auto flex flex-col items-center pb-20">
        
        {/* ========================================================================= */}
        {/* SECTION 2: HEADER KATALOG & FILTER KATEGORI PILL                          */}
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
              Telusuri kurasi karya sastra terpilih, kumpulan esai kontemplatif, dan mahakarya pemikiran yang abadi.
            </p>
          </div>

          {/* Search Google Books */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setSubmittedSearch(localSearch)
              if (onSearchQueryChange) onSearchQueryChange(localSearch)
              setCurrentPage(1)
            }}
            className="w-full max-w-xl relative flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#736E65] absolute left-3.5 top-3 pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => {
                  setLocalSearch(e.target.value)
                  if (onSearchQueryChange) onSearchQueryChange(e.target.value)
                }}
                placeholder="Cari judul buku, penulis, atau ISBN di Google Books..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#DFD5C7] text-sm text-[#2E2722] placeholder-[#8C867C] focus:outline-none focus:border-[#483E37]"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('')
                    setSubmittedSearch('')
                    if (onSearchQueryChange) onSearchQueryChange('')
                    setCurrentPage(1)
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-2.5 text-[#8C867C] hover:text-[#2E2722] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#483E37] hover:bg-[#3D342E] text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Cari
            </button>
          </form>

          {/* Pill Filter Cepat dari Backend /api/categories */}
          <div className="w-full flex flex-row flex-wrap items-center gap-2.5 pt-1">
            {categoriesList.map((cat) => {
              const isActive = !submittedSearch.trim() && selectedQuickCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setLocalSearch('')
                    setSubmittedSearch('')
                    if (onSearchQueryChange) onSearchQueryChange('')
                    setSelectedQuickCategory(cat.id)
                    setCurrentPage(1)
                  }}
                  className={`h-7 px-4 py-1.5 rounded-full font-sans text-[12px] leading-4 font-medium transition-all cursor-pointer flex items-center justify-center ${
                    isActive
                      ? 'bg-[#483E37] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]'
                      : 'bg-[#EEE9E0] text-[#3D3A35] hover:bg-[#E5DFD4]'
                  }`}
                >
                  {cat.label}
                  {cat.books_count > 0 ? ` (${cat.books_count})` : ''}
                </button>
              )
            })}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 3: STRUKTUR KATALOG (2-KOLOM: SIDEBAR FILTER & BOOK GRID)          */}
        {/* ========================================================================= */}
        <section className="w-full px-6 flex flex-col lg:flex-row items-start gap-8 max-w-[1280px]">
          
          {/* ----------------------------------------------------------------------- */}
          {/* ASIDE - Kolom Kiri: Sidebar Filter Rapi & Minimalis                      */}
          {/* ----------------------------------------------------------------------- */}
          <aside className="w-full lg:w-[288px] flex-shrink-0 bg-[#FBF9F5] border border-[#E8E2D8] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] p-6 flex flex-col gap-6">
            
            {/* Sidebar Header: Filter Title & Reset */}
            <div className="w-full border-b border-[#ECE7DF] pb-3 flex flex-row justify-between items-center">
              <div className="flex flex-row items-center gap-2">
                <SlidersHorizontal className="w-[15px] h-[15px] text-[#483E37]" />
                <h2 className="font-serif font-medium text-[18px] leading-7 text-[#2E2722]">
                  Filter
                </h2>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-sans font-normal text-[12px] leading-4 text-[#736E65] underline hover:text-[#2E2722] transition-colors cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* Filter 1: Taraf Kurasi (Rating) */}
            <div className="w-full flex flex-col gap-3">
              <span className="font-sans font-semibold text-[12px] leading-4 tracking-[0.6px] uppercase text-[#736E65]">
                Taraf Kurasi
              </span>

              <div className="flex flex-col gap-1.5">
                {RATING_OPTIONS.map((item) => {
                  const isSelected = selectedRating === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedRating(item.id)}
                      className={`w-full h-8 px-2 rounded-lg flex flex-row justify-between items-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EEE9E0]/80'
                          : 'hover:bg-[#EEE9E0]/40'
                      }`}
                    >
                      <span
                        className={`font-sans text-[12px] leading-4 ${
                          isSelected
                            ? 'font-medium text-[#2E2722]'
                            : 'font-normal text-[#524E47]'
                        }`}
                      >
                        {item.label}
                      </span>
                      {isSelected && <Check className="w-3 h-3 text-[#483E37]" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Filter 2: Era Penerbitan */}
            <div className="w-full border-t border-[#ECE7DF] pt-3 flex flex-col gap-3">
              <span className="font-sans font-semibold text-[12px] leading-4 tracking-[0.6px] uppercase text-[#736E65]">
                Era Penerbitan
              </span>

              <div className="flex flex-col gap-1.5">
                {ERA_OPTIONS.map((item) => {
                  const isSelected = selectedEra === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedEra(item.id)}
                      className={`w-full h-7 px-3 rounded-lg flex flex-row justify-between items-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#483E37] text-white'
                          : 'text-[#38342E] hover:bg-[#EEE9E0]/50'
                      }`}
                    >
                      <span
                        className={`font-sans text-[12px] leading-4 ${
                          isSelected ? 'font-medium text-white' : 'font-normal text-[#38342E]'
                        }`}
                      >
                        {item.label}
                      </span>
                      {isSelected && <Check className="w-3 h-3 text-white stroke-[2.5]" />}
                    </button>
                  )
                })}
              </div>
            </div>

          </aside>

          {/* ----------------------------------------------------------------------- */}
          {/* KOLOM KANAN: Header Grid, Buku-Buku, & Paginasi                          */}
          {/* ----------------------------------------------------------------------- */}
          <div className="w-full lg:w-[912px] flex-1 flex flex-col">
            
            {/* Bar Informasi & Pengurutan */}
            <div className="w-full bg-[#FBF9F5] border border-[#E8E2D8] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] px-5 py-3 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              {/* Left text */}
              <div className="flex flex-row items-center gap-2">
                <h3 className="font-serif font-medium text-[18px] leading-7 text-[#2E2722]">
                  {submittedSearch.trim() ? `Hasil Google Books: "${submittedSearch.trim()}"` : 'Menampilkan Buku'}
                </h3>
                <span className="font-sans text-[12px] leading-4 text-[#8C867C]">
                  {loading
                    ? 'Memuat...'
                    : totalBooks != null
                      ? `${filteredBooks.length} buku (total ~${totalBooks})`
                      : `${filteredBooks.length} buku`}
                </span>
              </div>

              {/* Right controls */}
              <div className="flex flex-row items-center gap-4">
                {/* Sort dropdown */}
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
                      <div className="absolute right-0 mt-1 w-40 bg-white border border-[#E8E2D8] rounded-lg shadow-md py-1 z-30">
                        {SORT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.id)
                              setSortDropdownOpen(false)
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

            {/* Grid Kartu Buku */}
            {loading ? (
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[22px]">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <div key={n} className="h-[396.75px] rounded-[12px] bg-[#ECE7DF]/70 animate-pulse border border-[#E8E2D8]" />
                ))}
              </div>
            ) : error ? (
              <div className="w-full bg-red-50 border border-red-200 rounded-[12px] p-10 text-center">
                <p className="font-serif text-lg text-red-900 mb-2">Gagal Memuat Katalog</p>
                <p className="text-xs text-red-800 mb-4">{error}</p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 rounded-lg bg-[#483E37] text-white text-xs font-medium cursor-pointer"
                >
                  Coba Lagi
                </button>
              </div>
            ) : filteredBooks.length === 0 ? (
              <div className="w-full bg-[#FBF9F5] border border-[#E8E2D8] rounded-[12px] p-12 text-center">
                <p className="font-serif text-lg text-[#2E2722] mb-2">
                  Tidak ada buku yang cocok ditemukan.
                </p>
                <p className="text-xs text-[#736E65] mb-4">
                  Coba kata kunci pencarian lain atau reset filter katalog.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 rounded-lg bg-[#483E37] text-white text-xs font-medium cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[22px]">
                {filteredBooks.map((book) => (
                  <article
                    key={book.id}
                    onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id || book.id)}
                    className="box-border bg-[#FBF9F5] border border-[#E8E2D8] rounded-[12px] overflow-hidden flex flex-col group cursor-pointer transition-all duration-300 hover:shadow-md hover:-translate-y-1 h-[396.75px]"
                  >
                    {/* Background Book Cover Preview */}
                    <div className="w-full bg-[#ECE7DF] p-4 h-[263.75px] flex items-center justify-center relative overflow-hidden flex-shrink-0">
                      <BookCover
                        src={book.coverImage}
                        alt={book.title}
                        className="w-[179px] h-[231.75px] object-cover rounded shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-transform duration-500 group-hover:scale-102"
                      />
                    </div>

                    {/* Book Information */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      {/* Title & Author */}
                      <div className="flex flex-col gap-0.5">
                        <h3 className="font-serif font-semibold text-[16px] leading-[22px] text-[#2E2722] line-clamp-2 group-hover:text-[#3D342E] transition-colors">
                          {book.title}
                        </h3>
                        <p 
                          onClick={(e) => {
                            if (book.authorId && onNavigateAuthor) {
                              e.stopPropagation()
                              onNavigateAuthor(book.authorId)
                            }
                          }}
                          className="font-sans font-normal text-[12px] leading-4 text-[#736E65] hover:underline line-clamp-1"
                        >
                          {book.author}
                        </p>
                      </div>

                      {/* Divider & Rating info */}
                      <div className="border-t border-[#F0ECE4] pt-2 mt-auto flex flex-row justify-between items-center">
                        <div className="flex flex-row items-center gap-1">
                          <span className="font-sans font-medium text-[12px] leading-4 text-[#2E2722]">
                            {book.rating != null ? `Rating ${book.rating}` : 'Belum ada rating'}
                          </span>
                        </div>
                        <span className="font-sans font-normal text-[12px] leading-4 text-[#8C867C]">
                          {book.reviewsCount} ulasan
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              /* List View fallback */
              <div className="w-full flex flex-col gap-4">
                {filteredBooks.map((book) => (
                  <article
                    key={book.id}
                    onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id || book.id)}
                    className="box-border bg-[#FBF9F5] border border-[#E8E2D8] rounded-[12px] overflow-hidden flex flex-row group cursor-pointer transition-all duration-300 hover:shadow-md p-4 gap-6 items-center"
                  >
                    <div className="w-24 h-32 bg-[#ECE7DF] rounded-md p-2 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      <BookCover
                        src={book.coverImage}
                        alt={book.title}
                        className="w-full h-full object-cover rounded shadow-xs"
                      />
                    </div>

                    <div className="flex-1 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-[#8C867C]">
                          {book.categoryLabel || 'Umum'}
                        </span>
                        {book.year && book.year !== '-' && (
                          <span className="text-[11px] text-[#8C867C]">• {book.year}</span>
                        )}
                        {book.publisher && (
                          <span className="text-[11px] text-[#8C867C]">• {book.publisher}</span>
                        )}
                      </div>

                      <h3 className="font-serif font-semibold text-lg text-[#2E2722] group-hover:text-[#3D342E]">
                        {book.title}
                      </h3>
                      <p className="font-sans text-xs text-[#736E65]">Oleh {book.author}</p>
                      {book.description && (
                        <p className="font-sans text-xs text-[#666259] line-clamp-2 mt-1">
                          {book.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 pr-2">
                      <div className="flex items-center gap-1">
                        <span className="font-sans font-medium text-sm text-[#2E2722]">
                          {book.rating != null ? `Rating ${book.rating}` : 'Baru'}
                        </span>
                      </div>
                      <span className="font-sans text-xs text-[#8C867C]">
                        {book.reviewsCount} ulasan
                      </span>
                      <button
                        type="button"
                        className="mt-2 text-xs font-medium text-[#2E2722] bg-[#EEE9E0] px-3 py-1.5 rounded-lg group-hover:bg-[#483E37] group-hover:text-white transition-colors"
                      >
                        Detail Buku
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Paginasi Minimalis Bersih */}
            <div className="w-full mt-10 bg-[#FBF9F5] border border-[#E8E2D8] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
              {/* Page buttons */}
              <div className="flex flex-row items-center gap-1">
                <button
                  type="button"
                  aria-label="Halaman sebelumnya"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-8 h-8 rounded-lg bg-[#EEE9E0] flex items-center justify-center text-[#736E65] hover:bg-[#E5DFD4] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <span className="px-3 font-sans text-[13px] text-[#2E2722] font-medium">
                  Halaman {currentPage}{totalBooks ? ` dari ${totalPages}` : ''}
                </span>

                <button
                  type="button"
                  aria-label="Halaman berikutnya"
                  disabled={currentPage >= totalPages && books.length < 20}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="w-8 h-8 rounded-lg bg-[#EEE9E0] flex items-center justify-center text-[#38342E] hover:bg-[#E5DFD4] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Next Page / Load More button */}
              <button
                type="button"
                disabled={currentPage >= totalPages && books.length < 20}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="h-8 px-5 rounded-lg bg-[#EEE9E0] hover:bg-[#E5DFD4] disabled:opacity-50 transition-colors flex flex-row items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#2E2722]" />
                <span className="font-sans font-medium text-[12px] leading-4 text-[#2E2722]">
                  Halaman Selanjutnya
                </span>
              </button>
            </div>

          </div>

        </section>

      </main>
    </div>
  )
}
