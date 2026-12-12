import React, { useState, useEffect, useCallback } from 'react'
import {
  adminApi,
  booksApi,
  authorsApi,
  categoriesApi,
  reviewsApi,
} from '../services/api'
import BookCover from './BookCover'
import {
  BookOpen,
  Users,
  MessageSquare,
  Feather,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Check,
  Shield,
  ArrowLeft,
  Download,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react'

export default function AdminPage({
  isLoggedIn = false,
  userProfile = null,
  onNavigateHome,
  onNavigateLogin,
  onNavigateBookDetail,
}) {
  const isAdmin = isLoggedIn && userProfile?.role === 'admin'

  const [activeTab, setActiveTab] = useState('books')
  const [categories, setCategories] = useState([])
  const [toast, setToast] = useState('')
  const [globalError, setGlobalError] = useState('')

  // Books state
  const [books, setBooks] = useState([])
  const [booksTotal, setBooksTotal] = useState(0)
  const [booksPage, setBooksPage] = useState(1)
  const [bookSearch, setBookSearch] = useState('')
  const [bookCatFilter, setBookCatFilter] = useState('all')
  const [loadingBooks, setLoadingBooks] = useState(false)

  // Google Books import state
  const [showImportPanel, setShowImportPanel] = useState(false)
  const [googleQuery, setGoogleQuery] = useState('')
  const [googleResults, setGoogleResults] = useState([])
  const [searchingGoogle, setSearchingGoogle] = useState(false)
  const [importingId, setImportingId] = useState(null)

  // Book Modal
  const [bookModalOpen, setBookModalOpen] = useState(false)
  const [editingBook, setEditingBook] = useState(null)
  const [bookForm, setBookForm] = useState({
    title: '',
    authorsText: '',
    categories: [],
    publisher: '',
    published_date: '',
    cover_image: '',
    description: '',
  })
  const [savingBook, setSavingBook] = useState(false)

  // Authors state
  const [authors, setAuthors] = useState([])
  const [authorSearch, setAuthorSearch] = useState('')
  const [loadingAuthors, setLoadingAuthors] = useState(false)
  const [authorModalOpen, setAuthorModalOpen] = useState(false)
  const [editingAuthor, setEditingAuthor] = useState(null)
  const [authorForm, setAuthorForm] = useState({ author_name: '', biography: '' })
  const [savingAuthor, setSavingAuthor] = useState(false)

  // Reviews moderation state
  const [reviews, setReviews] = useState([])
  const [reviewSearch, setReviewSearch] = useState('')
  const [loadingReviews, setLoadingReviews] = useState(false)

  // Users & overview state
  const [overview, setOverview] = useState(null)
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)

  // Confirm delete modal
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const notify = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setBookModalOpen(false)
        setAuthorModalOpen(false)
        setConfirmTarget(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const loadCategories = useCallback(async () => {
    try {
      const list = await categoriesApi.getCategories()
      setCategories((list || []).filter((c) => c.slug !== 'all'))
    } catch {
      // Handled per-view if needed
    }
  }, [])

  const loadBooks = useCallback(async () => {
    setLoadingBooks(true)
    setGlobalError('')
    try {
      const res = await booksApi.getBooks({
        page: booksPage,
        limit: 12,
        category: bookCatFilter === 'all' ? null : bookCatFilter,
        sort: 'newest',
        q: bookSearch,
      })
      setBooks(res.books || [])
      setBooksTotal(res.total || 0)
    } catch (err) {
      setGlobalError(err.message || 'Gagal memuat daftar buku.')
    } finally {
      setLoadingBooks(false)
    }
  }, [booksPage, bookCatFilter, bookSearch])

  const loadAuthors = useCallback(async () => {
    setLoadingAuthors(true)
    setGlobalError('')
    try {
      const list = await authorsApi.getAuthors(authorSearch)
      setAuthors(list || [])
    } catch (err) {
      setGlobalError(err.message || 'Gagal memuat daftar penulis.')
    } finally {
      setLoadingAuthors(false)
    }
  }, [authorSearch])

  const loadReviews = useCallback(async () => {
    setLoadingReviews(true)
    setGlobalError('')
    try {
      const res = await reviewsApi.getRecentReviews(50)
      setReviews(res.reviews || [])
    } catch (err) {
      setGlobalError(err.message || 'Gagal memuat daftar ulasan.')
    } finally {
      setLoadingReviews(false)
    }
  }, [])

  const loadUsersAndOverview = useCallback(async () => {
    setLoadingUsers(true)
    setGlobalError('')
    try {
      const [ov, us] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getUsers(),
      ])
      setOverview(ov)
      setUsers(us.users || [])
    } catch (err) {
      setGlobalError(err.message || 'Gagal memuat ringkasan pengguna.')
    } finally {
      setLoadingUsers(false)
    }
  }, [])

  useEffect(() => {
    if (!isAdmin) return
    loadCategories()
  }, [isAdmin, loadCategories])

  useEffect(() => {
    if (!isAdmin) return
    if (activeTab === 'books') loadBooks()
    else if (activeTab === 'authors') loadAuthors()
    else if (activeTab === 'reviews') loadReviews()
    else if (activeTab === 'users') {
      loadUsersAndOverview()
      loadCategories()
    }
  }, [isAdmin, activeTab, loadBooks, loadAuthors, loadReviews, loadUsersAndOverview, loadCategories])

  if (!isLoggedIn) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="w-12 h-12 rounded-full bg-[#EFE8DD] text-[#483E37] flex items-center justify-center mx-auto mb-4">
          <Shield className="w-5 h-5" />
        </div>
        <h1 className="font-serif text-3xl text-[#2E2722] mb-2">Panel Admin Bookly</h1>
        <p className="font-sans text-sm text-[#424844] mb-6">
          Silakan masuk menggunakan akun administrator untuk mengelola katalog buku, penulis, ulasan, dan pengguna.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onNavigateLogin}
            className="min-h-[44px] px-6 py-2.5 bg-[#483E37] hover:bg-[#3D342E] text-white font-sans text-sm font-medium rounded-lg cursor-pointer"
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={onNavigateHome}
            className="min-h-[44px] px-5 py-2.5 border border-[#DFD5C7] bg-white text-[#483E37] font-sans text-sm font-medium rounded-lg cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-4 border border-red-200">
          <Shield className="w-5 h-5" />
        </div>
        <h1 className="font-serif text-3xl text-[#2E2722] mb-2">Akses Ditolak (403)</h1>
        <p className="font-sans text-sm text-[#424844] mb-6">
          Akun <strong>{userProfile?.email}</strong> memiliki peran <strong>{userProfile?.role || 'user'}</strong> dan tidak memiliki hak akses halaman admin.
        </p>
        <button
          type="button"
          onClick={onNavigateHome}
          className="min-h-[44px] px-5 py-2.5 bg-[#483E37] hover:bg-[#3D342E] text-white font-sans text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </button>
      </div>
    )
  }

  // Handlers: Books
  const openCreateBook = () => {
    setEditingBook(null)
    setBookForm({
      title: '',
      authorsText: '',
      categories: [],
      publisher: '',
      published_date: '',
      cover_image: '',
      description: '',
    })
    setBookModalOpen(true)
  }

  const openEditBook = (book) => {
    setEditingBook(book)
    setBookForm({
      title: book.title || '',
      authorsText: (book.authors || []).join(', '),
      categories: book.categories || [],
      publisher: book.publisher || '',
      published_date: book.published_date || '',
      cover_image: book.coverImage || book.cover_image || '',
      description: book.description || '',
    })
    setBookModalOpen(true)
  }

  const toggleBookCategory = (catName) => {
    setBookForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(catName)
        ? prev.categories.filter((c) => c !== catName)
        : [...prev.categories, catName],
    }))
  }

  const handleSaveBook = async (e) => {
    e.preventDefault()
    if (!bookForm.title.trim()) {
      setGlobalError('Judul buku wajib diisi.')
      return
    }
    setSavingBook(true)
    setGlobalError('')
    const payload = {
      title: bookForm.title.trim(),
      authors: bookForm.authorsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      categories: bookForm.categories,
      publisher: bookForm.publisher.trim() || null,
      published_date: bookForm.published_date.trim() || null,
      cover_image: bookForm.cover_image.trim() || null,
      description: bookForm.description.trim() || null,
    }
    try {
      if (editingBook) {
        await adminApi.updateBook(editingBook.book_id, payload)
        notify('Data buku diperbarui.')
      } else {
        await adminApi.createBook(payload)
        notify('Buku baru ditambahkan ke koleksi.')
      }
      setBookModalOpen(false)
      await Promise.all([loadBooks(), loadCategories()])
    } catch (err) {
      setGlobalError(err.message || 'Gagal menyimpan buku.')
    } finally {
      setSavingBook(false)
    }
  }

  const handleGoogleSearch = async (e) => {
    e.preventDefault()
    if (!googleQuery.trim()) return
    setSearchingGoogle(true)
    setGlobalError('')
    try {
      const res = await booksApi.searchBooks({ q: googleQuery.trim(), limit: 8 })
      setGoogleResults(res.books || [])
    } catch (err) {
      setGlobalError(err.message || 'Gagal mencari di Google Books.')
    } finally {
      setSearchingGoogle(false)
    }
  }

  const handleImportGoogleBook = async (apiBookId) => {
    setImportingId(apiBookId)
    setGlobalError('')
    try {
      await booksApi.getBookDetail(apiBookId)
      notify('Buku berhasil diimpor ke database Bookly.')
      await Promise.all([loadBooks(), loadCategories()])
    } catch (err) {
      setGlobalError(err.message || 'Gagal mengimpor buku.')
    } finally {
      setImportingId(null)
    }
  }

  // Handlers: Authors
  const openCreateAuthor = () => {
    setEditingAuthor(null)
    setAuthorForm({ author_name: '', biography: '' })
    setAuthorModalOpen(true)
  }

  const openEditAuthor = (author) => {
    setEditingAuthor(author)
    setAuthorForm({
      author_name: author.author_name || '',
      biography: author.biography || '',
    })
    setAuthorModalOpen(true)
  }

  const handleSaveAuthor = async (e) => {
    e.preventDefault()
    if (!authorForm.author_name.trim()) {
      setGlobalError('Nama penulis wajib diisi.')
      return
    }
    setSavingAuthor(true)
    setGlobalError('')
    const payload = {
      author_name: authorForm.author_name.trim(),
      biography: authorForm.biography.trim() || null,
    }
    try {
      if (editingAuthor) {
        await adminApi.updateAuthor(editingAuthor.author_id, payload)
        notify('Data penulis diperbarui.')
      } else {
        await adminApi.createAuthor(payload)
        notify('Penulis baru ditambahkan.')
      }
      setAuthorModalOpen(false)
      await loadAuthors()
    } catch (err) {
      setGlobalError(err.message || 'Gagal menyimpan penulis.')
    } finally {
      setSavingAuthor(false)
    }
  }

  // Handler: Confirm Delete (book / author / review)
  const handleConfirmDelete = async () => {
    if (!confirmTarget) return
    setDeleting(true)
    setGlobalError('')
    try {
      if (confirmTarget.type === 'book') {
        await adminApi.deleteBook(confirmTarget.id)
        notify('Buku dihapus dari koleksi.')
        await Promise.all([loadBooks(), loadCategories()])
      } else if (confirmTarget.type === 'author') {
        await adminApi.deleteAuthor(confirmTarget.id)
        notify('Penulis dihapus.')
        await loadAuthors()
      } else if (confirmTarget.type === 'review') {
        await reviewsApi.deleteReview(confirmTarget.id)
        notify('Ulasan dihapus.')
        await loadReviews()
      }
      setConfirmTarget(null)
    } catch (err) {
      setGlobalError(err.message || 'Gagal menghapus item.')
      setConfirmTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  // Handler: User role toggle
  const handleToggleRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin'
    setGlobalError('')
    try {
      await adminApi.updateUserRole(u.user_id, nextRole)
      notify(`Peran ${u.name} diubah menjadi ${nextRole}.`)
      await loadUsersAndOverview()
    } catch (err) {
      setGlobalError(err.message || 'Gagal mengubah peran pengguna.')
    }
  }

  const totalBookPages = Math.max(1, Math.ceil(booksTotal / 12))
  const filteredReviews = reviewSearch.trim()
    ? reviews.filter((r) => {
        const q = reviewSearch.toLowerCase()
        return (
          (r.name || '').toLowerCase().includes(q) ||
          (r.book_title || '').toLowerCase().includes(q) ||
          (r.content || '').toLowerCase().includes(q)
        )
      })
    : reviews

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 py-8 md:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DFD5C7] mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold text-[#835418]">
            <Shield className="w-3.5 h-3.5" />
            Panel Administrator
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#2E2722] mt-1">
            Pengelolaan Katalog &amp; Pengguna
          </h1>
        </div>
        <p className="font-sans text-xs text-[#424844]">
          Masuk sebagai <strong>{userProfile?.name}</strong> ({userProfile?.email})
        </p>
      </div>

      {/* Toast & Global Error */}
      {toast && (
        <div className="mb-5 p-3.5 rounded-lg bg-[#483E37] text-white text-xs font-sans flex items-center gap-2 shadow-sm">
          <Check className="w-4 h-4 text-[#FABA75]" />
          <span>{toast}</span>
        </div>
      )}
      {globalError && (
        <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-sans flex items-center justify-between gap-3">
          <span>{globalError}</span>
          <button
            type="button"
            onClick={() => setGlobalError('')}
            aria-label="Tutup pesan error"
            className="p-1 hover:bg-red-100 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-2 mb-6 border-b border-[#ECE4D8]">
        {[
          { id: 'books', label: 'Kelola Buku', icon: BookOpen },
          { id: 'authors', label: 'Kelola Penulis', icon: Feather },
          { id: 'reviews', label: 'Moderasi Ulasan', icon: MessageSquare },
          { id: 'users', label: 'Pengguna & Ringkasan', icon: Users },
        ].map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 py-2 rounded-lg font-sans text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#483E37] text-white'
                  : 'bg-[#FAF7F2] text-[#424844] hover:bg-[#EFE8DD] hover:text-[#2E2722]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: KELOLA BUKU */}
      {activeTab === 'books' && (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#575049] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => {
                    setBookSearch(e.target.value)
                    setBooksPage(1)
                  }}
                  placeholder="Cari judul, penulis, atau ID buku..."
                  className="w-full min-h-[44px] pl-9 pr-4 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722] focus:outline-none focus:border-[#483E37]"
                />
              </div>

              <select
                value={bookCatFilter}
                onChange={(e) => {
                  setBookCatFilter(e.target.value)
                  setBooksPage(1)
                }}
                aria-label="Filter kategori buku"
                className="min-h-[44px] px-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722] focus:outline-none focus:border-[#483E37] cursor-pointer"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.category_name} ({cat.books_count})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setShowImportPanel((v) => !v)}
                className="min-h-[44px] px-4 py-2 border border-[#DFD5C7] bg-white hover:bg-[#FAF7F2] text-[#483E37] rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Impor Google Books</span>
              </button>
              <button
                type="button"
                onClick={openCreateBook}
                className="min-h-[44px] px-4 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Buku Manual</span>
              </button>
            </div>
          </div>

          {/* Google Books Import Drawer */}
          {showImportPanel && (
            <div className="p-5 bg-white border border-[#DFD5C7] rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-medium text-[#2E2722]">
                  Impor Buku dari Google Books
                </h2>
                <button
                  type="button"
                  onClick={() => setShowImportPanel(false)}
                  aria-label="Tutup panel impor"
                  className="p-1.5 text-[#575049] hover:text-[#2E2722] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleGoogleSearch} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={googleQuery}
                  onChange={(e) => setGoogleQuery(e.target.value)}
                  placeholder="Masukkan judul buku, ISBN, atau nama penulis..."
                  className="flex-1 min-h-[44px] px-3.5 bg-[#FAF7F2] border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722] focus:outline-none focus:border-[#483E37]"
                />
                <button
                  type="submit"
                  disabled={searchingGoogle}
                  className="min-h-[44px] px-5 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  {searchingGoogle ? 'Mencari...' : 'Cari'}
                </button>
              </form>

              {googleResults.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {googleResults.map((item) => (
                    <div
                      key={item.api_book_id}
                      className="flex items-center justify-between gap-3 p-3 bg-[#FAF7F2] border border-[#ECE4D8] rounded-lg"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-14 flex-shrink-0 rounded overflow-hidden bg-[#E8DFD3]">
                          <BookCover src={item.coverImage} alt={item.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-serif text-sm font-medium text-[#2E2722] truncate">
                            {item.title}
                          </p>
                          <p className="font-sans text-xs text-[#424844] truncate">{item.author}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={importingId === item.api_book_id}
                        onClick={() => handleImportGoogleBook(item.api_book_id)}
                        className="min-h-[38px] px-3 py-1.5 bg-[#483E37] hover:bg-[#3D342E] text-white rounded text-xs font-medium flex-shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        {importingId === item.api_book_id ? 'Mengimpor...' : 'Impor'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Books List */}
          {loadingBooks ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-20 bg-[#ECE7DF] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="p-10 bg-white border border-[#DFD5C7] rounded-xl text-center">
              <p className="font-serif text-xl text-[#2E2722] mb-1">Tidak ada buku ditemukan</p>
              <p className="font-sans text-xs text-[#424844]">
                Ubah kata kunci pencarian, filter kategori, atau tambah buku baru.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {books.map((book) => (
                <div
                  key={book.book_id || book.id}
                  className="bg-white border border-[#DFD5C7] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-12 h-16 flex-shrink-0 rounded overflow-hidden bg-[#E8DFD3]">
                      <BookCover src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-medium text-[#2E2722]">
                          {book.title}
                        </h3>
                        {book.api_book_id && (
                          <span className="text-[11px] font-mono text-[#575049] bg-[#FAF7F2] px-2 py-0.5 rounded border border-[#ECE4D8]">
                            {book.api_book_id}
                          </span>
                        )}
                      </div>
                      <p className="font-sans text-xs text-[#424844] mt-0.5">
                        {book.author}
                        {book.year && book.year !== '-' ? ` · ${book.year}` : ''}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {(book.categories || []).length > 0 ? (
                          book.categories.map((cat) => (
                            <span
                              key={cat}
                              className="px-2 py-0.5 rounded bg-[#EFE8DD] text-[#483E37] text-[11px] font-medium"
                            >
                              {cat}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-[#575049]">Tanpa kategori</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {onNavigateBookDetail && (
                      <button
                        type="button"
                        onClick={() => onNavigateBookDetail(book.api_book_id || book.id)}
                        className="min-h-[40px] px-3 py-1.5 border border-[#DFD5C7] hover:border-[#483E37] rounded-lg text-xs font-medium text-[#424844] inline-flex items-center gap-1.5 cursor-pointer"
                        title="Lihat halaman buku"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Detail</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditBook(book)}
                      className="min-h-[40px] px-3 py-1.5 border border-[#DFD5C7] hover:border-[#483E37] rounded-lg text-xs font-medium text-[#483E37] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTarget({
                          type: 'book',
                          id: book.book_id,
                          label: book.title,
                        })
                      }
                      className="min-h-[40px] px-3 py-1.5 border border-red-200 hover:bg-red-50 rounded-lg text-xs font-medium text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {totalBookPages > 1 && (
                <div className="flex items-center justify-between pt-3">
                  <span className="font-sans text-xs text-[#424844]">
                    Halaman {booksPage} dari {totalBookPages} ({booksTotal} buku)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={booksPage <= 1}
                      onClick={() => setBooksPage((p) => Math.max(1, p - 1))}
                      className="min-h-[40px] px-3 border border-[#DFD5C7] bg-white rounded-lg text-xs font-medium disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      disabled={booksPage >= totalBookPages}
                      onClick={() => setBooksPage((p) => Math.min(totalBookPages, p + 1))}
                      className="min-h-[40px] px-3 border border-[#DFD5C7] bg-white rounded-lg text-xs font-medium disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      Berikutnya
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: KELOLA PENULIS */}
      {activeTab === 'authors' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#575049] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={authorSearch}
                onChange={(e) => setAuthorSearch(e.target.value)}
                placeholder="Cari nama penulis..."
                className="w-full min-h-[44px] pl-9 pr-4 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722] focus:outline-none focus:border-[#483E37]"
              />
            </div>
            <button
              type="button"
              onClick={openCreateAuthor}
              className="min-h-[44px] px-4 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Penulis</span>
            </button>
          </div>

          {loadingAuthors ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 bg-[#ECE7DF] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : authors.length === 0 ? (
            <div className="p-10 bg-white border border-[#DFD5C7] rounded-xl text-center">
              <p className="font-serif text-xl text-[#2E2722]">Belum ada penulis yang cocok</p>
            </div>
          ) : (
            <div className="space-y-3">
              {authors.map((author) => (
                <div
                  key={author.author_id}
                  className="bg-white border border-[#DFD5C7] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-lg font-medium text-[#2E2722]">
                        {author.author_name}
                      </h3>
                      <span className="text-[11px] bg-[#EFE8DD] text-[#483E37] px-2 py-0.5 rounded font-medium">
                        {author.books_count} buku
                      </span>
                    </div>
                    <p className="font-sans text-xs text-[#424844] mt-1 line-clamp-2">
                      {author.biography || 'Biografi belum diisi.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditAuthor(author)}
                      className="min-h-[40px] px-3 py-1.5 border border-[#DFD5C7] hover:border-[#483E37] rounded-lg text-xs font-medium text-[#483E37] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTarget({
                          type: 'author',
                          id: author.author_id,
                          label: author.author_name,
                        })
                      }
                      className="min-h-[40px] px-3 py-1.5 border border-red-200 hover:bg-red-50 rounded-lg text-xs font-medium text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MODERASI ULASAN */}
      {activeTab === 'reviews' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#575049] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={reviewSearch}
              onChange={(e) => setReviewSearch(e.target.value)}
              placeholder="Filter ulasan berdasarkan pembaca, buku, atau isi..."
              className="w-full min-h-[44px] pl-9 pr-4 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722] focus:outline-none focus:border-[#483E37]"
            />
          </div>

          {loadingReviews ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 bg-[#ECE7DF] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="p-10 bg-white border border-[#DFD5C7] rounded-xl text-center">
              <p className="font-serif text-xl text-[#2E2722] mb-1">Belum ada ulasan</p>
              <p className="font-sans text-xs text-[#424844]">
                Ulasan yang ditulis oleh pengguna akan tampil di sini untuk dimoderasi.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((rev) => (
                <div
                  key={rev.review_id}
                  className="bg-white border border-[#DFD5C7] rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-sans">
                      <span className="font-semibold text-[#2E2722]">{rev.name}</span>
                      <span className="text-[#575049]">•</span>
                      <span className="font-medium text-[#835418]">Rating {rev.rating}/5</span>
                      <span className="text-[#575049]">•</span>
                      <span className="text-[#575049]">{rev.date}</span>
                    </div>
                    {rev.book_title && (
                      <p className="font-serif text-base font-medium text-[#483E37]">
                        Buku: {rev.book_title}
                      </p>
                    )}
                    <p className="font-sans text-sm text-[#424844] leading-relaxed">
                      {rev.content || '(Tanpa teks ulasan)'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setConfirmTarget({
                        type: 'review',
                        id: rev.review_id,
                        label: `ulasan oleh ${rev.name}`,
                      })
                    }
                    className="min-h-[40px] px-3 py-1.5 border border-red-200 hover:bg-red-50 rounded-lg text-xs font-medium text-red-700 inline-flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Ulasan</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PENGGUNA & RINGKASAN */}
      {activeTab === 'users' && (
        <div className="space-y-8">
          {/* Database Counts */}
          {overview && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Buku', value: overview.books_count },
                { label: 'Total Penulis', value: overview.authors_count },
                { label: 'Total Ulasan', value: overview.reviews_count },
                { label: 'Total Pengguna', value: overview.users_count },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white border border-[#DFD5C7] rounded-xl p-5"
                >
                  <p className="font-sans text-xs text-[#575049] uppercase tracking-wider">
                    {stat.label}
                  </p>
                  <p className="font-serif text-3xl font-medium text-[#2E2722] mt-1">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Category distribution */}
          {categories.length > 0 && (
            <div className="bg-white border border-[#DFD5C7] rounded-xl p-5">
              <h2 className="font-serif text-lg font-medium text-[#2E2722] mb-3">
                Distribusi Kategori Backend
              </h2>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <span
                    key={c.slug}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#ECE4D8] text-xs font-sans text-[#483E37]"
                  >
                    <strong>{c.category_name}</strong>: {c.books_count} buku
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Users list */}
          <div className="bg-white border border-[#DFD5C7] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#ECE4D8]">
              <h2 className="font-serif text-lg font-medium text-[#2E2722]">
                Daftar Pengguna Terdaftar ({users.length})
              </h2>
            </div>

            {loadingUsers ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-14 bg-[#ECE7DF] rounded animate-pulse" />
                ))}
              </div>
            ) : users.length === 0 ? (
              <p className="p-6 text-sm text-[#424844]">Belum ada pengguna terdaftar.</p>
            ) : (
              <div className="divide-y divide-[#ECE4D8]">
                {users.map((u) => {
                  const isSelf = u.user_id === userProfile?.user_id
                  return (
                    <div
                      key={u.user_id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-sans text-sm font-medium text-[#2E2722]">
                            {u.name}
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                              u.role === 'admin'
                                ? 'bg-[#483E37] text-white'
                                : 'bg-[#EFE8DD] text-[#483E37]'
                            }`}
                          >
                            {u.role}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#ECE4D8] text-[#575049]">
                            {u.auth_provider || 'local'}
                          </span>
                        </div>
                        <p className="font-sans text-xs text-[#424844] mt-0.5">
                          {u.email} · {u.reviews_count || 0} ulasan
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleRole(u)}
                          className="min-h-[40px] px-3.5 py-1.5 border border-[#DFD5C7] hover:border-[#483E37] rounded-lg text-xs font-medium text-[#483E37] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {isSelf
                            ? 'Akun Anda'
                            : u.role === 'admin'
                              ? 'Jadikan User'
                              : 'Jadikan Admin'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT BOOK */}
      {bookModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBookModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="book-modal-title"
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF7F2] border border-[#DFD5C7] rounded-xl shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="book-modal-title" className="font-serif text-2xl font-medium text-[#2E2722]">
                {editingBook ? 'Edit Buku' : 'Tambah Buku Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                aria-label="Tutup modal buku"
                className="p-2 text-[#575049] hover:text-[#2E2722] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4 font-sans">
              <div>
                <label className="block text-xs font-medium text-[#2E2722] mb-1">
                  Judul Buku *
                </label>
                <input
                  type="text"
                  required
                  value={bookForm.title}
                  onChange={(e) => setBookForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full min-h-[42px] px-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E2722] mb-1">
                  Penulis (pisahkan dengan koma jika lebih dari satu)
                </label>
                <input
                  type="text"
                  value={bookForm.authorsText}
                  onChange={(e) => setBookForm((p) => ({ ...p, authorsText: e.target.value }))}
                  placeholder="Contoh: Andrea Hirata, Eka Kurniawan"
                  className="w-full min-h-[42px] px-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#2E2722] mb-1.5">
                  Kategori
                </span>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const selected = bookForm.categories.includes(cat.category_name)
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => toggleBookCategory(cat.category_name)}
                        className={`min-h-[38px] px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#483E37] text-white border-[#483E37]'
                            : 'bg-white text-[#424844] border-[#DFD5C7] hover:border-[#483E37]'
                        }`}
                      >
                        {cat.category_name}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#2E2722] mb-1">
                    Penerbit
                  </label>
                  <input
                    type="text"
                    value={bookForm.publisher}
                    onChange={(e) => setBookForm((p) => ({ ...p, publisher: e.target.value }))}
                    className="w-full min-h-[42px] px-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E2722] mb-1">
                    Tanggal / Tahun Terbit
                  </label>
                  <input
                    type="text"
                    value={bookForm.published_date}
                    onChange={(e) =>
                      setBookForm((p) => ({ ...p, published_date: e.target.value }))
                    }
                    placeholder="Contoh: 2024 atau 2024-05-10"
                    className="w-full min-h-[42px] px-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E2722] mb-1">
                  URL Gambar Sampul (http/https)
                </label>
                <input
                  type="url"
                  value={bookForm.cover_image}
                  onChange={(e) => setBookForm((p) => ({ ...p, cover_image: e.target.value }))}
                  placeholder="https://..."
                  className="w-full min-h-[42px] px-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E2722] mb-1">
                  Deskripsi
                </label>
                <textarea
                  rows={4}
                  value={bookForm.description}
                  onChange={(e) => setBookForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full p-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="min-h-[42px] px-4 border border-[#DFD5C7] bg-white rounded-lg text-xs font-medium text-[#424844] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingBook}
                  className="min-h-[42px] px-5 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  {savingBook ? 'Menyimpan...' : 'Simpan Buku'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT AUTHOR */}
      {authorModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAuthorModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="author-modal-title"
            className="w-full max-w-lg bg-[#FAF7F2] border border-[#DFD5C7] rounded-xl shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="author-modal-title" className="font-serif text-2xl font-medium text-[#2E2722]">
                {editingAuthor ? 'Edit Penulis' : 'Tambah Penulis Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setAuthorModalOpen(false)}
                aria-label="Tutup modal penulis"
                className="p-2 text-[#575049] hover:text-[#2E2722] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAuthor} className="space-y-4 font-sans">
              <div>
                <label className="block text-xs font-medium text-[#2E2722] mb-1">
                  Nama Penulis *
                </label>
                <input
                  type="text"
                  required
                  value={authorForm.author_name}
                  onChange={(e) =>
                    setAuthorForm((p) => ({ ...p, author_name: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E2722] mb-1">
                  Biografi
                </label>
                <textarea
                  rows={4}
                  value={authorForm.biography}
                  onChange={(e) =>
                    setAuthorForm((p) => ({ ...p, biography: e.target.value }))
                  }
                  className="w-full p-3 bg-white border border-[#DFD5C7] rounded-lg text-sm text-[#2E2722]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAuthorModalOpen(false)}
                  className="min-h-[42px] px-4 border border-[#DFD5C7] bg-white rounded-lg text-xs font-medium text-[#424844] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingAuthor}
                  className="min-h-[42px] px-5 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  {savingAuthor ? 'Menyimpan...' : 'Simpan Penulis'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DELETE */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD5C7] rounded-xl shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-delete-title" className="font-serif text-xl font-medium text-[#2E2722] mb-2">
              Konfirmasi Penghapusan
            </h2>
            <p className="font-sans text-sm text-[#424844] mb-5">
              Anda yakin ingin menghapus <strong>{confirmTarget.label}</strong>? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="min-h-[40px] px-4 border border-[#DFD5C7] bg-white rounded-lg text-xs font-medium text-[#424844] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[40px] px-4 bg-red-700 hover:bg-red-800 text-white rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
