import React, { useEffect, useRef, useState } from 'react'
import { authApi } from '../services/api'

export default function GoogleAuthButton({
  mode = 'signin',
  rememberMe = true,
  onSuccess,
  onError,
  onLoadingChange,
}) {
  const buttonContainerRef = useRef(null)
  const latestPropsRef = useRef({ rememberMe, onSuccess, onError, onLoadingChange })
  latestPropsRef.current = { rememberMe, onSuccess, onError, onLoadingChange }

  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'unavailable'

  useEffect(() => {
    let active = true
    let pollTimer = null
    let attempts = 0

    const initGoogle = async () => {
      try {
        let clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
        if (!clientId) {
          const cfg = await authApi.getConfig()
          clientId = cfg?.googleClientId || ''
        }

        if (!active) return
        if (!clientId) {
          setStatus('unavailable')
          return
        }

        const renderWhenReady = () => {
          if (!active) return
          if (window.google?.accounts?.id && buttonContainerRef.current) {
            window.google.accounts.id.initialize({
              client_id: clientId,
              callback: async (response) => {
                if (!response?.credential) {
                  latestPropsRef.current.onError?.('Token Google tidak diterima. Silakan coba lagi.')
                  return
                }
                latestPropsRef.current.onLoadingChange?.(true)
                try {
                  const res = await authApi.googleLogin(
                    response.credential,
                    latestPropsRef.current.rememberMe
                  )
                  latestPropsRef.current.onSuccess?.(res)
                } catch (err) {
                  latestPropsRef.current.onError?.(
                    err.message || 'Gagal masuk menggunakan akun Google.'
                  )
                } finally {
                  latestPropsRef.current.onLoadingChange?.(false)
                }
              },
            })

            buttonContainerRef.current.innerHTML = ''
            const width = Math.min(360, buttonContainerRef.current.offsetWidth || 320)
            window.google.accounts.id.renderButton(buttonContainerRef.current, {
              type: 'standard',
              theme: 'outline',
              size: 'large',
              text: mode === 'signup' ? 'signup_with' : 'signin_with',
              shape: 'rectangular',
              width,
              locale: 'id',
            })
            setStatus('ready')
            return
          }

          attempts += 1
          if (attempts < 40) {
            pollTimer = setTimeout(renderWhenReady, 150)
          } else {
            setStatus('unavailable')
          }
        }

        renderWhenReady()
      } catch {
        if (active) setStatus('unavailable')
      }
    }

    initGoogle()

    return () => {
      active = false
      if (pollTimer) clearTimeout(pollTimer)
    }
  }, [mode])

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div
        ref={buttonContainerRef}
        className={`w-full max-w-[360px] flex justify-center min-h-[44px] ${
          status === 'loading' ? 'opacity-60' : ''
        }`}
      />
      {status === 'loading' && (
        <span className="font-sans text-xs text-[#575049]">
          Menyiapkan autentikasi Google...
        </span>
      )}
      {status === 'unavailable' && (
        <p className="font-sans text-xs text-[#575049] text-center max-w-sm">
          Layanan masuk Google sedang tidak tersedia atau diblokir oleh peramban. Gunakan email dan kata sandi untuk masuk.
        </p>
      )}
    </div>
  )
}
