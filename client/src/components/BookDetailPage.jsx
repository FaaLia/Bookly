import React, { useState, useEffect, useMemo } from 'react'
import { booksApi, reviewsApi, favoritesApi, readingListApi, isAuthenticated } from '../services/api'
import BookCover from './BookCover'
import {
  ChevronRight,
  Bookmark,
  Share2,
  MessageSquarePlus,
  Check,
  X,
  User,
  Trash2,
  Edit3
} from 'lucide-react'

const REVIEWS_PER_PAGE = 5

export default function BookDetailPage({
  bookId,
  isLoggedIn = false,
  currentUser = null,
  onNavigateHome,
  onNavigateCatalog,
  onNavigateCategory,
  onNavigateLogin,
  onNavigateAuthor
}) {
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(Boolean(bookId))
  const [error, setError] = useState('')
  const [readingStatus, setReadingStatus] = useState('want_to_read')
  const [inReadingList, setInReadingList] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  const [reviewsList, setReviewsList] = useState([])
  const [sortBy, setSortBy] = useState('newest')
  const [currentPage, setCurrentPage] = useState(1)

  const [showReviewModal, setShowReviewModal] = useState(false)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [newReview, setNewReview] = useState({ rating: 5, content: '' })
  const [submittingReview, setSubmittingReview] = useState(false)

  useEffect(() => {
    let active = true
    if (!bookId) {
      setBook(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    setCurrentPage(1)

    Promise.all([
      booksApi.getBookDetail(bookId),
      reviewsApi.getBookReviews(bookId)
    ])
      .then(([detail, revRes]) => {
        if (!active) return
        setBook(detail)
        setReviewsList(revRes?.reviews || [])
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat detail buku.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (isLoggedIn || isAuthenticated()) {
      favoritesApi
        .getFavorites()
        .then((res) => {
          if (!active) return
          const found = (res?.favorites || []).some(
            (f) => f.api_book_id === bookId || String(f.book_id) === String(bookId)
          )
          setIsSaved(found)
        })
        .catch(() => {})

      readingListApi
        .getReadingList()
        .then((res) => {
          if (!active) return
          const found = (res?.reading_list || []).find(
            (r) => r.api_book_id === bookId || String(r.book_id) === String(bookId)
          )
          if (found) {
            setInReadingList(true)
            setReadingStatus(found.reading_status || 'want_to_read')
          } else {
            setInReadingList(false)
            setReadingStatus('want_to_read')
          }
        })
        .catch(() => {})
    } else {
      setIsSaved(false)
      setInReadingList(false)
      setReadingStatus('want_to_read')
    }

    return () => {
      active = false
    }
  }, [bookId, isLoggedIn])

  useEffect(() => {
    if (!showReviewModal) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowReviewModal(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showReviewModal])

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3200)
  }

  const refreshBookAndReviews = async (targetApiBookId) => {
    const [revRes, detail] = await Promise.all([
      reviewsApi.getBookReviews(targetApiBookId),
      booksApi.getBookDetail(targetApiBookId)
    ])
    setReviewsList(revRes?.reviews || [])
    if (detail) setBook(detail)
  }

  const handleToggleSave = async () => {
    if (!isLoggedIn && !isAuthenticated()) {
      showToast('Silakan masuk terlebih dahulu untuk menyimpan favorit.')
      if (onNavigateLogin) setTimeout(onNavigateLogin, 700)
      return
    }
    try {
      if (isSaved && book?.book_id) {
        await favoritesApi.removeFavorite(book.book_id)
        setIsSaved(false)
        showToast('Buku dihapus dari favorit.')
      } else {
        await favoritesApi.addFavorite({
          bookId: book?.book_id,
          apiBookId: book?.api_book_id || bookId
        })
        setIsSaved(true)
        showToast('Buku disimpan ke favorit.')
      }
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui favorit.')
    }
  }

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      showToast('Tautan buku disalin ke papan klip.')
    }
  }

  const handleChangeReadingStatus = async (status) => {
    if (!isLoggedIn && !isAuthenticated()) {
      showToast('Silakan masuk terlebih dahulu untuk menyimpan daftar bacaan.')
      if (onNavigateLogin) setTimeout(onNavigateLogin, 700)
      return
    }
    try {
      if (inReadingList && book?.book_id) {
        await readingListApi.updateStatus(book.book_id, status)
      } else {
        await readingListApi.addToList({
          bookId: book?.book_id,
          apiBookId: book?.api_book_id || bookId,
          readingStatus: status
        })
        setInReadingList(true)
      }
      setReadingStatus(status)
      const labels = {
        want_to_read: 'Disimpan ke "Ingin Dibaca".',
        reading: 'Ditandai "Sedang Dibaca".',
        finished: 'Ditandai "Selesai Dibaca".'
      }
      showToast(labels[status] || 'Status membaca diperbarui.')
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui status membaca.')
    }
  }

  const openCreateReviewModal = () => {
    if (!isLoggedIn && !isAuthenticated()) {
      showToast('Silakan masuk terlebih dahulu untuk menulis ulasan.')
      if (onNavigateLogin) setTimeout(onNavigateLogin, 700)
      return
    }
    setEditingReviewId(null)
    setNewReview({ rating: 5, content: '' })
    setShowReviewModal(true)
  }

  const openEditReviewModal = (rev) => {
    setEditingReviewId(rev.review_id || rev.id)
    setNewReview({ rating: rev.rating, content: rev.content || '' })
    setShowReviewModal(true)
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!isLoggedIn && !isAuthenticated()) {
      if (onNavigateLogin) onNavigateLogin()
      return
    }
    setSubmittingReview(true)
    try {
      if (editingReviewId) {
        await reviewsApi.updateReview(editingReviewId, {
          rating: newReview.rating,
          reviewText: newReview.content.trim()
        })
        showToast('Ulasan diperbarui.')
      } else {
        await reviewsApi.createReview({
          bookId: book?.book_id,
          apiBookId: book?.api_book_id || bookId,
          rating: newReview.rating,
          reviewText: newReview.content.trim()
        })
        showToast('Ulasan diterbitkan.')
      }
      await refreshBookAndReviews(book?.api_book_id || bookId)
      setShowReviewModal(false)
      setEditingReviewId(null)
      setNewReview({ rating: 5, content: '' })
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan ulasan.')
    } finally {
      setSubmittingReview(false)
    }
  }

  const handleDeleteReview = async (reviewId) => {
    try {
      await reviewsApi.deleteReview(reviewId)
      await refreshBookAndReviews(book?.api_book_id || bookId)
      showToast('Ulasan dihapus.')
    } catch (err) {
      showToast(err.message || 'Gagal menghapus ulasan.')
    }
  }

  const ratingDistribution = useMemo(() => {
    const total = reviewsList.length
    if (total === 0) return []
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = reviewsList.filter((r) => Number(r.rating) === stars).length
      return {
        stars,
        count,
        percentage: Math.round((count / total) * 100)
      }
    })
  }, [reviewsList])

  const sortedReviews = useMemo(() => {
    const copy = [...reviewsList]
    if (sortBy === 'highest') copy.sort((a, b) => b.rating - a.rating)
    else if (sortBy === 'lowest') copy.sort((a, b) => a.rating - b.rating)
    return copy
  }, [reviewsList, sortBy])

  const totalReviewPages = Math.max(1, Math.ceil(sortedReviews.length / REVIEWS_PER_PAGE))
  const pagedReviews = sortedReviews.slice(
    (currentPage - 1) * REVIEWS_PER_PAGE,
    currentPage * REVIEWS_PER_PAGE
  )

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-96 rounded-xl bg-[#ECE7DF]/70 animate-pulse" />
      </div>
    )
  }

  if (error || !book) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#483E37] mb-3">
          {error ? 'Gagal Memuat Buku' : 'Buku Tidak Ditemukan'}
        </h1>
        <p className="text-sm text-[#424844] mb-6">
          {error || 'Data buku tidak tersedia atau tidak ditemukan di server.'}
        </p>
        <button
          type="button"
          onClick={onNavigateCatalog || onNavigateHome}
          className="px-5 py-2.5 bg-[#483E37] text-white rounded-lg text-sm font-medium cursor-pointer"
        >
          Kembali ke Katalog
        </button>
      </div>
    )
  }

  const primaryCategory = book.categories?.[0] || book.category || null

  return (
    <div className="w-full bg-[#FCF9F3] text-[#1C1C18] antialiased">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#483E37] text-white px-5 py-3.5 rounded-lg shadow-xl flex items-center gap-3 font-sans text-sm border border-[#FABA75]/30">
          <Check className="w-4 h-4 text-[#FABA75] flex-shrink-0" />
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage('')} className="ml-2 text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20">
        <nav aria-label="Breadcrumb" className="py-4 mb-6">
          <ol className="flex flex-wrap items-center gap-2 font-sans text-xs sm:text-[13px] text-[#424844]">
            <li>
              <button type="button" onClick={onNavigateHome} className="hover:text-[#483E37] transition-colors cursor-pointer">
                Beranda
              </button>
            </li>
            <li><ChevronRight className="w-3.5 h-3.5 text-[#424844]/60" /></li>
            <li>
              <button
                type="button"
                onClick={onNavigateCatalog || onNavigateHome}
                className="hover:text-[#483E37] transition-colors cursor-pointer"
              >
                Katalog
              </button>
            </li>
            {primaryCategory && (
              <>
                <li><ChevronRight className="w-3.5 h-3.5 text-[#424844]/60" /></li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateCategory && onNavigateCategory(primaryCategory)}
                    className="hover:text-[#483E37] transition-colors cursor-pointer"
                  >
                    {primaryCategory}
                  </button>
                </li>
              </>
            )}
            <li><ChevronRight className="w-3.5 h-3.5 text-[#424844]/60" /></li>
            <li className="font-medium text-[#1C1C18] truncate max-w-[200px] sm:max-w-none">{book.title}</li>
          </ol>
        </nav>

        <section aria-label="Book Overview" className="mb-16">
          <div className="flex flex-col lg:flex-row items-start gap-10 lg:gap-14">
            <div className="w-full lg:w-[380px] flex-shrink-0 flex flex-col items-center">
              <div className="relative w-full bg-[#F6F3ED] rounded-lg shadow-[0px_1px_2px_rgba(0,0,0,0.05)] border border-[#C2C8C2]/30 p-8 sm:p-10 flex flex-col items-center">
                <div className="relative w-[220px] sm:w-[256px] h-[330px] sm:h-[384px] bg-[#E5E2DC] rounded shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] overflow-hidden">
                  <BookCover src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/25 via-black/10 to-transparent pointer-events-none" />
                </div>

                <div className="grid grid-cols-2 gap-3 w-full mt-8">
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className={`min-h-[60px] px-3 py-2 bg-[#FCF9F3] hover:bg-white border rounded transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center ${
                      isSaved ? 'border-[#483E37] bg-white shadow-sm' : 'border-[#C2C8C2]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#483E37] text-[#483E37]' : 'text-[#1C1C18]'}`} />
                    <span className="font-sans font-medium text-xs text-[#1C1C18] leading-tight">
                      {isSaved ? 'Favorit Tersimpan' : 'Tambah ke Favorit'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="min-h-[60px] px-3 py-2 bg-[#FCF9F3] hover:bg-white border border-[#C2C8C2] rounded transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center hover:border-[#483E37]/60"
                  >
                    <Share2 className="w-4 h-4 text-[#1C1C18]" />
                    <span className="font-sans font-medium text-xs text-[#1C1C18] leading-tight">
                      Bagikan Buku
                    </span>
                  </button>
                </div>
              </div>

              <div className="w-full mt-4 bg-[#F6F3ED] border border-[#C2C8C2]/30 rounded-lg p-3 flex items-center justify-between text-xs font-sans">
                <label htmlFor="reading-status-select" className="text-[#424844] font-medium">
                  Status Membaca:
                </label>
                <select
                  id="reading-status-select"
                  value={readingStatus}
                  onChange={(e) => handleChangeReadingStatus(e.target.value)}
                  className="min-h-[38px] bg-[#FCF9F3] border border-[#C2C8C2]/60 rounded px-2.5 py-1.5 text-[#483E37] font-medium focus:outline-none focus:border-[#483E37] cursor-pointer"
                >
                  <option value="want_to_read">Ingin Dibaca</option>
                  <option value="reading">Sedang Dibaca</option>
                  <option value="finished">Selesai Dibaca</option>
                </select>
              </div>
            </div>

            <div className="flex-1 w-full flex flex-col">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {(book.categories || []).map((cat, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-[#EAE2DC] rounded-full font-sans font-medium text-[11px] tracking-[0.88px] uppercase text-[#2E2722]"
                  >
                    {cat}
                  </span>
                ))}
                {book.rating_source && (
                  <span className="px-3 py-1 bg-[#F0EEE8] rounded-full font-sans font-medium text-[11px] tracking-[0.88px] uppercase text-[#424844]">
                    Sumber Rating: {book.rating_source === 'google' ? 'Google Books' : 'Bookly'}
                  </span>
                )}
              </div>

              <h1 className="font-serif font-medium text-3xl sm:text-4xl lg:text-[42px] lg:leading-[48px] text-[#483E37] tracking-tight mb-2">
                {book.title}
              </h1>

              <div className="font-sans font-normal text-base sm:text-lg text-[#424844] mb-6 flex flex-wrap items-center gap-3">
                <span>
                  Oleh <span className="text-[#1C1C18] font-medium">{book.author}</span>
                </span>
                {(book.authorId || book.authors?.[0]) && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetAuthor = book.authorId || book.authors?.[0] || book.author
                      if (onNavigateAuthor && targetAuthor) onNavigateAuthor(targetAuthor)
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF7F2] hover:bg-[#EFE8DD] border border-[#DFD5C7] text-[#483E37] transition-colors cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-[#835418]" />
                    <span>Lihat Profil Penulis</span>
                  </button>
                )}
              </div>

              <div className="py-4 my-2 border-y border-[#C2C8C2]/30 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
                <div className="flex flex-col">
                  <span className="font-sans font-medium text-[11px] tracking-[0.88px] uppercase text-[#424844] mb-1">
                    PENERBIT
                  </span>
                  <span className="font-sans font-medium text-base text-[#1C1C18]">
                    {book.publisher || '-'}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="font-sans font-medium text-[11px] tracking-[0.88px] uppercase text-[#424844] mb-1">
                    TERBIT
                  </span>
                  <span className="font-sans font-medium text-base text-[#1C1C18]">
                    {book.publishYear || book.year || '-'}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="font-sans font-medium text-[11px] tracking-[0.88px] uppercase text-[#424844] mb-1">
                    ID BUKU
                  </span>
                  <span className="font-sans font-medium text-base text-[#1C1C18] truncate">
                    {book.api_book_id || '-'}
                  </span>
                </div>
              </div>

              <div className="my-6 p-5 sm:p-6 bg-[#F6F3ED] rounded-lg border border-[#C2C8C2]/20 flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="flex flex-col items-start sm:items-center sm:pr-6 sm:border-r sm:border-[#C2C8C2]/30 flex-shrink-0">
                  <span className="font-serif text-4xl sm:text-[44px] leading-tight text-[#483E37]">
                    {book.rating != null ? book.rating : '-'}
                  </span>
                  <span className="font-sans font-medium text-[11px] tracking-[0.88px] text-[#424844] mt-1">
                    {book.reviewsCount || 0} ulasan
                  </span>
                </div>

                <div className="flex flex-col gap-1 text-sm">
                  <p className="font-sans font-medium text-[#1C1C18]">
                    {book.rating_source === 'bookly'
                      ? `Rata-rata dari ${book.reviews_count} ulasan pengguna Bookly.`
                      : book.rating_source === 'google'
                        ? 'Rating bersumber dari Google Books karena belum ada ulasan Bookly.'
                        : 'Belum memiliki rating.'}
                  </p>
                  <p className="font-sans font-normal text-[#424844] leading-relaxed">
                    Tambahkan ulasan Anda untuk berbagi penilaian dengan pembaca lain di Bookly.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-5 text-[#1C1C18] font-sans text-base leading-relaxed">
                <p>{book.description || 'Sinopsis untuk buku ini belum tersedia.'}</p>
              </div>

              <div className="flex flex-wrap items-center gap-4 mt-8 pt-4">
                <button
                  type="button"
                  onClick={() => handleChangeReadingStatus('reading')}
                  className="min-h-[44px] px-6 bg-[#483E37] hover:bg-[#3D342E] text-white font-sans font-medium text-sm rounded shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>{inReadingList && readingStatus === 'reading' ? 'Sedang Dibaca' : 'Tandai Sedang Dibaca'}</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateReviewModal}
                  className="min-h-[44px] px-6 bg-[#FCF9F3] hover:bg-white border border-[#C2C8C2] hover:border-[#483E37] text-[#483E37] font-sans font-medium text-sm rounded transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>Tulis Ulasan</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Distribusi Rating Bookly"
          className="my-12 p-6 sm:p-10 bg-[#F6F3ED] rounded-xl border border-[#C2C8C2]/20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            <div className="bg-[#FCF9F3] rounded-lg p-6 sm:p-8 border border-[#C2C8C2]/30">
              <h2 className="font-serif font-medium text-2xl text-[#483E37] mb-4">
                Distribusi Rating Bookly
              </h2>
              {ratingDistribution.length === 0 ? (
                <p className="text-sm text-[#424844]">
                  Belum ada ulasan dari pengguna Bookly untuk buku ini.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {ratingDistribution.map((row) => (
                    <div key={row.stars} className="flex items-center gap-3 text-sm font-sans text-[#424844]">
                      <span className="w-16 text-xs sm:text-sm flex-shrink-0">{row.stars} Bintang</span>
                      <div className="flex-1 h-3 bg-[#F0EEE8] rounded-full overflow-hidden">
                        <div className="h-full bg-[#483E37] rounded-full" style={{ width: `${row.percentage}%` }} />
                      </div>
                      <span className="w-16 text-right text-xs flex-shrink-0">
                        {row.count} ({row.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center">
              <h2 className="font-serif font-medium text-2xl text-[#483E37] mb-3">
                Kategori Buku
              </h2>
              {book.categories && book.categories.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                  {book.categories.map((cat, idx) => (
                    <span
                      key={idx}
                      className="px-4 py-2 bg-[#EAE2DC] rounded-xl font-sans font-medium text-sm text-[#2E2722]"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#424844]">Buku ini belum memiliki kategori.</p>
              )}
            </div>
          </div>
        </section>

        <section aria-label="Community Reviews Feed" className="py-8">
          <div className="pb-6 mb-8 border-b border-[#C2C8C2]/30 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
            <div>
              <h2 className="font-serif font-medium text-3xl text-[#483E37] tracking-tight mb-1">
                Ulasan Pembaca ({reviewsList.length})
              </h2>
              <p className="font-sans text-sm text-[#424844]">
                Catatan dan penilaian pembaca Bookly untuk buku ini.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Urutkan ulasan"
                className="min-h-[40px] px-3 bg-[#F0EEE8] rounded text-xs sm:text-sm font-sans text-[#1C1C18] focus:outline-none focus:ring-2 focus:ring-[#483E37] cursor-pointer"
              >
                <option value="newest">Ulasan Terbaru</option>
                <option value="highest">Rating Tertinggi</option>
                <option value="lowest">Rating Terendah</option>
              </select>

              <button
                type="button"
                onClick={openCreateReviewModal}
                className="min-h-[40px] px-4 bg-[#483E37] hover:bg-[#3D342E] text-white rounded text-xs sm:text-sm font-sans font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Tulis Ulasan</span>
              </button>
            </div>
          </div>

          {pagedReviews.length === 0 ? (
            <div className="p-10 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] text-center">
              <p className="font-serif text-lg text-[#483E37] mb-1">Belum ada ulasan untuk buku ini.</p>
              <p className="text-xs text-[#424844] mb-4">Jadilah pembaca pertama yang menuliskan ulasan.</p>
              <button
                type="button"
                onClick={openCreateReviewModal}
                className="px-4 py-2 bg-[#483E37] text-white rounded-lg text-xs font-medium cursor-pointer"
              >
                Tulis Ulasan Pertama
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {pagedReviews.map((rev) => {
                const isOwner = currentUser && Number(rev.user_id) === Number(currentUser.user_id)
                const isAdmin = currentUser?.role === 'admin'
                return (
                  <article
                    key={rev.id}
                    className="bg-[#FCFAF7] border border-[#E8E2D8] rounded-lg p-6 sm:p-8 shadow-[0px_1px_2px_rgba(0,0,0,0.05)]"
                  >
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#E5E2DC] flex items-center justify-center font-serif font-medium text-lg text-[#483E37] flex-shrink-0">
                          {(rev.name || 'P').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-sans font-medium text-base text-[#1C1C18]">{rev.name}</h3>
                          <span className="font-sans text-xs text-[#424844]">{rev.date}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-[#835418]">
                          Rating {rev.rating} / 5
                        </span>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => openEditReviewModal(rev)}
                            className="p-1.5 text-[#424844] hover:text-[#483E37] rounded hover:bg-[#EFE8DD] cursor-pointer"
                            aria-label="Edit ulasan"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {(isOwner || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.review_id || rev.id)}
                            className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                            aria-label="Hapus ulasan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="font-sans text-base leading-relaxed text-[#1C1C18]">
                      {rev.content || 'Pengguna memberikan penilaian bintang tanpa komentar tertulis.'}
                    </p>
                  </article>
                )
              })}
            </div>
          )}

          {totalReviewPages > 1 && (
            <div className="mt-10 pt-6 flex items-center justify-center gap-2 font-sans text-sm">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 border border-[#C2C8C2] rounded bg-[#FCF9F3] hover:bg-white text-[#1C1C18] font-medium disabled:opacity-50 cursor-pointer"
              >
                Sebelumnya
              </button>
              <span className="px-3 text-xs font-medium text-[#424844]">
                Halaman {currentPage} dari {totalReviewPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalReviewPages}
                onClick={() => setCurrentPage((p) => Math.min(totalReviewPages, p + 1))}
                className="px-4 py-2 border border-[#C2C8C2] rounded bg-[#FCF9F3] hover:bg-white text-[#1C1C18] font-medium disabled:opacity-50 cursor-pointer"
              >
                Selanjutnya
              </button>
            </div>
          )}
        </section>
      </div>

      {showReviewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowReviewModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            className="bg-[#FCF9F3] border border-[#C2C8C2]/40 rounded-lg max-w-lg w-full p-6 sm:p-8 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowReviewModal(false)}
              aria-label="Tutup modal ulasan"
              className="absolute top-5 right-5 text-[#424844] hover:text-[#483E37] p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 id="review-modal-title" className="font-serif font-medium text-2xl text-[#483E37] mb-1">
              {editingReviewId ? 'Edit Ulasan Buku' : 'Tulis Ulasan Buku'}
            </h3>
            <p className="font-sans text-xs sm:text-sm text-[#424844] mb-6">
              Untuk buku <span className="font-medium">{book.title}</span>.
            </p>

            <form onSubmit={handleSubmitReview} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-sans font-medium text-xs text-[#261910]">Beri Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setNewReview((prev) => ({ ...prev, rating: val }))}
                      className={`w-10 h-10 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        val <= newReview.rating
                          ? 'bg-[#483E37] text-white shadow-xs'
                          : 'bg-white border border-[#C2C8C2] text-[#424844] hover:border-[#483E37]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                  <span className="ml-2 font-sans text-xs text-[#424844]">
                    ({newReview.rating} dari 5)
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="review-text-input" className="font-sans font-medium text-xs text-[#261910]">
                  Ulasan (opsional)
                </label>
                <textarea
                  id="review-text-input"
                  rows={4}
                  value={newReview.content}
                  onChange={(e) => setNewReview((prev) => ({ ...prev, content: e.target.value }))}
                  placeholder="Tuliskan pendapat Anda tentang buku ini..."
                  className="p-3 bg-white border border-[#C2C8C2] rounded text-sm text-[#1C1C18] focus:outline-none focus:border-[#483E37] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="min-h-[40px] px-4 py-2 border border-[#C2C8C2] rounded text-sm font-sans font-medium text-[#424844] hover:bg-white cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="min-h-[40px] px-5 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white rounded text-sm font-sans font-medium shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {submittingReview ? 'Menyimpan...' : editingReviewId ? 'Simpan Perubahan' : 'Kirim Ulasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
