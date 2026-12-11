import React, { useState, useEffect, useCallback } from 'react'
import {
  Shield,
  BookOpen,
  Users,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  X,
  AlertCircle,
  CheckCircle2,
  Lock,
  LogIn,
  ArrowLeft,
  ExternalLink
} from 'lucide-react'
import { booksApi, authorsApi, categoriesApi } from '../services/api'

const FALLBACK_COVER =
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=400&auto=format&fit=crop'

const INITIAL_BOOK_FORM = {
  title: '',
  authorsText: '',
  categories: [],
  publisher: '',
  published_date: '',
  cover_image: '',
  api_book_id: '',
  description: ''
}

const INITIAL_AUTHOR_FORM = {
  author_name: '',
  biography: ''
}

export default function AdminPage({
  isLoggedIn = false,
  isAuthLoading = false,
  userProfile = null,
  initialTab = 'books',
  onTabChange,
  onNavigateHome,
  onNavigateLogin,
  onSwitchAccount,
  onNavigateBookDetail
}) {
  const isAdmin = isLoggedIn && userProfile?.role === 'admin'

  const [activeTab, setActiveTab] = useState(initialTab === 'authors' ? 'authors' : 'books')
  const [toast, setToast] = useState(null)

  // Categories for book form & filter
  const [categories, setCategories] = useState([])

  // Books state
  const [books, setBooks] = useState([])
  const [booksLoading, setBooksLoading] = useState(false)
  const [booksError, setBooksError] = useState('')
  const [bookSearch, setBookSearch] = useState('')
  const [bookCategoryFilter, setBookCategoryFilter] = useState('all')
  const [bookSort, setBookSort] = useState('newest')
  const [bookPage, setBookPage] = useState(1)

  // Authors state
  const [authors, setAuthors] = useState([])
  const [authorsLoading, setAuthorsLoading] = useState(false)
  const [authorsError, setAuthorsError] = useState('')
  const [authorSearch, setAuthorSearch] = useState('')

  // Book modal state
  const [bookModalOpen, setBookModalOpen] = useState(false)
  const [editingBook, setEditingBook] = useState(null)
  const [bookForm, setBookForm] = useState(INITIAL_BOOK_FORM)
  const [bookFormLoading, setBookFormLoading] = useState(false)
  const [bookFormError, setBookFormError] = useState('')

  // Author modal state
  const [authorModalOpen, setAuthorModalOpen] = useState(false)
  const [editingAuthor, setEditingAuthor] = useState(null)
  const [authorForm, setAuthorForm] = useState(INITIAL_AUTHOR_FORM)
  const [authorFormLoading, setAuthorFormLoading] = useState(false)
  const [authorFormError, setAuthorFormError] = useState('')

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null) // { type: 'book'|'author', id, label }
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const showToast = useCallback((type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }, [])

  useEffect(() => {
    setActiveTab(initialTab === 'authors' ? 'authors' : 'books')
  }, [initialTab])

  const handleSwitchTab = (tab) => {
    setActiveTab(tab)
    if (onTabChange) onTabChange(tab)
  }

  // Load 7 official categories from GET /api/categories
  useEffect(() => {
    let mounted = true
    categoriesApi
      .getCategoriesStrict()
      .then((list) => {
        if (!mounted) return
        setCategories((list || []).filter((c) => (c.slug || c.id) !== 'all'))
      })
      .catch(async () => {
        const fallback = await categoriesApi.getCategories()
        if (!mounted) return
        setCategories((fallback || []).filter((c) => (c.slug || c.id) !== 'all'))
      })
    return () => {
      mounted = false
    }
  }, [])

  const loadBooks = useCallback(async () => {
    if (!isAdmin) return
    setBooksLoading(true)
    setBooksError('')
    try {
      const res = await booksApi.getBooksStrict({
        page: bookPage,
        limit: 25,
        category: bookCategoryFilter !== 'all' ? bookCategoryFilter : null,
        sort: bookSort
      })
      setBooks(res.books || [])
    } catch (err) {
      setBooks([])
      setBooksError(err.message || 'Gagal memuat daftar buku dari server.')
    } finally {
      setBooksLoading(false)
    }
  }, [isAdmin, bookPage, bookCategoryFilter, bookSort])

  const loadAuthors = useCallback(async (query = '') => {
    if (!isAdmin) return
    setAuthorsLoading(true)
    setAuthorsError('')
    try {
      const list = await authorsApi.getAuthorsStrict(query.trim())
      setAuthors(list)
    } catch (err) {
      setAuthors([])
      setAuthorsError(err.message || 'Gagal memuat daftar penulis dari server.')
    } finally {
      setAuthorsLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    if (isAdmin && activeTab === 'books') {
      loadBooks()
    }
  }, [isAdmin, activeTab, loadBooks])

  useEffect(() => {
    if (isAdmin && activeTab === 'authors') {
      loadAuthors('')
    }
  }, [isAdmin, activeTab, loadAuthors])

  // Open Create Book modal
  const openCreateBookModal = () => {
    setEditingBook(null)
    setBookForm(INITIAL_BOOK_FORM)
    setBookFormError('')
    setBookModalOpen(true)
  }

  // Open Edit Book modal (fetch full detail so description/publisher aren't lost)
  const openEditBookModal = async (book) => {
    setEditingBook(book)
    setBookFormError('')
    setBookForm({
      title: book.title || '',
      authorsText: Array.isArray(book.authors) ? book.authors.join(', ') : '',
      categories: Array.isArray(book.categories) ? book.categories : [],
      publisher: book.publisher || '',
      published_date: book.published_date || '',
      cover_image: book.cover_image || '',
      api_book_id: book.api_book_id || '',
      description: book.description || ''
    })
    setBookModalOpen(true)

    if (book.api_book_id) {
      setBookFormLoading(true)
      try {
        const detail = await booksApi.getBookDetailStrict(book.api_book_id)
        setBookForm({
          title: detail.title || '',
          authorsText: Array.isArray(detail.authors) ? detail.authors.join(', ') : '',
          categories: Array.isArray(detail.categories) ? detail.categories : [],
          publisher: detail.publisher || '',
          published_date: detail.published_date || '',
          cover_image: detail.cover_image || '',
          api_book_id: detail.api_book_id || '',
          description: detail.description || ''
        })
      } catch (err) {
        setBookFormError(`Catatan: detail lengkap gagal dimuat (${err.message}).`)
      } finally {
        setBookFormLoading(false)
      }
    }
  }

  const toggleBookCategory = (categoryName) => {
    setBookForm((prev) => {
      const exists = prev.categories.includes(categoryName)
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== categoryName)
          : [...prev.categories, categoryName]
      }
    })
  }

  const handleSaveBook = async (e) => {
    e.preventDefault()
    const title = bookForm.title.trim()
    if (!title) {
      setBookFormError('Judul buku wajib diisi.')
      return
    }

    const cover = bookForm.cover_image.trim()
    if (cover && !/^https?:\/\//i.test(cover)) {
      setBookFormError('URL sampul harus diawali http:// atau https://.')
      return
    }

    const authorsArr = bookForm.authorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      title,
      authors: authorsArr,
      categories: bookForm.categories,
      publisher: bookForm.publisher.trim() || null,
      published_date: bookForm.published_date.trim() || null,
      cover_image: cover || null,
      description: bookForm.description.trim() || null
    }

    if (!editingBook && bookForm.api_book_id.trim()) {
      payload.api_book_id = bookForm.api_book_id.trim()
    }

    setBookFormLoading(true)
    setBookFormError('')
    try {
      if (editingBook) {
        if (!editingBook.book_id) {
          throw new Error('Buku ini belum memiliki book_id database.')
        }
        await booksApi.updateBook(editingBook.book_id, payload)
        showToast('success', `Buku "${title}" berhasil diperbarui.`)
      } else {
        await booksApi.createBook(payload)
        showToast('success', `Buku "${title}" berhasil ditambahkan.`)
      }
      setBookModalOpen(false)
      await loadBooks()
    } catch (err) {
      setBookFormError(err.message || 'Gagal menyimpan data buku.')
    } finally {
      setBookFormLoading(false)
    }
  }

  const openCreateAuthorModal = () => {
    setEditingAuthor(null)
    setAuthorForm(INITIAL_AUTHOR_FORM)
    setAuthorFormError('')
    setAuthorModalOpen(true)
  }

  const openEditAuthorModal = (author) => {
    setEditingAuthor(author)
    setAuthorForm({
      author_name: author.author_name || author.name || '',
      biography: author.biography || ''
    })
    setAuthorFormError('')
    setAuthorModalOpen(true)
  }

  const handleSaveAuthor = async (e) => {
    e.preventDefault()
    const authorName = authorForm.author_name.trim()
    if (!authorName) {
      setAuthorFormError('Nama penulis wajib diisi.')
      return
    }

    setAuthorFormLoading(true)
    setAuthorFormError('')
    try {
      const payload = {
        author_name: authorName,
        biography: authorForm.biography.trim() || null
      }
      if (editingAuthor) {
        await authorsApi.updateAuthor(editingAuthor.author_id, payload)
        showToast('success', `Penulis "${authorName}" berhasil diperbarui.`)
      } else {
        await authorsApi.createAuthor(payload)
        showToast('success', `Penulis "${authorName}" berhasil ditambahkan.`)
      }
      setAuthorModalOpen(false)
      await loadAuthors(authorSearch)
    } catch (err) {
      setAuthorFormError(err.message || 'Gagal menyimpan data penulis.')
    } finally {
      setAuthorFormLoading(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleteLoading(true)
    setDeleteError('')
    try {
      if (deleteTarget.type === 'book') {
        await booksApi.deleteBook(deleteTarget.id)
        showToast('success', `Buku "${deleteTarget.label}" dihapus.`)
        setDeleteTarget(null)
        await loadBooks()
      } else {
        await authorsApi.deleteAuthor(deleteTarget.id)
        showToast('success', `Penulis "${deleteTarget.label}" dihapus.`)
        setDeleteTarget(null)
        await loadAuthors(authorSearch)
      }
    } catch (err) {
      setDeleteError(err.message || 'Gagal menghapus data.')
    } finally {
      setDeleteLoading(false)
    }
  }

  // Client-side quick filter on currently fetched books
  const filteredBooks = books.filter((b) => {
    const q = bookSearch.trim().toLowerCase()
    if (!q) return true
    const authorsJoined = Array.isArray(b.authors) ? b.authors.join(' ').toLowerCase() : ''
    return (
      (b.title || '').toLowerCase().includes(q) ||
      authorsJoined.includes(q) ||
      (b.api_book_id || '').toLowerCase().includes(q) ||
      String(b.book_id || '').includes(q)
    )
  })

  // 1. Loading Auth State
  if (isAuthLoading) {
    return (
      <div className="min-h-[70vh] bg-[#FCF9F3] flex items-center justify-center px-6 py-16">
        <div className="bg-[#FAF7F2] border border-[#DFD5C7] rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
          <div className="w-8 h-8 border-2 border-[#483E37]/25 border-t-[#483E37] rounded-full animate-spin mx-auto mb-4" />
          <h2 className="font-serif text-xl text-[#2E2722] mb-1">Memverifikasi Sesi Admin</h2>
          <p className="font-sans text-xs text-[#736E65]">Memeriksa kredensial akun Anda...</p>
        </div>
      </div>
    )
  }

  // 2. Not Logged In Gate
  if (!isLoggedIn) {
    return (
      <div className="min-h-[70vh] bg-[#FCF9F3] flex items-center justify-center px-6 py-16">
        <div className="bg-white border border-[#DFD5C7] rounded-2xl p-8 sm:p-10 max-w-lg w-full text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#EAE2DC] flex items-center justify-center mx-auto mb-5">
            <Lock className="w-6 h-6 text-[#483E37]" />
          </div>
          <span className="inline-block text-[11px] font-sans font-semibold tracking-widest uppercase text-[#835418] mb-2">
            Panel Administrasi Bookly
          </span>
          <h1 className="font-serif text-3xl text-[#2E2722] font-medium mb-3">
            Masuk Diperlukan
          </h1>
          <p className="font-sans text-sm text-[#424844] leading-relaxed mb-7">
            Halaman admin hanya dapat diakses setelah Anda masuk menggunakan akun dengan hak akses administrator (<code className="px-1.5 py-0.5 rounded bg-[#F6F3ED] text-xs">role: admin</code>).
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={onNavigateLogin}
              className="px-6 py-3 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white font-sans text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk ke Akun Admin</span>
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-6 py-3 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE2DC] border border-[#DFD5C7] text-[#483E37] font-sans text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 3. Logged In but Non-Admin Gate
  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] bg-[#FCF9F3] flex items-center justify-center px-6 py-16">
        <div className="bg-white border border-[#DFD5C7] rounded-2xl p-8 sm:p-10 max-w-lg w-full text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-5">
            <Shield className="w-6 h-6 text-amber-700" />
          </div>
          <span className="inline-block text-[11px] font-sans font-semibold tracking-widest uppercase text-amber-800 mb-2">
            Akses Terbatas (403)
          </span>
          <h1 className="font-serif text-3xl text-[#2E2722] font-medium mb-3">
            Khusus Akun Administrator
          </h1>
          <p className="font-sans text-sm text-[#424844] leading-relaxed mb-4">
            Anda saat ini masuk sebagai <strong>{userProfile?.name}</strong>{' '}
            {userProfile?.email ? `(${userProfile.email})` : ''} dengan peran{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#F6F3ED] text-xs">{userProfile?.role || 'user'}</code>.
          </p>
          <p className="font-sans text-xs text-[#736E65] leading-relaxed mb-7">
            Untuk mengelola katalog buku dan penulis, masuk menggunakan akun yang memiliki <code className="px-1 py-0.5 rounded bg-[#F6F3ED]">role = &apos;admin&apos;</code> di database.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={onSwitchAccount}
              className="px-6 py-3 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white font-sans text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk dengan Akun Lain</span>
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-6 py-3 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE2DC] border border-[#DFD5C7] text-[#483E37] font-sans text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 4. Authenticated Admin Dashboard
  return (
    <div className="w-full bg-[#FCF9F3] min-h-screen text-[#1C1C18] font-sans pb-20">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-xs flex items-center gap-3 border ${
            toast.type === 'error'
              ? 'bg-red-900 text-white border-red-700'
              : 'bg-[#483E37] text-[#FAF7F2] border-[#6B5E53]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#FABA75] flex-shrink-0" />
          )}
          <span className="font-medium">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-75 hover:opacity-100 ml-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="w-full border-b border-[#ECE4D8] py-3.5 px-6 bg-[#FAF7F2]/80">
        <div className="max-w-[1280px] mx-auto flex items-center gap-2 text-xs text-[#737973]">
          <button
            type="button"
            onClick={onNavigateHome}
            className="hover:text-[#483E37] transition-colors cursor-pointer"
          >
            Beranda
          </button>
          <ChevronRight className="w-3 h-3 text-[#C2C8C2]" />
          <span className="text-[#483E37] font-semibold">Panel Admin</span>
        </div>
      </div>

      {/* Header */}
      <section className="w-full bg-gradient-to-b from-[#FAF7F2] to-[#FCF9F3] border-b border-[#ECE4D8] py-8 px-6">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAE2DC] text-[#483E37] text-[11px] font-semibold uppercase tracking-wider mb-3">
              <Shield className="w-3.5 h-3.5" />
              <span>Administrator Sanctuary</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#2E2722] tracking-tight">
              Panel Kurasi &amp; Administrasi
            </h1>
            <p className="text-sm text-[#524E47] mt-1.5">
              Masuk sebagai <strong>{userProfile?.name}</strong> ({userProfile?.email}). Kelola koleksi buku dan data penulis Bookly secara langsung.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-2 bg-[#F0EAE0] p-1.5 rounded-xl border border-[#DFD5C7] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => handleSwitchTab('books')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'books'
                  ? 'bg-[#483E37] text-[#FAF7F2] shadow-sm'
                  : 'text-[#524E47] hover:text-[#2E2722]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Kelola Buku</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('authors')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'authors'
                  ? 'bg-[#483E37] text-[#FAF7F2] shadow-sm'
                  : 'text-[#524E47] hover:text-[#2E2722]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Kelola Penulis</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-6 pt-8">
        {activeTab === 'books' ? (
          <div>
            {/* Toolbar */}
            <div className="bg-[#FAF7F2] border border-[#E8E2D8] rounded-2xl p-4 sm:p-5 mb-6 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-[#8C7767] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="Filter judul, penulis, atau ID buku..."
                    className="w-full h-10 pl-10 pr-4 bg-white border border-[#DFD5C7] rounded-lg text-xs text-[#2E2722] placeholder-[#8C867C] focus:outline-none focus:border-[#483E37]"
                  />
                </div>

                <select
                  value={bookCategoryFilter}
                  onChange={(e) => {
                    setBookCategoryFilter(e.target.value)
                    setBookPage(1)
                  }}
                  aria-label="Filter kategori"
                  className="h-10 px-3 bg-white border border-[#DFD5C7] rounded-lg text-xs text-[#2E2722] focus:outline-none focus:border-[#483E37]"
                >
                  <option value="all">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.slug || cat.id} value={cat.slug || cat.id}>
                      {cat.category_name || cat.label}
                    </option>
                  ))}
                </select>

                <select
                  value={bookSort}
                  onChange={(e) => {
                    setBookSort(e.target.value)
                    setBookPage(1)
                  }}
                  aria-label="Urutkan buku"
                  className="h-10 px-3 bg-white border border-[#DFD5C7] rounded-lg text-xs text-[#2E2722] focus:outline-none focus:border-[#483E37]"
                >
                  <option value="newest">Terbaru</option>
                  <option value="rating">Kurasi Terbaik</option>
                  <option value="title">Judul (A-Z)</option>
                </select>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={loadBooks}
                  disabled={booksLoading}
                  className="h-10 px-3.5 rounded-lg bg-white hover:bg-[#F0EAE0] border border-[#DFD5C7] text-[#483E37] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${booksLoading ? 'animate-spin' : ''}`} />
                  <span>Muat Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateBookModal}
                  className="h-10 px-4 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Buku</span>
                </button>
              </div>
            </div>

            {booksError && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Gagal memuat buku dari API</p>
                  <p className="mt-0.5">{booksError}</p>
                </div>
              </div>
            )}

            {/* Books Table */}
            <div className="bg-white border border-[#E8E2D8] rounded-2xl overflow-hidden shadow-xs">
              {booksLoading ? (
                <div className="py-16 text-center text-xs text-[#736E65]">
                  <div className="w-6 h-6 border-2 border-[#483E37]/25 border-t-[#483E37] rounded-full animate-spin mx-auto mb-3" />
                  Memuat daftar buku dari server...
                </div>
              ) : filteredBooks.length === 0 ? (
                <div className="py-16 text-center px-6">
                  <BookOpen className="w-8 h-8 text-[#C4B9AD] mx-auto mb-3" />
                  <p className="font-serif text-lg text-[#2E2722]">Tidak ada buku yang sesuai</p>
                  <p className="text-xs text-[#736E65] mt-1">
                    Ubah kata kunci pencarian atau tambahkan buku baru ke koleksi.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF7F2] border-b border-[#ECE4D8] text-[11px] font-semibold uppercase tracking-wider text-[#736E65]">
                        <th className="py-3.5 px-4">Buku</th>
                        <th className="py-3.5 px-4">Penulis</th>
                        <th className="py-3.5 px-4">Kategori</th>
                        <th className="py-3.5 px-4">Tahun</th>
                        <th className="py-3.5 px-4">Rating</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAE0] text-xs">
                      {filteredBooks.map((book) => (
                        <tr key={book.book_id || book.api_book_id} className="hover:bg-[#FCF9F3] transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3 min-w-[230px]">
                              <img
                                src={book.cover_image || book.coverImage || FALLBACK_COVER}
                                alt={book.title}
                                onError={(e) => {
                                  e.currentTarget.src = FALLBACK_COVER
                                }}
                                className="w-10 h-14 rounded object-cover bg-[#EAE2DC] border border-[#DFD5C7] flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id)}
                                  className="font-serif text-sm font-semibold text-[#2E2722] hover:text-[#835418] text-left inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <span className="truncate max-w-[220px]">{book.title}</span>
                                  <ExternalLink className="w-3 h-3 opacity-50 flex-shrink-0" />
                                </button>
                                <p className="text-[11px] text-[#8C867C] mt-0.5">
                                  ID: {book.book_id ?? '-'} • {book.api_book_id}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#424844]">
                            {Array.isArray(book.authors) && book.authors.length > 0
                              ? book.authors.join(', ')
                              : '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {Array.isArray(book.categories) && book.categories.length > 0 ? (
                                book.categories.map((cat) => (
                                  <span
                                    key={cat}
                                    className="px-2 py-0.5 rounded-full bg-[#EAE2DC] text-[#483E37] text-[11px] font-medium"
                                  >
                                    {cat}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[#8C867C]">—</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#524E47] whitespace-nowrap">
                            {book.published_date ? String(book.published_date).slice(0, 10) : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-[#483E37] whitespace-nowrap">
                            {book.rating != null ? `${book.rating} (${book.ratings_count || 0})` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditBookModal(book)}
                                disabled={!book.book_id}
                                title="Edit buku"
                                className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE2DC] border border-[#DFD5C7] text-[#483E37] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError('')
                                  setDeleteTarget({
                                    type: 'book',
                                    id: book.book_id,
                                    label: book.title
                                  })
                                }}
                                disabled={!book.book_id}
                                title="Hapus buku"
                                className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Pagination */}
            <div className="mt-5 flex items-center justify-between bg-[#FAF7F2] border border-[#E8E2D8] rounded-xl px-5 py-3 text-xs text-[#524E47]">
              <span>
                Menampilkan <strong>{filteredBooks.length}</strong> buku di halaman {bookPage}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={bookPage <= 1 || booksLoading}
                  onClick={() => setBookPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#DFD5C7] hover:bg-[#EAE2DC] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={books.length < 25 || booksLoading}
                  onClick={() => setBookPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#DFD5C7] hover:bg-[#EAE2DC] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {/* Authors Toolbar */}
            <div className="bg-[#FAF7F2] border border-[#E8E2D8] rounded-2xl p-4 sm:p-5 mb-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  loadAuthors(authorSearch)
                }}
                className="flex gap-2 flex-1 max-w-md"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8C7767] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={authorSearch}
                    onChange={(e) => setAuthorSearch(e.target.value)}
                    placeholder="Cari nama penulis..."
                    className="w-full h-10 pl-10 pr-4 bg-white border border-[#DFD5C7] rounded-lg text-xs text-[#2E2722] placeholder-[#8C867C] focus:outline-none focus:border-[#483E37]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-white hover:bg-[#F0EAE0] border border-[#DFD5C7] text-[#483E37] text-xs font-medium cursor-pointer"
                >
                  Cari
                </button>
              </form>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => loadAuthors(authorSearch)}
                  disabled={authorsLoading}
                  className="h-10 px-3.5 rounded-lg bg-white hover:bg-[#F0EAE0] border border-[#DFD5C7] text-[#483E37] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${authorsLoading ? 'animate-spin' : ''}`} />
                  <span>Muat Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateAuthorModal}
                  className="h-10 px-4 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Penulis</span>
                </button>
              </div>
            </div>

            {authorsError && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Gagal memuat penulis dari API</p>
                  <p className="mt-0.5">{authorsError}</p>
                </div>
              </div>
            )}

            {/* Authors Table */}
            <div className="bg-white border border-[#E8E2D8] rounded-2xl overflow-hidden shadow-xs">
              {authorsLoading ? (
                <div className="py-16 text-center text-xs text-[#736E65]">
                  <div className="w-6 h-6 border-2 border-[#483E37]/25 border-t-[#483E37] rounded-full animate-spin mx-auto mb-3" />
                  Memuat daftar penulis...
                </div>
              ) : authors.length === 0 ? (
                <div className="py-16 text-center px-6">
                  <Users className="w-8 h-8 text-[#C4B9AD] mx-auto mb-3" />
                  <p className="font-serif text-lg text-[#2E2722]">Penulis tidak ditemukan</p>
                  <p className="text-xs text-[#736E65] mt-1">
                    Coba kata kunci lain atau tambahkan penulis baru.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF7F2] border-b border-[#ECE4D8] text-[11px] font-semibold uppercase tracking-wider text-[#736E65]">
                        <th className="py-3.5 px-4">ID</th>
                        <th className="py-3.5 px-4">Nama Penulis</th>
                        <th className="py-3.5 px-4">Biografi</th>
                        <th className="py-3.5 px-4">Jumlah Buku</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAE0] text-xs">
                      {authors.map((author) => (
                        <tr key={author.author_id} className="hover:bg-[#FCF9F3] transition-colors">
                          <td className="py-3.5 px-4 text-[#8C867C] whitespace-nowrap">
                            #{author.author_id}
                          </td>
                          <td className="py-3.5 px-4 font-serif text-sm font-semibold text-[#2E2722] whitespace-nowrap">
                            {author.author_name}
                          </td>
                          <td className="py-3.5 px-4 text-[#524E47] max-w-md">
                            <p className="line-clamp-2">
                              {author.biography || <span className="italic text-[#8C867C]">Belum ada biografi</span>}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EAE2DC] text-[#483E37] font-medium">
                              {author.books_count ?? 0} buku
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditAuthorModal(author)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE2DC] border border-[#DFD5C7] text-[#483E37] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError('')
                                  setDeleteTarget({
                                    type: 'author',
                                    id: author.author_id,
                                    label: author.author_name
                                  })
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Book Create / Edit Modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#DFD5C7] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECE4D8] bg-[#FAF7F2]">
              <h2 className="font-serif text-xl font-medium text-[#2E2722]">
                {editingBook ? `Edit Buku #${editingBook.book_id}` : 'Tambah Buku Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="p-1.5 rounded-lg text-[#736E65] hover:text-[#2E2722] hover:bg-[#EAE2DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="p-6 space-y-4 text-xs">
              {bookFormError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{bookFormError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#2E2722] mb-1">
                    Judul Buku <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.title}
                    onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                    placeholder="Contoh: Laskar Pelangi"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#2E2722] mb-1">
                    Penulis <span className="text-[#8C867C] font-normal">(pisahkan dengan koma)</span>
                  </label>
                  <input
                    type="text"
                    value={bookForm.authorsText}
                    onChange={(e) => setBookForm({ ...bookForm, authorsText: e.target.value })}
                    placeholder="Contoh: Andrea Hirata, Penulis B"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#2E2722] mb-1.5">
                    Kategori (7 Kategori Resmi)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const catName = cat.category_name || cat.label
                      const selected = bookForm.categories.includes(catName)
                      return (
                        <button
                          key={catName}
                          type="button"
                          onClick={() => toggleBookCategory(catName)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#483E37] text-white border-[#483E37]'
                              : 'bg-[#FAF7F2] text-[#483E37] border-[#DFD5C7] hover:bg-[#EAE2DC]'
                          }`}
                        >
                          {catName}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-[#2E2722] mb-1">Penerbit</label>
                  <input
                    type="text"
                    value={bookForm.publisher}
                    onChange={(e) => setBookForm({ ...bookForm, publisher: e.target.value })}
                    placeholder="Contoh: Bentang Pustaka"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#2E2722] mb-1">Tanggal / Tahun Terbit</label>
                  <input
                    type="text"
                    value={bookForm.published_date}
                    onChange={(e) => setBookForm({ ...bookForm, published_date: e.target.value })}
                    placeholder="Contoh: 2024 atau 2024-05-01"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#2E2722] mb-1">URL Gambar Sampul</label>
                  <input
                    type="url"
                    value={bookForm.cover_image}
                    onChange={(e) => setBookForm({ ...bookForm, cover_image: e.target.value })}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#2E2722] mb-1">
                    API Book ID {editingBook ? '(tidak dapat diubah)' : '(opsional)'}
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingBook)}
                    value={bookForm.api_book_id}
                    onChange={(e) => setBookForm({ ...bookForm, api_book_id: e.target.value })}
                    placeholder="Otomatis jika dikosongkan"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37] disabled:opacity-60"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#2E2722] mb-1">Sinopsis / Deskripsi</label>
                  <textarea
                    rows={4}
                    value={bookForm.description}
                    onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })}
                    placeholder="Deskripsi singkat buku..."
                    className="w-full p-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#ECE4D8] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE2DC] border border-[#DFD5C7] text-[#483E37] font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={bookFormLoading}
                  className="px-5 py-2.5 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {bookFormLoading ? 'Menyimpan...' : editingBook ? 'Simpan Perubahan' : 'Tambahkan Buku'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Author Create / Edit Modal */}
      {authorModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#DFD5C7] rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECE4D8] bg-[#FAF7F2]">
              <h2 className="font-serif text-xl font-medium text-[#2E2722]">
                {editingAuthor ? `Edit Penulis #${editingAuthor.author_id}` : 'Tambah Penulis Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setAuthorModalOpen(false)}
                className="p-1.5 rounded-lg text-[#736E65] hover:text-[#2E2722] hover:bg-[#EAE2DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAuthor} className="p-6 space-y-4 text-xs">
              {authorFormError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{authorFormError}</span>
                </div>
              )}

              <div>
                <label className="block font-medium text-[#2E2722] mb-1">
                  Nama Penulis <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={authorForm.author_name}
                  onChange={(e) => setAuthorForm({ ...authorForm, author_name: e.target.value })}
                  placeholder="Contoh: Pramoedya Ananta Toer"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#2E2722] mb-1">Biografi</label>
                <textarea
                  rows={4}
                  value={authorForm.biography}
                  onChange={(e) => setAuthorForm({ ...authorForm, biography: e.target.value })}
                  placeholder="Biografi singkat penulis..."
                  className="w-full p-3.5 rounded-lg bg-[#FCF9F3] border border-[#DFD5C7] focus:outline-none focus:border-[#483E37]"
                />
              </div>

              <div className="pt-3 border-t border-[#ECE4D8] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAuthorModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE2DC] border border-[#DFD5C7] text-[#483E37] font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={authorFormLoading}
                  className="px-5 py-2.5 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {authorFormLoading ? 'Menyimpan...' : editingAuthor ? 'Simpan Perubahan' : 'Tambahkan Penulis'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#DFD5C7] rounded-2xl max-w-md w-full p-6 shadow-2xl text-xs">
            <h3 className="font-serif text-xl font-medium text-[#2E2722] mb-2">
              Hapus {deleteTarget.type === 'book' ? 'Buku' : 'Penulis'}?
            </h3>
            <p className="text-[#524E47] leading-relaxed mb-4">
              Anda yakin ingin menghapus <strong>{deleteTarget.label}</strong>?{' '}
              {deleteTarget.type === 'book'
                ? 'Semua review, favorit, dan reading list yang terkait buku ini juga akan ikut terhapus.'
                : 'Penulis hanya dapat dihapus jika tidak terhubung ke buku mana pun.'}
            </p>

            {deleteError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteLoading}
                className="px-4 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#EAE2DC] border border-[#DFD5C7] text-[#483E37] font-medium cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteLoading}
                className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                {deleteLoading ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
