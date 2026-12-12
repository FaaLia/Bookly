import React, { useState, useEffect } from 'react'
import { booksApi } from '../services/api'
import { ArrowRight, User } from 'lucide-react'
import BookCover from './BookCover'

const CATEGORY_QUERY_MAP = {
  all: 'bestseller literature',
  'literary-fiction': 'subject:fiction',
  'non-fiction': 'subject:nonfiction',
  philosophy: 'subject:philosophy',
  'art-design': 'subject:art',
  poetry: 'subject:poetry',
  'nature-science': 'subject:science',
  history: 'subject:history',
}

export default function TrendingSection({
  activeCategory,
  onNavigateBookDetail,
  onNavigateAuthor,
  onNavigateCatalog,
}) {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    booksApi
      .getBooks({ sort: 'rating', limit: 8, category: activeCategory })
      .then(async (res) => {
        let list = res?.books || []
        if (list.length === 0) {
          const q = CATEGORY_QUERY_MAP[activeCategory] || CATEGORY_QUERY_MAP.all
          const searched = await booksApi.searchBooks({ q, limit: 8 })
          list = searched?.books || []
        }
        if (active) setBooks(list)
      })
      .catch((err) => {
        if (active) {
          setBooks([])
          setError(err.message || 'Gagal memuat daftar buku.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [activeCategory])

  return (
    <section id="trending" className="w-full bg-[#FCF9F3] py-14 md:py-18">
      <div className="max-w-[1280px] mx-auto px-6 md:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs uppercase tracking-wider text-[#835418] font-semibold">
              Koleksi Terperingkat
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#483E37] mt-1">
              Buku Paling Populer
            </h2>
          </div>

          <a
            href="#/catalog"
            onClick={(e) => {
              if (onNavigateCatalog) {
                e.preventDefault()
                onNavigateCatalog()
              }
            }}
            className="text-xs font-medium text-[#483E37] hover:underline flex items-center gap-1"
          >
            <span>Lihat Katalog Lengkap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 rounded-xl bg-[#ECE7DF]/70 animate-pulse border border-[#ECE4D8]" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 rounded-xl border border-red-200 bg-red-50 text-center text-sm text-red-800">
            {error}
          </div>
        ) : books.length === 0 ? (
          <div className="p-10 rounded-xl border border-[#ECE4D8] bg-[#FAF7F2] text-center">
            <p className="font-serif text-lg text-[#483E37] mb-1">Belum ada buku pada kategori ini.</p>
            <p className="text-xs text-[#424844]">Coba pilih kategori lain atau telusuri lewat pencarian katalog.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {books.map((book) => {
              const authorTarget = book.authorId || book.authors?.[0] || book.author
              return (
                <article
                  key={book.id || book.title}
                  onClick={() => onNavigateBookDetail && onNavigateBookDetail(book.api_book_id || book.id)}
                  className="group p-3.5 rounded-xl border border-[#ECE4D8] bg-[#FAF7F2] hover:bg-white hover:border-[#DFD5C7] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="w-full h-56 bg-[#E8DFD3] rounded-lg overflow-hidden mb-3">
                      <BookCover
                        src={book.coverImage}
                        alt={book.title}
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                      />
                    </div>

                    <div className="flex flex-col gap-0.5 pb-1">
                      <h3 className="font-serif font-medium text-base text-[#483E37] line-clamp-1 group-hover:underline">
                        {book.title}
                      </h3>
                      <p className="text-xs text-[#424844] line-clamp-1">{book.author}</p>
                    </div>
                  </div>

                  <div>
                    <div className="pt-2 mt-1 border-t border-[#ECE4D8] flex items-center justify-between text-xs">
                      <span className="font-medium text-[#835418]">
                        {book.rating != null ? `Rating ${book.rating}` : 'Belum ada rating'}
                      </span>
                      <span className="text-[#424844]">{book.reviewsCount} ulasan</span>
                    </div>

                    {authorTarget && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (onNavigateAuthor) onNavigateAuthor(authorTarget)
                        }}
                        className="w-full mt-3 min-h-[38px] py-1.5 px-2.5 rounded-lg bg-white hover:bg-[#F6F2EA] border border-[#DFD5C7] text-xs font-medium text-[#483E37] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                        title={`Lihat profil penulis ${book.author}`}
                      >
                        <User className="w-3.5 h-3.5 text-[#835418]" />
                        <span>Lihat Profil Penulis</span>
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
