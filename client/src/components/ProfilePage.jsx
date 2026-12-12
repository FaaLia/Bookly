import React, { useState, useEffect, useCallback } from 'react'
import { authApi, readingListApi, favoritesApi, reviewsApi } from '../services/api'
import BookCover from './BookCover'
import {
  BookOpen,
  Heart,
  MessageSquare,
  CheckCircle2,
  Trash2,
  Edit3,
  X,
  Shield,
  Bookmark,
  Check
} from 'lucide-react'

const STATUS_LABELS = {
  want_to_read: 'Ingin Dibaca',
  reading: 'Sedang Dibaca',
  finished: 'Selesai Dibaca'
}

export default function ProfilePage({
  isLoggedIn = false,
  userProfile = null,
  initialTab = 'reading',
  onUpdateProfile,
  onNavigateHome,
  onNavigateCatalog,
  onNavigateLogin,
  onNavigateAdmin,
  onNavigateBookDetail
}) {
  const [activeTab, setActiveTab] = useState(
    ['reading', 'wishlist', 'finished', 'favorites', 'reviews'].includes(initialTab)
      ? initialTab
      : 'reading'
  )
  const [readingList, setReadingList] = useState([])
  const [favorites, setFavorites] = useState([])
  const [myReviews, setMyReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toastMessage, setToastMessage] = useState('')

  const [showEditNameModal, setShowEditNameModal] = useState(false)
  const [nameInput, setNameInput] = useState(userProfile?.name || '')
  const [savingName, setSavingName] = useState(false)

  const [editingReview, setEditingReview] = useState(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, reviewText: '' })

  useEffect(() => {
    setNameInput(userProfile?.name || '')
  }, [userProfile?.name])

  const triggerToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3000)
  }

  const loadData = useCallback(async () => {
    if (!isLoggedIn) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [rlRes, favRes, revRes] = await Promise.all([
        readingListApi.getReadingList(),
        favoritesApi.getFavorites(),
        reviewsApi.getMyReviews()
      ])
      setReadingList(rlRes?.reading_list || [])
      setFavorites(favRes?.favorites || [])
      setMyReviews(Array.isArray(revRes) ? revRes : [])
    } catch (err) {
      setError(err.message || 'Gagal memuat data profil.')
    } finally {
      setLoading(false)
    }
  }, [isLoggedIn])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowEditNameModal(false)
        setEditingReview(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleSaveName = async (e) => {
    e.preventDefault()
    if (!nameInput.trim()) return
    setSavingName(true)
    try {
      const updated = await authApi.updateMe({ name: nameInput.trim() })
      if (onUpdateProfile) onUpdateProfile(updated)
      setShowEditNameModal(false)
      triggerToast('Nama profil berhasil diperbarui.')
    } catch (err) {
      triggerToast(err.message || 'Gagal memperbarui nama profil.')
    } finally {
      setSavingName(false)
    }
  }

  const handleChangeStatus = async (bookId, status) => {
    try {
      await readingListApi.updateStatus(bookId, status)
      setReadingList((prev) =>
        prev.map((item) => (item.book_id === bookId ? { ...item, reading_status: status } : item))
      )
      triggerToast(`Status diperbarui ke "${STATUS_LABELS[status]}".`)
    } catch (err) {
      triggerToast(err.message || 'Gagal mengubah status membaca.')
    }
  }

  const handleRemoveFromReadingList = async (bookId) => {
    try {
      await readingListApi.removeFromList(bookId)
      setReadingList((prev) => prev.filter((item) => item.book_id !== bookId))
      triggerToast('Buku dihapus dari daftar bacaan.')
    } catch (err) {
      triggerToast(err.message || 'Gagal menghapus dari daftar bacaan.')
    }
  }

  const handleRemoveFavorite = async (bookId) => {
    try {
      await favoritesApi.removeFavorite(bookId)
      setFavorites((prev) => prev.filter((item) => item.book_id !== bookId))
      triggerToast('Buku dihapus dari favorit.')
    } catch (err) {
      triggerToast(err.message || 'Gagal menghapus dari favorit.')
    }
  }

  const handleUpdateMyReview = async (e) => {
    e.preventDefault()
    if (!editingReview) return
    try {
      const updated = await reviewsApi.updateReview(editingReview.review_id || editingReview.id, {
        rating: reviewForm.rating,
        reviewText: reviewForm.reviewText.trim()
      })
      setMyReviews((prev) =>
        prev.map((r) =>
          (r.review_id || r.id) === (editingReview.review_id || editingReview.id)
            ? { ...r, rating: updated.rating, content: updated.review_text || '' }
            : r
        )
      )
      setEditingReview(null)
      triggerToast('Ulasan diperbarui.')
    } catch (err) {
      triggerToast(err.message || 'Gagal memperbarui ulasan.')
    }
  }

  const handleDeleteMyReview = async (reviewId) => {
    try {
      await reviewsApi.deleteReview(reviewId)
      setMyReviews((prev) => prev.filter((r) => (r.review_id || r.id) !== reviewId))
      triggerToast('Ulasan dihapus.')
    } catch (err) {
      triggerToast(err.message || 'Gagal menghapus ulasan.')
    }
  }

  if (!isLoggedIn || !userProfile) {
    return (
      <div className="max-w-[720px] mx-auto px-6 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#483E37] mb-3">Masuk untuk Melihat Profil</h1>
        <p className="text-sm text-[#424844] mb-6">
          Daftar bacaan, buku favorit, dan ulasan Anda tersimpan pada akun masing-masing.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onNavigateLogin}
            className="min-h-[44px] px-5 py-2.5 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-sm font-medium cursor-pointer"
          >
            Masuk ke Akun
          </button>
          <button
            type="button"
            onClick={onNavigateHome}
            className="min-h-[44px] px-5 py-2.5 border border-[#DFD5C7] bg-white text-[#483E37] rounded-lg text-sm font-medium cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    )
  }

  const readingBooks = readingList.filter((b) => b.reading_status === 'reading')
  const wishlistBooks = readingList.filter((b) => b.reading_status === 'want_to_read')
  const finishedBooks = readingList.filter((b) => b.reading_status === 'finished')

  const tabs = [
    { id: 'reading', label: `Sedang Dibaca (${readingBooks.length})`, icon: BookOpen },
    { id: 'wishlist', label: `Ingin Dibaca (${wishlistBooks.length})`, icon: Bookmark },
    { id: 'finished', label: `Selesai (${finishedBooks.length})`, icon: CheckCircle2 },
    { id: 'favorites', label: `Favorit (${favorites.length})`, icon: Heart },
    { id: 'reviews', label: `Ulasan Saya (${myReviews.length})`, icon: MessageSquare }
  ]

  const renderReadingListTab = (items, emptyTitle, emptyHint) => {
    if (items.length === 0) {
      return (
        <div className="p-10 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] text-center">
          <p className="font-serif text-xl text-[#483E37] mb-1">{emptyTitle}</p>
          <p className="text-xs text-[#424844] mb-5">{emptyHint}</p>
          <button
            type="button"
            onClick={onNavigateCatalog}
            className="min-h-[40px] px-5 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs font-medium cursor-pointer"
          >
            Jelajahi Katalog Buku
          </button>
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map((book) => (
          <article
            key={book.book_id || book.id}
            className="p-4 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] flex gap-4 items-start"
          >
            <div
              onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id || book.id)}
              className="w-20 h-28 rounded-lg overflow-hidden bg-[#E8DFD3] flex-shrink-0 cursor-pointer"
            >
              <BookCover src={book.coverImage} alt={book.title} />
            </div>

            <div className="flex-1 min-w-0">
              <h3
                onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id || book.id)}
                className="font-serif text-lg font-medium text-[#483E37] line-clamp-2 hover:underline cursor-pointer"
              >
                {book.title}
              </h3>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Status bacaan ${book.title}`}
                  value={book.reading_status}
                  onChange={(e) => handleChangeStatus(book.book_id, e.target.value)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-[#DFD5C7] text-xs font-medium text-[#483E37] focus:outline-none focus:border-[#483E37] cursor-pointer"
                >
                  <option value="want_to_read">Ingin Dibaca</option>
                  <option value="reading">Sedang Dibaca</option>
                  <option value="finished">Selesai Dibaca</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleRemoveFromReadingList(book.book_id)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    )
  }

  return (
    <div className="w-full bg-[#FCF9F3] min-h-screen text-[#1C1C18] font-sans antialiased pb-20">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#483E37] text-[#FAF7F2] px-5 py-3 rounded-xl shadow-2xl text-xs flex items-center gap-3 border border-[#6B5E53]">
          <Check className="w-4 h-4 text-[#FABA75]" />
          <span className="font-medium">{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage('')} className="text-[#D6C8BE] hover:text-white ml-2">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <section className="w-full bg-[#FAF7F2] border-b border-[#ECE4D8] py-10 px-6 md:px-8">
        <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-[#EAE2DC] border border-[#DFD5C7] flex items-center justify-center overflow-hidden flex-shrink-0 font-serif text-3xl font-medium text-[#483E37]">
              {userProfile.avatar_url ? (
                <img src={userProfile.avatar_url} alt={userProfile.name} className="w-full h-full object-cover" />
              ) : (
                (userProfile.name || 'P').charAt(0).toUpperCase()
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#483E37]">
                  {userProfile.name}
                </h1>
                {userProfile.role === 'admin' && (
                  <span className="px-2.5 py-0.5 rounded bg-[#483E37] text-white text-[11px] font-medium uppercase tracking-wider">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-sm text-[#424844] mt-1">{userProfile.email}</p>
              <p className="text-xs text-[#835418] mt-1">
                {userProfile.auth_provider === 'google' || userProfile.auth_provider === 'local+google'
                  ? 'Terhubung dengan Google'
                  : 'Akun Email & Kata Sandi'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowEditNameModal(true)}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#DFD5C7] bg-white hover:border-[#483E37] text-xs font-medium text-[#483E37] inline-flex items-center gap-2 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Ubah Nama</span>
            </button>

            {userProfile.role === 'admin' && onNavigateAdmin && (
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Buka Panel Admin</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <main className="max-w-[1280px] mx-auto px-6 md:px-8 pt-8">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-8 border-b border-[#ECE4D8]">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#483E37] text-white'
                    : 'bg-[#FAF7F2] border border-[#DFD5C7] text-[#424844] hover:border-[#483E37] hover:text-[#483E37]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2].map((n) => (
              <div key={n} className="h-36 rounded-xl bg-[#ECE7DF]/70 animate-pulse border border-[#ECE4D8]" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 rounded-xl bg-red-50 border border-red-200 text-center">
            <p className="text-sm text-red-900 mb-3">{error}</p>
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 bg-[#483E37] text-white rounded-lg text-xs font-medium cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'reading' &&
              renderReadingListTab(
                readingBooks,
                'Belum ada buku yang sedang dibaca.',
                'Buka halaman detail buku lalu pilih status "Sedang Dibaca".'
              )}

            {activeTab === 'wishlist' &&
              renderReadingListTab(
                wishlistBooks,
                'Daftar ingin dibaca masih kosong.',
                'Simpan buku yang ingin Anda baca dari halaman detail buku.'
              )}

            {activeTab === 'finished' &&
              renderReadingListTab(
                finishedBooks,
                'Belum ada buku yang ditandai selesai.',
                'Perbarui status membaca menjadi "Selesai Dibaca" setelah menamatkan buku.'
              )}

            {activeTab === 'favorites' &&
              (favorites.length === 0 ? (
                <div className="p-10 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] text-center">
                  <p className="font-serif text-xl text-[#483E37] mb-1">Belum ada buku favorit.</p>
                  <p className="text-xs text-[#424844] mb-5">
                    Klik "Tambah ke Favorit" pada buku yang Anda sukai di katalog.
                  </p>
                  <button
                    type="button"
                    onClick={onNavigateCatalog}
                    className="min-h-[40px] px-5 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Jelajahi Katalog
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {favorites.map((book) => (
                    <article
                      key={book.book_id || book.id}
                      className="p-4 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] flex gap-4 items-center justify-between"
                    >
                      <div
                        onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id || book.id)}
                        className="flex items-center gap-4 min-w-0 cursor-pointer"
                      >
                        <div className="w-16 h-24 rounded-lg overflow-hidden bg-[#E8DFD3] flex-shrink-0">
                          <BookCover src={book.coverImage} alt={book.title} />
                        </div>
                        <h3 className="font-serif text-lg font-medium text-[#483E37] line-clamp-2 hover:underline">
                          {book.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(book.book_id)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs inline-flex items-center gap-1 flex-shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </article>
                  ))}
                </div>
              ))}

            {activeTab === 'reviews' &&
              (myReviews.length === 0 ? (
                <div className="p-10 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] text-center">
                  <p className="font-serif text-xl text-[#483E37] mb-1">Anda belum menulis ulasan.</p>
                  <p className="text-xs text-[#424844] mb-5">
                    Pilih buku di katalog untuk memberikan rating dan catatan ulasan.
                  </p>
                  <button
                    type="button"
                    onClick={onNavigateCatalog}
                    className="min-h-[40px] px-5 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Cari Buku untuk Diulas
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {myReviews.map((rev) => (
                    <article
                      key={rev.review_id || rev.id}
                      className="p-5 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] flex flex-col sm:flex-row gap-4 items-start justify-between"
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <div
                          onClick={() => rev.api_book_id && onNavigateBookDetail && onNavigateBookDetail(rev.api_book_id)}
                          className="w-16 h-24 rounded-lg overflow-hidden bg-[#E8DFD3] flex-shrink-0 cursor-pointer"
                        >
                          <BookCover src={rev.cover_image} alt={rev.book_title || 'Buku'} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3
                            onClick={() => rev.api_book_id && onNavigateBookDetail && onNavigateBookDetail(rev.api_book_id)}
                            className="font-serif text-lg font-medium text-[#483E37] hover:underline cursor-pointer"
                          >
                            {rev.book_title || 'Buku Koleksi'}
                          </h3>
                          <div className="text-xs font-medium text-[#835418] mt-0.5">
                            Rating {rev.rating} / 5 • {rev.date}
                          </div>
                          <p className="text-sm text-[#424844] mt-2 leading-relaxed">
                            {rev.content || 'Tidak ada catatan ulasan tertulis.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReview(rev)
                            setReviewForm({ rating: rev.rating, reviewText: rev.content || '' })
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DFD5C7] bg-white text-xs text-[#483E37] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMyReview(rev.review_id || rev.id)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ))}
          </>
        )}
      </main>

      {showEditNameModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowEditNameModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-[#FCF9F3] border border-[#DFD5C7] rounded-xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl text-[#483E37]">Ubah Nama Profil</h2>
              <button
                type="button"
                onClick={() => setShowEditNameModal(false)}
                aria-label="Tutup"
                className="p-1 text-[#424844] hover:text-[#483E37] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveName} className="space-y-4">
              <div>
                <label htmlFor="profile-name-input" className="block text-xs font-medium text-[#261910] mb-1.5">
                  Nama Tampilan
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#DFD5C7] text-sm text-[#1C1C18] focus:outline-none focus:border-[#483E37]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditNameModal(false)}
                  className="min-h-[40px] px-4 py-2 border border-[#DFD5C7] rounded-lg text-xs font-medium text-[#424844] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingName}
                  className="min-h-[40px] px-4 py-2 bg-[#483E37] text-white rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  {savingName ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingReview && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingReview(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-[#FCF9F3] border border-[#DFD5C7] rounded-xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl text-[#483E37]">Edit Ulasan</h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                aria-label="Tutup"
                className="p-1 text-[#424844] hover:text-[#483E37] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateMyReview} className="space-y-4">
              <div>
                <span className="block text-xs font-medium text-[#261910] mb-1.5">Rating</span>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setReviewForm((p) => ({ ...p, rating: val }))}
                      className={`w-10 h-10 rounded-lg text-xs font-semibold cursor-pointer ${
                        val <= reviewForm.rating
                          ? 'bg-[#483E37] text-white'
                          : 'bg-white border border-[#DFD5C7] text-[#424844]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="edit-my-review-text" className="block text-xs font-medium text-[#261910] mb-1.5">
                  Catatan Ulasan
                </label>
                <textarea
                  id="edit-my-review-text"
                  rows={4}
                  value={reviewForm.reviewText}
                  onChange={(e) => setReviewForm((p) => ({ ...p, reviewText: e.target.value }))}
                  className="w-full p-3 rounded-lg bg-white border border-[#DFD5C7] text-sm text-[#1C1C18] focus:outline-none focus:border-[#483E37]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingReview(null)}
                  className="min-h-[40px] px-4 py-2 border border-[#DFD5C7] rounded-lg text-xs font-medium text-[#424844] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 bg-[#483E37] text-white rounded-lg text-xs font-medium cursor-pointer"
                >
                  Simpan Ulasan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
