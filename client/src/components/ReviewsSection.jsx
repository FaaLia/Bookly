import React, { useState, useEffect } from 'react'
import { reviewsApi } from '../services/api'
import BookCover from './BookCover'

export default function ReviewsSection({ onNavigateBookDetail, onNavigateCatalog }) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    reviewsApi
      .getRecentReviews(6)
      .then((res) => {
        if (active) setReviews(res?.reviews || [])
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat ulasan terbaru.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <section id="reviews" className="w-full bg-[#FCF9F3] py-14 md:py-18">
      <div className="max-w-[1280px] mx-auto px-6 md:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs uppercase tracking-wider text-[#835418] font-semibold">
              Ulasan Pembaca
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#483E37] mt-1">
              Catatan &amp; Refleksi Terbaru
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="h-32 rounded-xl bg-[#ECE7DF]/70 animate-pulse border border-[#ECE4D8]" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 rounded-xl border border-red-200 bg-red-50 text-xs text-red-800">
            {error}
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-8 rounded-xl border border-[#ECE4D8] bg-[#FAF7F2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-serif text-lg text-[#483E37]">Belum ada ulasan pembaca.</p>
              <p className="text-xs text-[#424844] mt-1">
                Pilih buku di katalog untuk menuliskan ulasan pertama di Bookly.
              </p>
            </div>
            {onNavigateCatalog && (
              <button
                type="button"
                onClick={onNavigateCatalog}
                className="px-4 py-2 rounded-lg bg-[#483E37] hover:bg-[#3D342E] text-white text-xs font-medium cursor-pointer self-start sm:self-auto"
              >
                Buka Katalog
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {reviews.map((review) => (
              <article
                key={review.id}
                onClick={() =>
                  review.api_book_id && onNavigateBookDetail && onNavigateBookDetail(review.api_book_id)
                }
                className="flex items-start p-5 gap-4 bg-[#FAF7F2] border border-[#ECE4D8] hover:border-[#DFD5C7] rounded-xl cursor-pointer transition-colors"
              >
                <div className="w-16 h-24 flex-shrink-0 bg-[#E8DFD3] rounded overflow-hidden shadow-xs">
                  <BookCover src={review.cover_image} alt={review.book_title || 'Buku'} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-[#483E37] truncate">
                        {review.name}
                      </span>
                      <span className="text-xs text-[#737973]">•</span>
                      <span className="text-xs text-[#424844] truncate">
                        {review.book_title || 'Buku Koleksi'}
                      </span>
                    </div>
                    <span className="font-medium text-[#835418] text-xs flex-shrink-0">
                      Rating {review.rating}/5
                    </span>
                  </div>

                  <p className="font-serif italic text-xs sm:text-sm text-[#424844] leading-relaxed line-clamp-3 my-2">
                    {review.content ? `"${review.content}"` : 'Memberikan rating tanpa catatan teks.'}
                  </p>

                  <div className="text-[11px] text-[#424844] pt-1">{review.date}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
