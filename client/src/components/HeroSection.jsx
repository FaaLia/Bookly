import React, { useState, useEffect } from 'react'
import { Bookmark, BookOpen, User } from 'lucide-react'
import { booksApi } from '../services/api'
import BookCover from './BookCover'

export default function HeroSection({
  isLoggedIn = false,
  onNavigateRegister,
  onNavigateCatalog,
  onNavigateBookDetail,
  onNavigateAuthor,
}) {
  const [heroData, setHeroData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    setError('')

    booksApi
      .getBooks({ sort: 'rating', limit: 1 })
      .then(async (res) => {
        let topBook = res?.books?.[0] || null
        if (topBook?.api_book_id) {
          const detail = await booksApi.getBookDetail(topBook.api_book_id)
          if (detail) topBook = detail
        } else {
          const searched = await booksApi.searchBooks({ q: 'Laskar Pelangi', limit: 1 })
          topBook = searched?.books?.[0] || null
        }
        if (isMounted) setHeroData(topBook)
      })
      .catch((err) => {
        if (isMounted) setError(err.message || 'Gagal memuat sorotan buku.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  if (loading) {
    return (
      <section className="relative w-full bg-[#FAF7F2] py-14 md:py-20 border-b border-[#ECE4D8]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-8 flex flex-col lg:flex-row items-center justify-between gap-10">
          <div className="flex-1 w-full space-y-4">
            <div className="h-6 w-32 bg-[#ECE7DF] rounded animate-pulse" />
            <div className="h-12 w-3/4 bg-[#ECE7DF] rounded animate-pulse" />
            <div className="h-24 w-full bg-[#ECE7DF] rounded animate-pulse" />
          </div>
          <div className="w-[240px] sm:w-[270px] h-[360px] sm:h-[400px] bg-[#ECE7DF] rounded-lg animate-pulse flex-shrink-0" />
        </div>
      </section>
    )
  }

  if (error || !heroData) {
    return (
      <section className="relative w-full bg-[#FAF7F2] py-14 md:py-20 border-b border-[#ECE4D8]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h1 className="font-serif text-3xl sm:text-4xl text-[#483E37] mb-2">
              Koleksi Bacaan Bookly
            </h1>
            <p className="font-sans text-sm text-[#424844]">
              {error || 'Belum ada buku tersimpan di katalog. Jelajahi katalog atau cari buku melalui Google Books.'}
            </p>
          </div>
          {onNavigateCatalog && (
            <button
              type="button"
              onClick={onNavigateCatalog}
              className="px-5 py-2.5 bg-[#483E37] hover:bg-[#3D342E] text-white font-sans text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Jelajahi Katalog
            </button>
          )}
        </div>
      </section>
    )
  }

  const authorTarget = heroData.authorId || heroData.authors?.[0] || heroData.author

  return (
    <section className="relative w-full bg-[#FAF7F2] py-14 md:py-20 border-b border-[#ECE4D8]">
      <div className="max-w-[1280px] mx-auto px-6 md:px-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-14">
          <div className="flex-1 max-w-[640px]">
            <div className="inline-flex items-center px-2.5 py-1 mb-4 rounded-md bg-[#EFE8DD] text-xs font-medium tracking-wider uppercase text-[#835418]">
              {heroData.categoryLabel || 'Rating Tertinggi'}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] lg:leading-[56px] font-normal tracking-tight text-[#483E37] mb-4">
              {heroData.title}
            </h1>

            <p className="font-serif text-base sm:text-lg lg:text-xl leading-relaxed text-[#424844] mb-6 line-clamp-4">
              {heroData.description || 'Deskripsi buku tersedia di halaman detail buku.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-6 text-sm text-[#424844]">
              <span className="font-medium text-[#483E37]">{heroData.author}</span>
              <span className="text-[#C2C8C2]">•</span>
              <span className="text-xs text-[#424844]">
                {heroData.rating != null
                  ? `Rating ${heroData.rating} (${heroData.reviewsCount} ulasan)`
                  : 'Belum ada rating'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateBookDetail && onNavigateBookDetail(heroData.api_book_id || heroData.id)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-[#483E37] hover:bg-[#3D342E] text-white font-sans text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Baca Detail Buku</span>
              </button>

              {authorTarget && (
                <button
                  type="button"
                  onClick={() => onNavigateAuthor && onNavigateAuthor(authorTarget)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 border border-[#DFD5C7] hover:border-[#483E37] bg-white text-[#483E37] font-sans text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#835418]" />
                  <span>Lihat Profil Penulis</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isLoggedIn && onNavigateBookDetail) {
                    onNavigateBookDetail(heroData.api_book_id || heroData.id)
                  } else if (onNavigateRegister) {
                    onNavigateRegister()
                  }
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 border border-[#DFD5C7] hover:border-[#483E37] bg-white text-[#424844] hover:text-[#483E37] font-sans text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                <Bookmark className="w-4 h-4" />
                <span>{isLoggedIn ? 'Simpan ke Daftar' : 'Buat Akun Pembaca'}</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center items-center flex-shrink-0">
            <div
              onClick={() => onNavigateBookDetail && onNavigateBookDetail(heroData.api_book_id || heroData.id)}
              className="relative w-[240px] sm:w-[270px] h-[360px] sm:h-[400px] bg-[#E8DFD3] rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden cursor-pointer group"
            >
              <BookCover
                src={heroData.coverImage}
                alt={heroData.title}
                className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
              />
              <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
