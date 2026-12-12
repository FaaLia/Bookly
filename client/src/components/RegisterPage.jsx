import React, { useState, useEffect } from 'react'
import { BookMarked, Eye, EyeOff, ArrowRight, ArrowLeft, Check, Feather, X } from 'lucide-react'
import { authApi } from '../services/api'
import GoogleAuthButton from './GoogleAuthButton'

const INFO_TOPICS = {
  terms: {
    title: 'Ketentuan Layanan Bookly',
    body: 'Dengan mendaftar di Bookly, Anda dapat menyimpan buku ke daftar bacaan, menandai buku favorit, dan menulis ulasan jujur. Hindari spam serta konten yang melanggar hak cipta atau merugikan pembaca lain.',
  },
  privacy: {
    title: 'Kebijakan Privasi',
    body: 'Data akun Anda (nama, email, serta ulasan) disimpan secara aman di database Bookly. Nama Anda ditampilkan bersama ulasan yang Anda publikasikan.',
  },
  support: {
    title: 'Bantuan & Kurasi Bookly',
    body: 'Bookly mengelola katalog buku berbahasa Indonesia dan terjemahan dengan data yang tersimpan di database PostgreSQL serta integrasi Google Books API.',
  },
}

export default function RegisterPage({ onNavigateToLogin, onNavigateToHome, onRegisterSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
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

  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: '', color: 'bg-transparent' }
    let score = 0
    if (pass.length >= 6) score += 1
    if (pass.length >= 8 && /[A-Z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass)) score += 1
    if (/[^A-Za-z0-9]/.test(pass)) score += 1

    if (score <= 1) return { score: 1, label: 'Kekuatan: Cukup', color: 'bg-amber-600' }
    if (score === 2) return { score: 2, label: 'Kekuatan: Sedang', color: 'bg-amber-500' }
    if (score === 3) return { score: 3, label: 'Kekuatan: Bagus', color: 'bg-[#68574B]' }
    return { score: 4, label: 'Kekuatan: Kuat', color: 'bg-[#483E37]' }
  }

  const strength = getPasswordStrength(formData.password)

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

    if (!formData.name.trim()) {
      setErrorMessage('Mohon isi nama lengkap Anda.')
      return
    }

    if (!formData.email.trim()) {
      setErrorMessage('Mohon cantumkan alamat email Anda.')
      return
    }

    if (formData.password.length < 6) {
      setErrorMessage('Kata sandi harus memiliki minimal 6 karakter.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.')
      return
    }

    if (!formData.agreeTerms) {
      setErrorMessage('Anda perlu menyetujui Ketentuan Layanan untuk melanjutkan.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')
    try {
      const res = await authApi.register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      })
      setSuccessMessage(res.message || `Selamat datang di Bookly, ${formData.name.trim()}!`)
      if (onRegisterSuccess) {
        onRegisterSuccess(res.user)
      }
    } catch (err) {
      setErrorMessage(err.message || 'Gagal mendaftar. Pastikan email belum terdaftar.')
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
              Akun Pembaca
            </span>
          </div>

          <div className="relative z-10 my-auto py-10 lg:py-16 max-w-[576px]">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-8 h-[1px] bg-[#FABA75]/70" />
              <span className="font-sans font-semibold text-xs leading-4 tracking-[1.2px] uppercase text-[#FABA75]">
                Babak Pembuka
              </span>
            </div>

            <blockquote className="font-serif italic font-normal text-3xl sm:text-4xl lg:text-[44px] lg:leading-[54px] tracking-tight text-[#FFF8F5] mb-8">
              "Sebuah buku adalah pintu gerbang menuju semesta baru yang menunggumu untuk dijelajahi. Buka lembaran pertamamu di sini."
            </blockquote>

            <div className="flex items-center gap-4">
              <div className="w-8 h-8 rounded-xl bg-[#FFDCBC]/20 flex items-center justify-center flex-shrink-0">
                <Feather className="w-4 h-4 text-[#FFDCBC]" />
              </div>
              <div className="flex flex-col">
                <cite className="font-serif not-italic font-medium text-lg sm:text-xl text-white leading-snug">
                  Carlos Ruiz Zafon
                </cite>
                <span className="font-sans text-xs sm:text-sm text-[#EDE6DF] leading-tight">
                  Penulis &amp; Pengulas Sastra
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs font-sans text-[#EDE6DF]">
            <span>Daftar bacaan pribadi</span>
            <span>•</span>
            <span>Simpan buku favorit</span>
            <span>•</span>
            <span>Ulasan pembaca</span>
          </div>
        </section>

        {/* RIGHT COLUMN: Form */}
        <section
          aria-label="Form Pendaftaran"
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
              onClick={onNavigateToLogin}
              className="text-xs font-sans font-medium text-[#835418] hover:underline py-2 cursor-pointer"
            >
              Sudah punya akun?
            </button>
          </div>

          <div className="py-4 my-auto max-w-[448px] w-full mx-auto">
            <div className="mb-6">
              <h1 className="font-serif font-medium text-3xl sm:text-[38px] leading-[44px] tracking-[-1px] text-[#261910] mb-2">
                Ciptakan Akun Baru
              </h1>
              <p className="font-sans text-sm sm:text-[15px] leading-relaxed text-[#424844]">
                Buat akun untuk mencatat buku yang sedang dibaca, menandai favorit, dan menulis ulasan.
              </p>
            </div>

            {successMessage && (
              <div className="mb-6 p-4 rounded bg-[#EAE2DC]/60 border border-[#483E37]/20 flex items-start gap-3">
                <Check className="w-5 h-5 text-[#483E37] mt-0.5 flex-shrink-0" />
                <p className="font-sans text-sm font-medium text-[#483E37]">{successMessage}</p>
              </div>
            )}

            {errorMessage && (
              <div className="mb-5 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-xs font-sans">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-name"
                  className="font-sans font-medium text-xs sm:text-sm tracking-[0.28px] text-[#261910]"
                >
                  Nama Lengkap
                </label>
                <div className="relative rounded bg-[#FFF8F5] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] border border-[#C2C8C2]/50 focus-within:border-[#483E37] transition-colors">
                  <input
                    id="register-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Nama lengkap Anda"
                    className="w-full h-[46px] px-4 bg-transparent font-sans text-sm sm:text-base text-[#261910] placeholder-[#575049]/70 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-email"
                  className="font-sans font-medium text-xs sm:text-sm tracking-[0.28px] text-[#261910]"
                >
                  Email
                </label>
                <div className="relative rounded bg-[#FFF8F5] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] border border-[#C2C8C2]/50 focus-within:border-[#483E37] transition-colors">
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="nama@email.com"
                    className="w-full h-[46px] px-4 bg-transparent font-sans text-sm sm:text-base text-[#261910] placeholder-[#575049]/70 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-password"
                  className="font-sans font-medium text-xs sm:text-sm tracking-[0.28px] text-[#261910]"
                >
                  Kata Sandi
                </label>
                <div className="relative rounded bg-[#FFF8F5] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] border border-[#C2C8C2]/50 focus-within:border-[#483E37] transition-colors flex items-center">
                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Minimal 6 karakter"
                    className="w-full h-[46px] pl-4 pr-11 bg-transparent font-sans text-sm sm:text-base text-[#261910] placeholder-[#575049]/70 focus:outline-none"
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

                {formData.password && (
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-[#EBE8E2] rounded-full overflow-hidden flex gap-0.5">
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 1 ? strength.color : 'bg-transparent'}`} />
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 2 ? strength.color : 'bg-transparent'}`} />
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 3 ? strength.color : 'bg-transparent'}`} />
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 4 ? strength.color : 'bg-transparent'}`} />
                    </div>
                    <span className="font-sans text-[11px] text-[#575049]">{strength.label}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-confirm-password"
                  className="font-sans font-medium text-xs sm:text-sm tracking-[0.28px] text-[#261910]"
                >
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative rounded bg-[#FFF8F5] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] border border-[#C2C8C2]/50 focus-within:border-[#483E37] transition-colors flex items-center">
                  <input
                    id="register-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Ulangi kata sandi Anda"
                    className="w-full h-[46px] pl-4 pr-11 bg-transparent font-sans text-sm sm:text-base text-[#261910] placeholder-[#575049]/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2 p-2 text-[#575049] hover:text-[#261910] transition-colors cursor-pointer"
                    aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Lihat konfirmasi kata sandi'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <input
                  id="agreeTerms"
                  name="agreeTerms"
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={handleChange}
                  className="w-4 h-4 mt-0.5 rounded border-[#C2C8C2] text-[#483E37] focus:ring-[#483E37] cursor-pointer accent-[#483E37]"
                />
                <span className="font-sans text-xs sm:text-sm text-[#424844] leading-snug">
                  <label htmlFor="agreeTerms" className="cursor-pointer select-none">
                    Saya menyetujui{' '}
                  </label>
                  <button
                    type="button"
                    onClick={() => setInfoModalKey('terms')}
                    className="underline text-[#835418] hover:text-[#261910] cursor-pointer"
                  >
                    Ketentuan Layanan
                  </button>{' '}
                  dan{' '}
                  <button
                    type="button"
                    onClick={() => setInfoModalKey('privacy')}
                    className="underline text-[#835418] hover:text-[#261910] cursor-pointer"
                  >
                    Kebijakan Privasi
                  </button>{' '}
                  Bookly.
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 mt-2 bg-[#483E37] hover:bg-[#3D342E] active:scale-[0.99] text-white font-sans font-medium text-sm tracking-[0.35px] rounded shadow-[0px_4px_6px_-1px_rgba(0,0,0,0.1),0px_2px_4px_-2px_rgba(0,0,0,0.1)] flex items-center justify-center gap-2 transition-all disabled:opacity-70 cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Membuat Akun...
                  </span>
                ) : (
                  <>
                    <span>Daftar ke Bookly</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            <div className="relative flex items-center justify-center my-5">
              <div className="w-full h-[1px] bg-[#DFD5C7]" />
              <span className="relative px-4 bg-white font-serif italic text-xs sm:text-sm text-[#575049] whitespace-nowrap">
                atau daftar dengan
              </span>
              <div className="w-full h-[1px] bg-[#DFD5C7]" />
            </div>

            <GoogleAuthButton
              mode="signup"
              rememberMe={true}
              onLoadingChange={setIsSubmitting}
              onError={(msg) => setErrorMessage(msg)}
              onSuccess={(res) => {
                setSuccessMessage(res.message || 'Berhasil mendaftar dengan Google.')
                if (onRegisterSuccess) onRegisterSuccess(res.user)
              }}
            />

            <div className="mt-5 text-center flex items-center justify-center gap-1.5 font-sans text-xs sm:text-sm text-[#424844]">
              <span>Sudah memiliki akun Bookly?</span>
              <button
                type="button"
                onClick={onNavigateToLogin}
                className="font-medium text-[#835418] hover:underline inline-flex items-center gap-0.5 py-2 cursor-pointer"
              >
                Masuk ke Akun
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
            aria-labelledby="register-info-title"
            className="w-full max-w-md bg-[#FAF7F2] rounded-xl border border-[#DFD5C7] shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 id="register-info-title" className="font-serif text-xl font-medium text-[#261910]">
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
