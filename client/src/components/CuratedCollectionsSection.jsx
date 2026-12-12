import React, { useState, useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { categoriesApi } from '../services/api'

export default function CuratedCollectionsSection({ onNavigateCatalog }) {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    categoriesApi
      .getCategories()
      .then((list) => {
        if (active) {
          setCategories((list || []).filter((c) => c.slug && c.slug !== 'all'))
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat daftar kategori.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <section id="collections" className="w-full bg-[#FAF7F2] py-14 md:py-18 border-y border-[#ECE4D8]">
      <div className="max-w-[1280px] mx-auto px-6 md:px-8">
        <div className="mb-8 flex justify-between items-end">
          <div>
            <span className="text-xs uppercase tracking-wider text-[#835418] font-semibold">
              Kategori Koleksi
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#483E37] mt-1">
              Jelajahi Berdasarkan Bidang
            </h2>
          </div>
          {onNavigateCatalog && (
            <button
              type="button"
              onClick={() => onNavigateCatalog('all')}
              className="text-xs font-medium text-[#483E37] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Lihat Katalog Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-32 rounded-xl bg-[#ECE7DF] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <p className="text-xs text-[#835418]">{error}</p>
        ) : categories.length === 0 ? (
          <p className="text-sm text-[#424844]">Belum ada kategori tersedia.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => onNavigateCatalog && onNavigateCatalog(cat.slug)}
                className="text-left p-5 rounded-xl bg-white border border-[#DFD5C7] hover:border-[#483E37] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between min-h-[124px] group"
              >
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[#835418]">
                    {cat.books_count} buku di koleksi
                  </span>
                  <h3 className="font-serif text-xl font-medium text-[#483E37] mt-1 group-hover:underline">
                    {cat.category_name}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#424844] group-hover:text-[#483E37] mt-3">
                  Buka kategori <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
