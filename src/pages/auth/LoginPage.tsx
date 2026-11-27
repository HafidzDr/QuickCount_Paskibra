import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { AuthCarousel } from '../../components/auth/AuthCarousel';
import { AlertCircle } from 'lucide-react';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            ux_mode?: 'popup' | 'redirect';
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              width?: number | string;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '887049717847-l4isvq48ua9503s30va24n1085596i1p.apps.googleusercontent.com';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, currentUser } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const googleBtnRef = useRef<HTMLDivElement>(null);

  const rawRedirect = searchParams.get('redirect') || '/app';
  const redirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.includes(':')
      ? rawRedirect
      : '/app';

  useEffect(() => {
    if (currentUser) {
      navigate(currentUser.role === 'ADMIN' ? '/admin' : redirect, { replace: true });
    }
  }, [currentUser, navigate, redirect]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCredentialResponse = useCallback(
    async (response: { credential?: string }) => {
      if (!response.credential) {
        setErrorMessage('Login Google dibatalkan atau kredensial tidak tersedia.');
        return;
      }
      try {
        setIsSubmitting(true);
        setErrorMessage(null);
        const user = await loginWithGoogle(response.credential);
        navigate(user.role === 'ADMIN' ? '/admin' : redirect, { replace: true });
      } catch (err: unknown) {
        setErrorMessage(err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.');
      } finally {
        setIsSubmitting(false);
      }
    },
    [loginWithGoogle, navigate, redirect]
  );

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const initGsi = () => {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      if (!gsi || !googleBtnRef.current) {
        timer = window.setTimeout(initGsi, 150);
        return;
      }
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        ux_mode: 'popup',
      });
      googleBtnRef.current.innerHTML = '';
      gsi.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: googleBtnRef.current.offsetWidth || 360,
        locale: 'id',
      });
      setGsiReady(true);
    };

    initGsi();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [handleCredentialResponse]);

  return (
    <div className="auth-split-layout">
      {/* Kolom Kiri: Visual Carousel (54% di Desktop) */}
      <div className="auth-carousel-column">
        <AuthCarousel />
      </div>

      {/* Kolom Kanan: Form Login Bersih & Terpusat (46% di Desktop) */}
      <div className="auth-form-column">
        <div className="auth-form-card">
          {/* Logo Resmi QuickCount Paskib dari src/assets */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', minWidth: 0 }}>
            <Link to="/" aria-label="QuickCount Paskib">
              <BrandLogo variant="light" height={42} />
            </Link>
          </div>

          {/* Heading Bersih, Tegas, dan Responsif */}
          <div>
            <h1 className="auth-title">
              Selamat Datang Kembali
            </h1>
            <p className="auth-desc">
              Masuk untuk melihat perlombaan dan klasemen QuickCount Paskib.
            </p>
          </div>

          {/* Konteks redirect aman jika ada */}
          {rawRedirect.startsWith('/app/vote') && (
            <div
              className="alert-box alert-warning"
              style={{
                padding: '0.625rem 0.875rem',
                margin: 0,
                fontSize: '0.75rem',
                borderRadius: 'var(--radius-xs)',
              }}
            >
              <AlertCircle size={15} className="flex-shrink-0" />
              <span>
                Konteks dukungan Anda telah disimpan dan akan dibuka otomatis setelah masuk.
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              className="alert-box alert-error"
              style={{
                padding: '0.625rem 0.875rem',
                margin: 0,
                fontSize: '0.75rem',
                borderRadius: 'var(--radius-xs)',
              }}
            >
              <AlertCircle size={15} className="flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', width: '100%' }}>
            <div
              ref={googleBtnRef}
              aria-busy={isSubmitting || !gsiReady}
              style={{
                width: '100%',
                minHeight: '44px',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                opacity: isSubmitting ? 0.6 : 1,
                pointerEvents: isSubmitting ? 'none' : 'auto',
              }}
            />
            {!gsiReady && (
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                Memuat layanan Masuk dengan Google...
              </div>
            )}
            {isSubmitting && (
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                Memverifikasi akun Google Anda...
              </div>
            )}
          </div>

          <div
            style={{
              fontSize: '0.75rem',
              color: 'var(--color-text-muted)',
              lineHeight: 1.5,
              borderTop: '1px solid var(--color-border-subtle, #e5e7eb)',
              paddingTop: '1rem',
            }}
          >
            Konversi suara tetap: <strong>Rp1.000 = 1 Suara Sah</strong>. Saldo dompet bersifat non-refundable dan hanya dapat disalurkan untuk mendukung tim kontingen.
          </div>
        </div>
      </div>
    </div>
  );
};
