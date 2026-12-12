import React, { useState } from 'react'
import { BookOpen } from 'lucide-react'

export default function BookCover({ src, alt, className = 'w-full h-full object-cover', iconClassName = 'w-8 h-8 text-[#8C7767]' }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-[#E8DFD3] flex flex-col items-center justify-center p-4 text-center">
        <BookOpen className={iconClassName} />
        {alt && (
          <span className="mt-2 font-serif text-xs text-[#483E37] line-clamp-3 leading-snug">
            {alt}
          </span>
        )}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt || 'Sampul buku'}
      className={className}
      onError={() => setFailed(true)}
    />
  )
}
