import React, { useState, useEffect } from 'react'
import { categoriesApi } from '../services/api'

export default function CategoryFilterPills({ selectedCategory, onSelectCategory }) {
  const [categoriesList, setCategoriesList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    setError('')
    categoriesApi
      .getCategories()
      .then((cats) => {
        if (isMounted) setCategoriesList(Array.isArray(cats) ? cats : [])
      })
      .catch((err) => {
        if (isMounted) setError(err.message || 'Gagal memuat kategori.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  return (
    <section id="categories" className="w-full bg-[#FAF7F2] border-b border-[#ECE4D8] py-4">
      <div className="max-w-[1280px] mx-auto px-6 md:px-8">
        {loading ? (
          <div className="flex items-center gap-2 overflow-hidden">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-8 w-24 rounded-full bg-[#ECE7DF] animate-pulse flex-shrink-0" />
            ))}
          </div>
        ) : error ? (
          <p className="text-xs text-[#835418]">{error}</p>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {categoriesList.map((cat) => {
              const isActive = selectedCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`flex-shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-full font-sans text-xs transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#483E37] text-white font-medium'
                      : 'bg-white border border-[#DFD5C7] text-[#424844] hover:border-[#483E37] hover:text-[#483E37]'
                  }`}
                >
                  {cat.label || cat.category_name}
                  {cat.books_count > 0 ? ` (${cat.books_count})` : ''}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
