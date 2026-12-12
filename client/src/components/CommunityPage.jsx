import React, { useState, useEffect } from 'react'
import { reviewsApi } from '../services/api'
import BookCover from './BookCover'
import { ChevronRight, MessageSquare, ShieldCheck, HelpCircle, ChevronDown } from 'lucide-react'

const GUIDELINES = [
  {
    title: 'Ulasan Jujur dan Berbasis Bacaan',
    desc: 'Bagikan pendapat Anda secara objektif mengenai isi, gaya penulisan, atau pengalaman membaca buku tanpa menyalin ulasan pihak lain.'
  },
  {
    title: 'Bahasa yang Santun',
    desc: 'Hindari ujaran kebencian, serangan pribadi terhadap penulis atau pembaca lain, serta komentar yang tidak berkaitan dengan buku.'
  },
  {
    title: 'Satu Ulasan per Buku',
    desc: 'Setiap akun dapat menulis satu ulasan per judul buku dan memperbaruinya kapan saja melalui halaman detail buku atau profil.'
  }
]

const FAQS = [
  {
    q: 'Bagaimana cara mencari buku yang belum ada di koleksi awal?',
    a: 'Gunakan kolom pencarian di navbar atau halaman Katalog. Pencarian terhubung langsung ke Google Books API, dan buku akan otomatis tersimpan ke koleksi Bookly saat Anda membuka detailnya.'
  },
  {
    q: 'Bagaimana cara menyimpan buku ke daftar bacaan atau favorit?',
    a: 'Masuk menggunakan akun email atau Google Anda, lalu buka halaman detail buku. Anda dapat memilih status bacaan (Ingin Dibaca, Sedang Dibaca, Selesai Dibaca) atau menambahkannya ke Favorit.'
  },
  {
    q: 'Apa perbedaan 7 kategori di Bookly?',
    a: 'Bookly mengelompokkan buku ke dalam 7 kategori tetap: Fiksi Sastra, Non-Fiksi, Filsafat & Esai, Seni & Desain, Puisi, Sains & Alam, dan Sejarah agar penelusuran katalog tetap konsisten.'
  }
]

export default function CommunityPage({
  onNavigateHome,
  onNavigateCatalog,
  onNavigateBookDetail,
  initialSection = 'reviews'
}) {
  const normalizedInitial =
    initialSection === 'guidelines' || initialSection === 'help' ? initialSection : 'reviews'
  const [activeTab, setActiveTab] = useState(normalizedInitial)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openFaqIndex, setOpenFaqIndex] = useState(0)

  useEffect(() => {
    setActiveTab(
      initialSection === 'guidelines' || initialSection === 'help' ? initialSection : 'reviews'
    )
  }, [initialSection])

  useEffect(() => {
    let active = true
    setLoading(true)
    reviewsApi
      .getRecentReviews(24)
      .then((res) => {
        if (active) setReviews(res?.reviews || [])
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat ulasan komunitas.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const tabs = [
    { id: 'reviews', label: 'Ulasan Pembaca', icon: MessageSquare },
    { id: 'guidelines', label: 'Pedoman Komunitas', icon: ShieldCheck },
    { id: 'help', label: 'Panduan Penggunaan', icon: HelpCircle }
  ]

  return (
    <div className="w-full bg-[#FCF9F3] min-h-screen text-[#1C1C18] font-sans antialiased pb-20">
      <div className="w-full border-b border-[#ECE4D8] py-3.5 px-6 md:px-8">
        <div className="max-w-[1280px] mx-auto flex items-center gap-2 text-xs text-[#424844]">
          <button type="button" onClick={onNavigateHome} className="hover:text-[#483E37] cursor-pointer">
            Beranda
          </button>
          <ChevronRight className="w-3 h-3 text-[#C2C8C2]" />
          <span className="text-[#483E37] font-medium">Komunitas</span>
        </div>
      </div>

      <section className="w-full py-12 px-6 md:px-8 border-b border-[#ECE4D8] bg-[#FAF7F2]">
        <div className="max-w-[1280px] mx-auto">
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#483E37] mb-2">
            Ruang Pembaca &amp; Ulasan Bookly
          </h1>
          <p className="font-sans text-sm sm:text-base text-[#424844] max-w-2xl">
            Kumpulan ulasan nyata dari pengguna Bookly beserta pedoman dan panduan penggunaan platform.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#483E37] text-white'
                      : 'bg-white border border-[#DFD5C7] text-[#424844] hover:border-[#483E37] hover:text-[#483E37]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <main className="max-w-[1280px] mx-auto px-6 md:px-8 pt-10">
        {activeTab === 'reviews' && (
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#483E37] mb-6">
              Ulasan Terbaru dari Pengguna ({reviews.length})
            </h2>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-32 rounded-xl bg-[#ECE7DF]/70 animate-pulse border border-[#ECE4D8]" />
                ))}
              </div>
            ) : error ? (
              <div className="p-8 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
                {error}
              </div>
            ) : reviews.length === 0 ? (
              <div className="p-10 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] text-center">
                <p className="font-serif text-xl text-[#483E37] mb-1">Belum ada ulasan pembaca.</p>
                <p className="text-xs text-[#424844] mb-5">
                  Buka salah satu buku di katalog untuk menulis ulasan pertama Anda.
                </p>
                <button
                  type="button"
                  onClick={onNavigateCatalog}
                  className="min-h-[40px] px-5 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white rounded-lg text-xs font-medium cursor-pointer"
                >
                  Buka Katalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    onClick={() =>
                      review.api_book_id && onNavigateBookDetail && onNavigateBookDetail(review.api_book_id)
                    }
                    className="flex items-start gap-4 p-5 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] hover:border-[#DFD5C7] cursor-pointer transition-colors"
                  >
                    <div className="w-16 h-24 rounded overflow-hidden bg-[#E8DFD3] flex-shrink-0">
                      <BookCover src={review.cover_image} alt={review.book_title || 'Buku'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#483E37] truncate">
                          {review.name}
                        </span>
                        <span className="text-xs font-semibold text-[#835418] flex-shrink-0">
                          Rating {review.rating}/5
                        </span>
                      </div>
                      <h3 className="font-serif text-base font-medium text-[#483E37] mt-0.5 truncate">
                        {review.book_title || 'Buku Koleksi'}
                      </h3>
                      <p className="font-sans text-sm text-[#424844] mt-2 line-clamp-3 leading-relaxed">
                        {review.content || 'Memberikan rating tanpa catatan teks.'}
                      </p>
                      <span className="block text-[11px] text-[#424844] mt-2">{review.date}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'guidelines' && (
          <div className="max-w-3xl space-y-4">
            <h2 className="font-serif text-2xl font-medium text-[#483E37] mb-4">
              Pedoman Komunitas Bookly
            </h2>
            {GUIDELINES.map((item, idx) => (
              <div key={idx} className="p-5 rounded-xl bg-[#FAF7F2] border border-[#ECE4D8]">
                <h3 className="font-serif text-lg font-medium text-[#483E37] mb-1">{item.title}</h3>
                <p className="text-sm text-[#424844] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'help' && (
          <div className="max-w-3xl space-y-3">
            <h2 className="font-serif text-2xl font-medium text-[#483E37] mb-4">
              Panduan Penggunaan Bookly
            </h2>
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx
              return (
                <div key={idx} className="rounded-xl bg-[#FAF7F2] border border-[#ECE4D8] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="font-serif text-lg font-medium text-[#483E37]">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#483E37] transition-transform flex-shrink-0 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-[#424844] leading-relaxed border-t border-[#ECE4D8]/60 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
