"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { NeftisMascot } from "@/components/neftis-mascot";

type AuthFormProps = {
  mode: "login" | "register";
};

type SocialProvider = "google" | "github";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

function passwordIssue(value: string) {
  if (value.length < 12) return "Gunakan minimal 12 karakter.";
  if (!/[A-Z]/.test(value)) return "Tambahkan setidaknya satu huruf kapital.";
  if (!/[a-z]/.test(value)) return "Tambahkan setidaknya satu huruf kecil.";
  if (!/[0-9]/.test(value)) return "Tambahkan setidaknya satu angka.";
  if (!/[^A-Za-z0-9\s]/.test(value)) return "Tambahkan setidaknya satu simbol.";
  if (value.length > 128) return "Kata sandi maksimal 128 karakter.";
  return "";
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M21.35 12.23c0-.72-.06-1.42-.18-2.1H12v3.98h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.27Z" />
      <path fill="#34A853" d="M12 21.6c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.93-3.31.93-2.55 0-4.72-1.72-5.5-4.04H3.25v2.53A9.74 9.74 0 0 0 12 21.6Z" />
      <path fill="#FBBC05" d="M6.5 13.68a5.86 5.86 0 0 1 0-3.73V7.42H3.25a9.72 9.72 0 0 0 0 8.79l3.25-2.53Z" />
      <path fill="#EA4335" d="M12 5.9c1.43 0 2.72.49 3.74 1.48l2.8-2.8C16.83 2.98 14.62 2 12 2a9.74 9.74 0 0 0-8.75 5.42L6.5 9.95C7.28 7.62 9.45 5.9 12 5.9Z" />
    </svg>
  );
}

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.68-3.76-1.32-3.76-1.32-.5-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.59 1.21 3.22.93.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.51 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.28-2.62 5.23-5.11 5.5.4.35.75 1.02.75 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}

type EmailOtpResult = { data?: { session?: unknown }; error?: { message?: string; code?: string } | null };
const neonEmailOtp = (authClient as unknown as {
  emailOtp: {
    sendVerificationOtp(input: { email: string; type: "email-verification" }): Promise<EmailOtpResult>;
    verifyEmail(input: { email: string; otp: string }): Promise<EmailOtpResult>;
  };
}).emailOtp;

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [verificationStep, setVerificationStep] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [resendPending, setResendPending] = useState(false);
  const captchaContainer = useRef<HTMLDivElement>(null);
  const captchaWidget = useRef<string | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const isRegister = mode === "register";
  function getSafeReturnTo() {
    if (typeof window === "undefined" || isRegister) return "/dashboard";
    const requested = new URLSearchParams(window.location.search).get("next");
    return requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : "/dashboard";
  }

  useEffect(() => {
    if (!turnstileSiteKey || !captchaContainer.current) return;
    let cancelled = false;
    const render = () => {
      if (cancelled || !window.turnstile || !captchaContainer.current || captchaWidget.current) return;
      captchaWidget.current = window.turnstile.render(captchaContainer.current, {
        sitekey: turnstileSiteKey,
        callback: (token: string) => setCaptchaToken(token),
        "expired-callback": () => setCaptchaToken(""),
        "error-callback": () => setCaptchaToken(""),
      });
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-neftis-turnstile]');
    if (window.turnstile) render();
    else if (existing) existing.addEventListener("load", render, { once: true });
    else {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.neftisTurnstile = "true";
      script.addEventListener("load", render, { once: true });
      document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
      if (captchaWidget.current) window.turnstile?.remove(captchaWidget.current);
      captchaWidget.current = null;
    };
  }, [turnstileSiteKey]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");
    if (isRegister) {
      const issue = passwordIssue(password);
      if (issue) { setError(issue); return; }
      if (password !== confirmPassword) { setError("Konfirmasi password belum sama."); return; }
    }
    if (turnstileSiteKey && !captchaToken) { setError("Selesaikan verifikasi keamanan terlebih dahulu."); return; }
    setPending(true);

    try {
      const fetchOptions = captchaToken ? { headers: { "x-captcha-response": captchaToken } } : undefined;
      const result = isRegister
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL: "/dashboard", fetchOptions })
        : await authClient.signIn.email({ email: email.trim(), password, fetchOptions });

      if (result.error) {
        const authError = result.error;
        if (!isRegister && (authError.code === "EMAIL_NOT_VERIFIED" || /email.*not verified/i.test(authError.message || ""))) {
          const otpResult = await neonEmailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" });
          if (otpResult.error) {
            setError(otpResult.error.message || "Kode verifikasi belum bisa dikirim. Coba lagi sebentar.");
          } else {
            setVerificationStep(true);
            setSuccessMessage("Email ini belum diverifikasi. Kode baru sudah diminta; periksa Inbox dan Spam.");
          }
          return;
        }
        setError(authError.message || "Autentikasi gagal. Periksa email dan kata sandi, lalu coba lagi.");
        setCaptchaToken("");
        if (captchaWidget.current) window.turnstile?.reset(captchaWidget.current);
        return;
      }

      if (isRegister) {
        setVerificationStep(true);
        setConfirmPassword("");
        setCaptchaToken("");
        if (captchaWidget.current) window.turnstile?.reset(captchaWidget.current);

        const otpResult = await neonEmailOtp.sendVerificationOtp({
          email: email.trim(),
          type: "email-verification",
        });
        if (otpResult.error) {
          setError(otpResult.error.message || "Akun dibuat, tetapi kode belum terkirim. Gunakan kirim ulang.");
        } else {
          setSuccessMessage("Kode verifikasi sudah dikirim. Periksa Inbox, Spam, dan Promosi.");
        }
        return;
      }

      router.replace(getSafeReturnTo());
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung sekarang. Silakan coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function verifyEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");
    if (!/^[0-9]{6}$/.test(verificationCode.trim())) {
      setError("Masukkan kode verifikasi 6 angka.");
      return;
    }
    setPending(true);
    try {
      const result = await neonEmailOtp.verifyEmail({
        email: email.trim(),
        otp: verificationCode.trim(),
      });
      if (result.error) {
        setError(result.error.message || "Kode tidak cocok atau sudah kedaluwarsa. Minta kode baru lalu coba lagi.");
        return;
      }
      const currentSession = await authClient.getSession();
      if (!currentSession.data?.session && password) {
        const signInResult = await authClient.signIn.email({ email: email.trim(), password });
        if (signInResult.error) {
          setError("Email sudah terverifikasi. Silakan masuk dengan kata sandimu.");
          setVerificationStep(false);
          setVerificationCode("");
          setPassword("");
          return;
        }
      }
      setVerificationStep(false);
      setVerificationCode("");
      setPassword("");
      setSuccessMessage("Email terverifikasi. Selamat datang di Neftis.");
      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Verifikasi belum berhasil. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function resendVerification() {
    setError("");
    setSuccessMessage("");
    setResendPending(true);
    try {
      const result = await neonEmailOtp.sendVerificationOtp({
        email: email.trim(),
        type: "email-verification",
      });
      if (result.error) {
        setError(result.error.message || "Kode baru belum bisa dikirim. Tunggu sebentar lalu coba lagi.");
      } else {
        setSuccessMessage("Permintaan kode baru berhasil dikirim. Periksa Inbox, Spam, dan Promosi.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Kode belum bisa dikirim. Coba lagi nanti.");
    } finally {
      setResendPending(false);
    }
  }

  async function signInWith(provider: SocialProvider) {
    setError("");
    setPending(true);

    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: getSafeReturnTo(),
      });

      if (result.error) {
        setError(result.error.message || `${provider === "google" ? "Google" : "GitHub"} sign-in could not be started.`);
        setPending(false);
      }
    } catch {
      setError(`${provider === "google" ? "Google" : "GitHub"} sign-in could not be started. Please try again.`);
      setPending(false);
    }
  }

  return (
    <main className="auth-page auth-page-v2">
      <div className="auth-atmosphere" aria-hidden="true">
        <span />
        <span />
      </div>

      <header className="auth-header">
        <Link className="auth-brand" href="/" aria-label="Neftis home">
          <span className="auth-brand-mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 31V9l22 22V9" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="31" cy="9" r="3" fill="var(--accent)"/></svg></span>
          <span>NEFTIS</span>
        </Link>
        <Link className="auth-home-link" href="/">Kembali ke beranda <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="auth-layout" aria-labelledby="auth-title">
        <aside className="auth-story">
          <div className="auth-story-top">
            <span className="auth-story-label"><i /> NEFTIS / RUANG BERSAMA</span>
            <span className="auth-story-index">N° 001</span>
          </div>

          <div className="auth-art" aria-hidden="true">
            <div className="auth-art-grid" />
            <div className="auth-art-orbit auth-art-orbit-a" />
            <div className="auth-art-orbit auth-art-orbit-b" />
            <div className="auth-art-orbit auth-art-orbit-c" />
            <div className="auth-art-core"><span>N</span></div>
            <span className="auth-art-caption auth-art-caption-a">RUANG UNTUK IDE</span>
            <span className="auth-art-caption auth-art-caption-b">01 / 03</span>
          </div>

          <div className="auth-story-copy">
            <span className="section-kicker">TEMPAT UNTUK BERTANYA</span>
            <h2>Duduk dulu.<br /><em>Mulai dari sini.</em></h2>
            <p>AI, alat, catatan, dan orang-orang yang mau berbagi pikiran.</p>
          </div>

          <div className="auth-story-foot">
            <span>TANYA · COBA · BERBAGI</span>
            <span>NEFTIS / 001</span>
          </div>
        </aside>

        <div className="auth-panel">
          <div className="auth-panel-heading">
            <span className="section-kicker">{isRegister ? "BUAT AKUN" : "MASUK KE NEFTIS"}</span>
            <span className="auth-index">{isRegister ? "02 — 02" : "01 — 02"}</span>
          </div>

          <div className="auth-heading-copy">
            <h1 id="auth-title">{isRegister ? "Buat akun Neftis." : "Selamat datang kembali."}</h1>
            <p>{isRegister ? "Satu akun untuk menyimpan percakapan dan mengatur ruangmu." : "Masuk untuk melanjutkan dari tempat terakhir."}</p>
          </div>

          <div className="auth-social-stack">
            <button className="auth-social-button auth-provider-button" type="button" onClick={() => signInWith("google")} disabled={pending}>
              <span className="auth-provider-icon"><GoogleMark /></span>
              <span>Lanjutkan dengan Google</span>
              <span className="auth-provider-arrow" aria-hidden="true">↗</span>
            </button>
            <button className="auth-social-button auth-provider-button" type="button" onClick={() => signInWith("github")} disabled={pending}>
              <span className="auth-provider-icon auth-provider-github"><GithubMark /></span>
              <span>Lanjutkan dengan GitHub</span>
              <span className="auth-provider-arrow" aria-hidden="true">↗</span>
            </button>
          </div>

          <div className="auth-divider"><span>ATAU LANJUTKAN DENGAN EMAIL</span></div>

          {verificationStep ? (
            <form className="auth-fields auth-fields-v2 auth-verification-form" onSubmit={verifyEmail}>
              <label>
                <span>Kode verifikasi</span>
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="Masukkan 6 angka"
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                  required
                />
              </label>
              <p className="auth-verification-note">Kode dikirim ke <strong>{email}</strong>. Jika belum terlihat, periksa Spam atau Promosi.</p>
              {error && <p className="auth-error" role="alert">{error}</p>}
              {successMessage && <p className="auth-success" role="status">{successMessage}</p>}
              <button className="auth-submit auth-submit-v2" type="submit" disabled={pending}>
                <span>{pending ? "Memeriksa kode…" : "Verifikasi email"}</span><span aria-hidden="true">↗</span>
              </button>
              <button className="auth-resend-button" type="button" onClick={resendVerification} disabled={resendPending || pending}>
                {resendPending ? "Mengirim kode…" : "Kirim ulang kode"}
              </button>
            </form>
          ) : (
          <form className="auth-fields auth-fields-v2" onSubmit={submit}>
            {isRegister && (
              <label>
                <span>Nama</span>
                <input
                  autoComplete="name"
                  placeholder="Nama yang ingin ditampilkan"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  required
                />
              </label>
            )}
            <label>
              <span>Alamat email</span>
              <input
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={320}
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              <span>Kata sandi</span>
              <span className="auth-password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder={isRegister ? "Minimal 12 karakter" : "Kata sandi kamu"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={isRegister ? 12 : 1}
                  maxLength={128}
                  required
                />
                <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
                  {showPassword ? "Sembunyikan" : "Tampilkan"}
                </button>
              </span>
            </label>

            {isRegister && (
              <label>
                <span>Konfirmasi kata sandi</span>
                <span className="auth-password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    maxLength={128}
                    required
                  />
                </span>
              </label>
            )}
            {isRegister && <ul className="auth-password-checks" aria-label="Persyaratan kata sandi">
              {[
                ["Minimal 12 karakter", password.length >= 12],
                ["Huruf kapital", /[A-Z]/.test(password)],
                ["Huruf kecil", /[a-z]/.test(password)],
                ["Angka", /[0-9]/.test(password)],
                ["Simbol", /[^A-Za-z0-9\s]/.test(password)],
              ].map(([label, valid]) => <li key={label as string} className={valid ? "is-valid" : ""}><span>{valid ? "✓" : "○"}</span>{label}</li>)}
            </ul>}
            {turnstileSiteKey && <div className="auth-turnstile" ref={captchaContainer} />}
            {error && <p className="auth-error" role="alert">{error}</p>}
            {successMessage && <p className="auth-success" role="status">{successMessage}</p>}

            <button className="auth-submit auth-submit-v2" type="submit" disabled={pending}>
              <span>{pending ? "Tunggu sebentar…" : isRegister ? "Buat akun" : "Masuk"}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>
          )}

          <p className="auth-switch">
            {isRegister ? "Sudah punya akun?" : "Belum punya akun Neftis?"}{" "}
            <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Masuk" : "Buat akun"}</Link>
          </p>

          <p className="auth-legal">Dengan melanjutkan, kamu setuju menggunakan Neftis secara bertanggung jawab.</p>
        </div>
      </section>

      <NeftisMascot pose={isRegister ? "shy" : "wave"} className="auth-neftis-mascot" />
      <footer className="auth-footer auth-footer-v2">
        <span>AKUN NEFTIS</span>
        <span>NEFTIS / RUANG BERSAMA</span>
      </footer>
    </main>
  );
}
