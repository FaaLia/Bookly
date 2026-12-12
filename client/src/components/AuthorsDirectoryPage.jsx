import React, { useState, useEffect } from 'react'
import { authorsApi, categoriesApi } from '../services/api'
import { ChevronRight, Search, ArrowRight, BookOpen } from 'lucide-react'

export default function AuthorsDirectoryPage({ onNavigateHome, onNavigateAuthorDetail }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [authorsList, setAuthorsList] = useState([])
  const [categoriesList, setCategoriesList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    categoriesApi
      .getCategories()
      .then((data) => {
        if (active) setCategoriesList(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (active) setCategoriesList([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    authorsApi
      .getAuthors(searchQuery)
      .then((data) => {
        if (active) setAuthorsList(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        if (active) {
          setAuthorsList([])
          setError(err.message || 'Gagal memuat daftar penulis.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [searchQuery])

  const selectedCategoryName =
    categoriesList.find((c) => c.id === selectedCategory)?.category_name || null

  const filteredAuthors = authorsList.filter((author) => {
    if (selectedCategory !== 'all' && selectedCategoryName) {
      const cats = author.categories || []
      if (!cats.includes(selectedCategoryName)) return false
    }
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      (author.name || '').toLowerCase().includes(q) ||
      (author.biography || '').toLowerCase().includes(q) ||
      (author.popularBooks || []).some((b) => b.toLowerCase().includes(q))
    )
  })

  return (
    <div className="w-full bg-[#FCF9F3] min-h-screen text-[#1C1C18] font-sans antialiased">
      <div className="w-full border-b border-[#ECE4D8] py-3.5 px-6 md:px-8">
        <div className="max-w-[1280px] mx-auto flex items-center gap-2 text-xs text-[#424844]">
          <button type="button" onClick={onNavigateHome} className="hover:text-[#483E37] transition-colors cursor-pointer">
            Beranda
          </button>
          <ChevronRight className="w-3 h-3 text-[#C2C8C2]" />
          <span className="text-[#483E37] font-medium">Penulis</span>
        </div>
      </div>

      <section className="w-full py-12 md:py-16 px-6 md:px-8 border-b border-[#ECE4D8] bg-[#FAF7F2]">
        <div className="max-w-[1280px] mx-auto">
          <div className="max-w-2xl">
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[#483E37] mb-3">
              Direktori Penulis Bookly
            </h1>
            <p className="font-serif text-base sm:text-lg text-[#424844] leading-relaxed">
              Telusuri profil penulis yang karyanya tersimpan di koleksi Bookly beserta daftar buku terbitnya.
            </p>
          </div>

          <div className="mt-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-[#737973] absolute left-3.5 top-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama penulis..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#DFD5C7] text-sm text-[#483E37] placeholder-[#737973] focus:outline-none focus:border-[#483E37] transition-colors"
              />
            </div>

            {categoriesList.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {categoriesList.map((cat) => {
                  const isActive = selectedCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#483E37] text-white shadow-xs'
                          : 'bg-white border border-[#DFD5C7] text-[#424844] hover:border-[#483E37] hover:text-[#483E37]'
                      }`}
                    >
                      {cat.label || cat.category_name}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="w-full max-w-[1280px] mx-auto px-6 md:px-8 py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#483E37] font-medium">
            Daftar Penulis ({filteredAuthors.length})
          </h2>
          <span className="text-xs text-[#424844]">
            Klik penulis untuk melihat biografi dan daftar bukunya
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-52 rounded-2xl bg-[#ECE7DF]/70 animate-pulse border border-[#ECE4D8]" />
            ))}
          </div>
        ) : error ? (
          <div className="p-10 text-center bg-red-50 rounded-xl border border-red-200 my-6">
            <p className="font-serif text-lg text-red-900 mb-1">Gagal Memuat Penulis</p>
            <p className="text-xs text-red-800 mb-4">{error}</p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 text-xs font-semibold bg-[#483E37] text-white rounded-lg cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        ) : filteredAuthors.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-xl border border-[#ECE4D8] my-8">
            <p className="font-serif text-lg text-[#483E37] mb-1">
              Tidak ada penulis yang sesuai dengan filter Anda.
            </p>
            <p className="text-xs text-[#424844] mb-4">
              Coba kata kunci lain atau pilih kategori "Semua".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedCategory('all')
              }}
              className="px-4 py-2 text-xs font-semibold bg-[#483E37] text-white rounded-lg cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAuthors.map((author) => (
              <div
                key={author.id}
                onClick={() => onNavigateAuthorDetail && onNavigateAuthorDetail(author.id)}
                className="group p-5 rounded-2xl border border-[#ECE4D8] bg-[#FAF7F2] hover:bg-white hover:border-[#DFD5C7] hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 rounded-xl bg-[#EAE2DC] border border-[#DFD5C7] flex items-center justify-center flex-shrink-0 font-serif text-2xl font-medium text-[#483E37]">
                      {author.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-xl font-medium text-[#483E37] truncate group-hover:underline">
                        {author.name}
                      </h3>
                      <p className="text-xs text-[#835418] font-medium mt-0.5">
                        {author.books_count} karya di koleksi
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#424844] line-clamp-2 leading-relaxed mb-4">
                    {author.biography || 'Biografi penulis belum tersedia di koleksi.'}
                  </p>

                  {author.popularBooks && author.popularBooks.length > 0 && (
                    <div className="mb-4">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#424844] block mb-1.5">
                        Karya di Koleksi:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {author.popularBooks.slice(0, 2).map((title, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-serif bg-white border border-[#E8DFD3] text-[#483E37] truncate max-w-[210px]"
                          >
                            <BookOpen className="w-3 h-3 text-[#835418] flex-shrink-0" />
                            <span className="truncate">{title}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3.5 border-t border-[#ECE4D8] flex items-center justify-between">
                  <div className="flex flex-wrap gap-1">
                    {(author.categories || []).slice(0, 2).map((cat) => (
                      <span key={cat} className="text-[11px] text-[#424844] bg-[#EFE8DD] px-2 py-0.5 rounded">
                        {cat}
                      </span>
                    ))}
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#483E37] group-hover:translate-x-0.5 transition-transform ml-auto">
                    <span>Detail Penulis</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
