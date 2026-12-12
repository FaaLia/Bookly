import React, { useState, useEffect } from 'react'
import { authorsApi } from '../services/api'
import { ChevronRight, Share2, ArrowLeft, BookOpen, Check, X } from 'lucide-react'
import BookCover from './BookCover'

export default function AuthorPage({
  authorId,
  onNavigateHome,
  onNavigateAuthorsDirectory,
  onNavigateBookDetail,
}) {
  const [author, setAuthor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toastMessage, setToastMessage] = useState('')

  useEffect(() => {
    let active = true
    if (!authorId) {
      setAuthor(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    authorsApi
      .getAuthorDetail(authorId)
      .then((data) => {
        if (active) setAuthor(data)
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat profil penulis.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [authorId])

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      setToastMessage('Tautan profil penulis disalin.')
      setTimeout(() => setToastMessage(''), 2800)
    }
  }

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 md:px-8 py-14 space-y-6">
        <div className="h-10 w-64 bg-[#ECE7DF] rounded animate-pulse" />
        <div className="h-44 w-full bg-[#ECE7DF] rounded-2xl animate-pulse" />
      </div>
    )
  }

  if (error || !author) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 md:px-8 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#483E37] mb-2">
          {error ? 'Gagal Memuat Penulis' : 'Penulis Tidak Ditemukan'}
        </h1>
        <p className="text-sm text-[#424844] mb-6">
          {error || 'Data penulis belum tersedia di koleksi Bookly.'}
        </p>
        <button
          type="button"
          onClick={onNavigateAuthorsDirectory || onNavigateHome}
          className="px-5 py-2.5 bg-[#483E37] text-white rounded-lg text-sm font-medium cursor-pointer"
        >
          Kembali ke Direktori Penulis
        </button>
      </div>
    )
  }

  return (
    <div className="w-full bg-[#FCF9F3] text-[#1C1C18] font-sans antialiased min-h-screen">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#483E37] text-white px-4 py-2.5 rounded-lg text-xs shadow-md flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-[#FABA75]" />
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage('')} className="text-white/60 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="w-full border-b border-[#ECE4D8] py-3.5 px-6 md:px-8">
        <div className="max-w-[1280px] mx-auto flex items-center gap-2 text-xs text-[#424844]">
          <button type="button" onClick={onNavigateHome} className="hover:text-[#483E37] transition-colors cursor-pointer">
            Beranda
          </button>
          <ChevronRight className="w-3 h-3 text-[#C2C8C2]" />
          <button
            type="button"
            onClick={onNavigateAuthorsDirectory}
            className="hover:text-[#483E37] transition-colors cursor-pointer"
          >
            Penulis
          </button>
          <ChevronRight className="w-3 h-3 text-[#C2C8C2]" />
          <span className="text-[#483E37] font-medium truncate">{author.name}</span>
        </div>
      </div>

      <section className="w-full bg-[#FAF7F2] border-b border-[#ECE4D8] py-12 px-6 md:px-8">
        <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-5">
            <div className="w-20 h-20 rounded-2xl bg-[#EAE2DC] border border-[#DFD5C7] flex items-center justify-center font-serif text-4xl font-medium text-[#483E37] flex-shrink-0">
              {author.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#835418]">
                {author.books_count} karya di koleksi
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#483E37] mt-1">
                {author.name}
              </h1>
              <p className="font-sans text-sm text-[#424844] max-w-2xl mt-3 leading-relaxed">
                {author.biography || 'Biografi untuk penulis ini belum ditambahkan di database.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onNavigateAuthorsDirectory}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg border border-[#DFD5C7] bg-white hover:border-[#483E37] text-xs font-medium text-[#483E37] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Semua Penulis</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg border border-[#DFD5C7] bg-white hover:border-[#483E37] text-xs font-medium text-[#483E37] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Bagikan</span>
            </button>
          </div>
        </div>
      </section>

      <main className="max-w-[1280px] mx-auto px-6 md:px-8 py-12">
        <h2 className="font-serif text-2xl font-medium text-[#483E37] mb-6">
          Karya di Koleksi Bookly ({(author.books || []).length})
        </h2>

        {!author.books || author.books.length === 0 ? (
          <div className="p-10 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] text-center">
            <BookOpen className="w-7 h-7 text-[#8C7767] mx-auto mb-2" />
            <p className="font-serif text-lg text-[#483E37]">Belum ada buku terdaftar untuk penulis ini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {author.books.map((book) => (
              <article
                key={book.book_id || book.id}
                onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id || book.id)}
                className="group p-4 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] hover:bg-white hover:border-[#DFD5C7] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-full h-56 rounded-lg overflow-hidden bg-[#E8DFD3] mb-3">
                    <BookCover
                      src={book.coverImage}
                      alt={book.title}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                    />
                  </div>
                  <h3 className="font-serif font-medium text-base text-[#483E37] line-clamp-2 group-hover:underline">
                    {book.title}
                  </h3>
                  {book.categories && book.categories.length > 0 && (
                    <p className="text-xs text-[#835418] mt-1">{book.categories.join(', ')}</p>
                  )}
                </div>
                <div className="pt-2 mt-3 border-t border-[#ECE4D8] flex items-center justify-between text-xs text-[#424844]">
                  <span>{book.year && book.year !== '-' ? `Terbit ${book.year}` : 'Koleksi Bookly'}</span>
                  <span className="font-medium text-[#483E37]">Lihat detail</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
