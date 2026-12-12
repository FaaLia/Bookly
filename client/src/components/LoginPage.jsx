import React, { useState, useEffect } from 'react'
import { BookMarked, Eye, EyeOff, ArrowRight, ArrowLeft, Check, Quote, X } from 'lucide-react'
import { authApi } from '../services/api'
import GoogleAuthButton from './GoogleAuthButton'

const INFO_TOPICS = {
  forgot: {
    title: 'Pemulihan Kata Sandi',
    body: 'Pemulihan kata sandi otomatis melalui email belum aktif pada server ini. Jika Anda sebelumnya mendaftar dengan Google, Anda dapat langsung masuk menggunakan tombol Masuk dengan Google di halaman ini.',
  },
  support: {
    title: 'Bantuan & Kurasi Bookly',
    body: 'Bookly mengelola katalog buku berbahasa Indonesia dan terjemahan dengan data yang tersimpan di database PostgreSQL serta integrasi Google Books API.',
  },
  privacy: {
    title: 'Privasi & Etika Baca',
    body: 'Kami hanya menyimpan nama, alamat email, kata sandi terenkripsi atau identitas Google Anda untuk keperluan daftar bacaan, buku favorit, dan ulasan pembaca.',
  },
}

export default function LoginPage({ onNavigateToRegister, onNavigateToHome, onLoginSuccess }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: true,
  })

  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [infoModalKey, setInfoModalKey] = useState(null)

  useEffect(() => {
    if (!infoModalKey) return
    const handleKey = (e) => {
      if (e.key === 'Escape') setInfoModalKey(null)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [infoModalKey])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setErrorMessage('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.email.trim() || !formData.password) {
      setErrorMessage('Mohon masukkan email dan kata sandi Anda.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')
    try {
      const res = await authApi.login({
        email: formData.email.trim(),
        password: formData.password,
        rememberMe: formData.rememberMe,
      })
      setSuccessMessage(res.message || 'Berhasil masuk ke Bookly.')
      if (onLoginSuccess) {
        onLoginSuccess(res.user)
      }
    } catch (err) {
      setErrorMessage(err.message || 'Email atau kata sandi salah. Silakan coba lagi.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeInfo = infoModalKey ? INFO_TOPICS[infoModalKey] : null

  return (
    <div className="min-h-screen w-full bg-[#F6F3ED] flex items-center justify-center p-3 sm:p-6 lg:p-10">
      <div className="w-full max-w-[1280px] min-h-[880px] bg-white rounded-lg shadow-book overflow-hidden flex flex-col lg:flex-row relative">
        {/* LEFT COLUMN */}
        <section
          aria-label="Kutipan Sastra"
          className="relative w-full lg:w-[58%] bg-[#483E37] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden select-none isolation-auto"
        >
          <div
            className="absolute -inset-6 bg-cover bg-center pointer-events-none mix-blend-multiply opacity-55"
            style={{
              backgroundImage: `url('https://images.unsplash.com/photo-1507842229450-799042b9340e?q=80&w=1400&auto=format&fit=crop')`,
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'linear-gradient(0deg, #483E37 0%, rgba(72, 62, 55, 0.65) 50%, rgba(72, 62, 55, 0.15) 100%)',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'linear-gradient(90deg, rgba(72, 62, 55, 0.85) 0%, rgba(72, 62, 55, 0.35) 50%, rgba(72, 62, 55, 0.65) 100%)',
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <button
              type="button"
              onClick={onNavigateToHome}
              className="inline-flex items-center gap-2 min-h-[44px] text-xs font-sans tracking-wider uppercase text-[#EDE6DF] hover:text-white transition-colors group cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
              <span>Kembali ke Beranda</span>
            </button>
            <span className="text-[11px] font-sans tracking-widest text-[#FABA75] uppercase">
              Ruang Baca Bookly
            </span>
          </div>

          <div className="relative z-10 my-auto py-10 lg:py-16 max-w-[576px]">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-8 h-[1px] bg-[#FABA75]/70" />
              <span className="font-sans font-semibold text-xs leading-4 tracking-[1.2px] uppercase text-[#FABA75]">
                Perenungan Kata
              </span>
            </div>

            <blockquote className="font-serif italic font-normal text-3xl sm:text-4xl lg:text-[44px] lg:leading-[54px] tracking-tight text-[#FFF8F5] mb-8">
              "Seorang pembaca menjalani ribuan kehidupan sebelum ia tiada. Manusia yang tak pernah membaca hanya menjalani satu kehidupan."
            </blockquote>

            <div className="flex items-center gap-4">
              <div className="w-8 h-8 rounded-xl bg-[#FFDCBC]/20 flex items-center justify-center flex-shrink-0">
                <Quote className="w-4 h-4 text-[#FFDCBC]" />
              </div>
              <div className="flex flex-col">
                <cite className="font-serif not-italic font-medium text-lg sm:text-xl text-white leading-snug">
                  George R.R. Martin
                </cite>
                <span className="font-sans text-xs sm:text-sm text-[#EDE6DF] leading-tight">
                  A Dance with Dragons
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 border-t border-white/15 flex items-center justify-between text-xs font-sans text-[#EDE6DF]">
            <span>Bookly</span>
            <span>Katalog &amp; Ulasan Pembaca</span>
          </div>
        </section>

        {/* RIGHT COLUMN: Form */}
        <section
          aria-label="Form Masuk"
          className="w-full lg:w-[42%] bg-white flex flex-col justify-between p-6 sm:p-10 lg:p-14 overflow-y-auto"
        >
          <div className="flex items-center justify-between pb-4">
            <button
              type="button"
              onClick={onNavigateToHome}
              className="flex items-center gap-2.5 group cursor-pointer"
            >
              <div className="w-9 h-9 rounded bg-[#FFEADD] flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                <BookMarked className="w-4 h-4 text-[#483E37]" />
              </div>
              <span className="font-serif text-[28px] leading-9 font-semibold tracking-[-0.7px] text-[#261910]">
                Bookly<span className="text-[#835418]">.</span>
              </span>
            </button>

            <button
              type="button"
              onClick={onNavigateToRegister}
              className="text-xs font-sans font-medium text-[#835418] hover:underline py-2 cursor-pointer"
            >
              Belum punya akun?
            </button>
          </div>

          <div className="py-4 my-auto max-w-[448px] w-full mx-auto">
            <div className="mb-8">
              <h1 className="font-serif font-medium text-3xl sm:text-[40px] leading-[48px] tracking-[-1px] text-[#261910] mb-2">
                Selamat Datang Kembali
              </h1>
              <p className="font-sans text-sm sm:text-base leading-[26px] text-[#424844]">
                Masuk untuk mengakses daftar bacaan, favorit, dan ulasan Anda.
              </p>
            </div>

            {successMessage && (
              <div className="mb-6 p-4 rounded bg-[#EAE2DC]/60 border border-[#483E37]/20 flex items-center gap-3">
                <Check className="w-5 h-5 text-[#483E37] flex-shrink-0" />
                <p className="font-sans text-sm font-medium text-[#483E37]">{successMessage}</p>
              </div>
            )}

            {errorMessage && (
              <div className="mb-5 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-xs font-sans">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-email"
                  className="font-sans font-medium text-xs sm:text-sm tracking-[0.28px] text-[#261910]"
                >
                  Email
                </label>
                <div className="relative rounded bg-[#FFF8F5] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] border border-[#C2C8C2]/50 focus-within:border-[#483E37] transition-colors">
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="nama@email.com"
                    className="w-full h-[50px] px-4 bg-transparent font-sans text-sm sm:text-base text-[#261910] placeholder-[#575049]/70 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="font-sans font-medium text-xs sm:text-sm tracking-[0.28px] text-[#261910]"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => setInfoModalKey('forgot')}
                    className="font-sans font-semibold text-xs tracking-[0.4px] underline text-[#835418] hover:text-[#261910] cursor-pointer"
                  >
                    Lupa Sandi?
                  </button>
                </div>
                <div className="relative rounded bg-[#FFF8F5] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] border border-[#C2C8C2]/50 focus-within:border-[#483E37] transition-colors flex items-center">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Masukkan kata sandi"
                    className="w-full h-[50px] pl-4 pr-11 bg-transparent font-sans text-sm sm:text-base text-[#261910] placeholder-[#575049]/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 p-2 text-[#575049] hover:text-[#261910] transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <input
                  id="rememberMe"
                  name="rememberMe"
                  type="checkbox"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-[#C2C8C2] text-[#483E37] focus:ring-[#483E37] cursor-pointer accent-[#483E37]"
                />
                <label
                  htmlFor="rememberMe"
                  className="font-sans text-xs sm:text-sm text-[#424844] cursor-pointer select-none"
                >
                  Biarkan sesi tetap masuk di perangkat ini
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 mt-1 bg-[#483E37] hover:bg-[#3D342E] active:scale-[0.99] text-white font-sans font-medium text-sm tracking-[0.35px] rounded shadow-[0px_4px_6px_-1px_rgba(0,0,0,0.1),0px_2px_4px_-2px_rgba(0,0,0,0.1)] flex items-center justify-center gap-2 transition-all disabled:opacity-70 cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Memverifikasi...
                  </span>
                ) : (
                  <>
                    <span>Masuk ke Bookly</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            <div className="relative flex items-center justify-center my-6">
              <div className="w-full h-[1px] bg-[#DFD5C7]" />
              <span className="relative px-4 bg-white font-serif italic text-xs sm:text-sm text-[#575049] whitespace-nowrap">
                atau masuk dengan
              </span>
              <div className="w-full h-[1px] bg-[#DFD5C7]" />
            </div>

            <GoogleAuthButton
              mode="signin"
              rememberMe={formData.rememberMe}
              onLoadingChange={setIsSubmitting}
              onError={(msg) => setErrorMessage(msg)}
              onSuccess={(res) => {
                setSuccessMessage(res.message || 'Berhasil masuk dengan Google.')
                if (onLoginSuccess) onLoginSuccess(res.user)
              }}
            />

            <div className="mt-6 text-center flex items-center justify-center gap-1.5 font-sans text-xs sm:text-sm text-[#424844]">
              <span>Belum memiliki akun?</span>
              <button
                type="button"
                onClick={onNavigateToRegister}
                className="font-medium text-[#835418] hover:underline inline-flex items-center gap-0.5 py-2 cursor-pointer"
              >
                Daftar sekarang
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#C2C8C2]/30 flex items-center justify-center gap-4 text-[11px] font-sans font-semibold tracking-[0.72px] text-[#575049] uppercase">
            <button
              type="button"
              onClick={() => setInfoModalKey('support')}
              className="hover:text-[#261910] transition-colors py-1 cursor-pointer"
            >
              Bantuan &amp; Kurasi
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setInfoModalKey('privacy')}
              className="hover:text-[#261910] transition-colors py-1 cursor-pointer"
            >
              Privasi &amp; Etika Baca
            </button>
          </div>
        </section>
      </div>

      {activeInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInfoModalKey(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-info-title"
            className="w-full max-w-md bg-[#FAF7F2] rounded-xl border border-[#DFD5C7] shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 id="login-info-title" className="font-serif text-xl font-medium text-[#261910]">
                {activeInfo.title}
              </h2>
              <button
                type="button"
                onClick={() => setInfoModalKey(null)}
                aria-label="Tutup dialog"
                className="p-2 text-[#575049] hover:text-[#261910] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-sans text-sm leading-relaxed text-[#424844] mb-5">
              {activeInfo.body}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInfoModalKey(null)}
                className="px-4 py-2 bg-[#483E37] hover:bg-[#3D342E] text-white font-sans text-xs font-medium rounded-lg cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
