import React from 'react'

export default function Footer({ onNavigateHome, onNavigateCatalog, onNavigateAuthor, onNavigateCommunity }) {
  const handleCommunityClick = (e, section) => {
    e.preventDefault()
    if (onNavigateCommunity) onNavigateCommunity(section)
  }

  return (
    <footer className="w-full bg-[#F6F3ED] border-t border-[#C2C8C2]/30 pt-12 pb-10 text-[#424844]">
      <div className="max-w-[1280px] mx-auto px-6 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-[#C2C8C2]/20">
          <div className="flex flex-col gap-3">
            <span className="font-serif text-2xl font-medium text-[#483E37]">Bookly</span>
            <p className="font-sans text-sm leading-relaxed text-[#424844] max-w-sm">
              Katalog literasi untuk menelusuri buku, mengelola daftar bacaan, dan membagikan ulasan pembaca.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <h5 className="font-serif text-base font-semibold text-[#483E37]">Eksplorasi</h5>
            <ul className="flex flex-col gap-2 font-sans text-sm">
              <li>
                <a
                  href="#/"
                  onClick={(e) => {
                    if (onNavigateHome) {
                      e.preventDefault()
                      onNavigateHome()
                    }
                  }}
                  className="hover:text-[#483E37] transition-colors"
                >
                  Beranda
                </a>
              </li>
              <li>
                <a
                  href="#/catalog"
                  onClick={(e) => {
                    if (onNavigateCatalog) {
                      e.preventDefault()
                      onNavigateCatalog()
                    }
                  }}
                  className="hover:text-[#483E37] transition-colors"
                >
                  Katalog Buku
                </a>
              </li>
              <li>
                <a
                  href="#/author"
                  onClick={(e) => {
                    if (onNavigateAuthor) {
                      e.preventDefault()
                      onNavigateAuthor()
                    }
                  }}
                  className="hover:text-[#483E37] transition-colors"
                >
                  Daftar Penulis
                </a>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2.5">
            <h5 className="font-serif text-base font-semibold text-[#483E37]">Komunitas &amp; Panduan</h5>
            <ul className="flex flex-col gap-2 font-sans text-sm">
              <li>
                <a
                  href="#/community"
                  onClick={(e) => handleCommunityClick(e, 'reviews')}
                  className="hover:text-[#483E37] transition-colors"
                >
                  Ulasan Pembaca
                </a>
              </li>
              <li>
                <a
                  href="#/community?tab=guidelines"
                  onClick={(e) => handleCommunityClick(e, 'guidelines')}
                  className="hover:text-[#483E37] transition-colors"
                >
                  Pedoman Komunitas
                </a>
              </li>
              <li>
                <a
                  href="#/community?tab=help"
                  onClick={(e) => handleCommunityClick(e, 'help')}
                  className="hover:text-[#483E37] transition-colors"
                >
                  Panduan Penggunaan
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans text-xs text-[#424844]">
          <p>© {new Date().getFullYear()} Bookly. Seluruh data buku bersumber dari koleksi Bookly &amp; Google Books.</p>
        </div>
      </div>
    </footer>
  )
}
