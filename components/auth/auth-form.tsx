"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { nextFromLocation } from "@/lib/auth/next-path";
import { authClient } from "@/lib/auth/client";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Logo } from "@/components/chat/icons";


const authId: Record<string, string> = {
  'Create your space.':'Buat ruang kerjamu.','Welcome back.':'Selamat datang kembali.','One account for your conversations and AI workspace.':'Satu akun untuk percakapan dan ruang kerja AI Neftis.','Sign in to continue to your private Neftis workspace.':'Masuk untuk melanjutkan ke ruang kerja Neftis milikmu.','OR WITH EMAIL':'ATAU DENGAN EMAIL','Display name':'Nama tampilan','Email address':'Alamat email','Password':'Kata sandi','Please wait…':'Tunggu sebentar…','Create account':'Buat akun','Sign in':'Masuk','Check your email':'Periksa email kamu','Enter the 6-digit verification code sent to ':'Masukkan kode verifikasi 6 digit yang dikirim ke ','Email verification code':'Kode verifikasi email','Verifying…':'Memverifikasi…','Verify email':'Verifikasi email','Resend code':'Kirim ulang kode','Already have an account?':'Sudah punya akun?','New to Neftis?':'Baru di Neftis?','Create an account':'Buat akun','PRIVATE BY DEFAULT':'PRIVAT SEJAK AWAL','NEFTIS / ACCOUNT':'NEFTIS / AKUN','Neftis home':'Beranda Neftis','System language':'Bahasa sistem','Follow device':'Ikuti perangkat','Indonesia':'Indonesia','English':'Inggris','Language':'Bahasa','A workspace for your AI work.':'Ruang kerja untuk semua aktivitas AI-mu.','Your models. Your tools. Your conversations.':'Modelmu. Koneksimu. Percakapanmu.','CHAT':'OBROLAN','MODELS':'MODEL','CONNECTORS':'KONEKTOR','AI workspace':'Ruang kerja AI','Model Library':'Pustaka model','Connected services':'Layanan terhubung','PERSONAL AI WORKSPACE':'RUANG KERJA AI PRIBADI','Conversations and ongoing work':'Percakapan dan pekerjaan yang berlanjut','YOUR WORKSPACE, YOUR SETUP':'RUANG KERJAMU, PENGATURANMU',
  'Email or password is incorrect. Try again, or use Google/GitHub if that is how you signed up.':'Email atau kata sandi salah. Coba lagi, atau gunakan Google/GitHub jika kamu mendaftar lewat sana.',
  'If this email can be used, check your inbox for a verification code. Otherwise, sign in or reset your password.':'Jika email ini bisa digunakan, cek kotak masuk untuk kode verifikasi. Jika sudah terdaftar, silakan masuk atau atur ulang kata sandi.',
  'Too many attempts. Wait a moment and try again.':'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  'Unable to connect right now. Please try again.':'Tidak bisa terhubung saat ini. Coba lagi sebentar lagi.',
  'Verification failed. Check the code and try again.':'Verifikasi gagal. Periksa kode lalu coba lagi.',
  'Could not resend the verification code.':'Tidak bisa mengirim ulang kode verifikasi.',
  'If this email is registered, a new code is on its way.':'Jika email ini terdaftar, kode baru sedang dikirim.',
  'Resend in':'Kirim ulang dalam',
  'Sign-in could not be started. Please try again.':'Proses masuk tidak bisa dimulai. Coba lagi.',
};
function authText(locale: 'id' | 'en', value: string) {
  if (locale === 'id') return authId[value] ?? value;
  return Object.entries(authId).find(([, indonesian]) => indonesian === value)?.[0] ?? value;
}

function authFailureText(locale: 'id' | 'en', mode: 'login' | 'register', raw: string): string {
  if (/too many|rate limit|429/i.test(raw)) return authText(locale, 'Too many attempts. Wait a moment and try again.');
  if (mode === 'register') {
    return authText(locale, 'If this email can be used, check your inbox for a verification code. Otherwise, sign in or reset your password.');
  }
  return authText(locale, 'Email or password is incorrect. Try again, or use Google/GitHub if that is how you signed up.');
}

type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const { locale, preference, setPreference } = useLocale();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [awaitingVerification, setAwaitingVerification] = useState(false);
  const [resendWait, setResendWait] = useState(0);

  const isRegister = mode === "register";

  useEffect(() => {
    if (resendWait <= 0) return;
    const timer = window.setTimeout(() => setResendWait((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendWait]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const result = isRegister
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL: nextFromLocation() })
        : await authClient.signIn.email({ email: email.trim(), password });

      if (result.error) {
        const message = result.error.message || "";
        if (!isRegister && /email.*verif|verif.*email/i.test(message)) {
          setAwaitingVerification(true);
          setError("Enter the verification code sent to your email.");
        } else {
          setError(authFailureText(locale, mode, message));
        }
        return;
      }

      if (isRegister) {
        setAwaitingVerification(true);
        return;
      }
      router.replace(nextFromLocation());
      router.refresh();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setError(raw ? authFailureText(locale, mode, raw) : authText(locale, 'Unable to connect right now. Please try again.'));
    } finally {
      setPending(false);
    }
  }

  async function verifyEmail() {
    setError(""); setPending(true);
    try {
      const result = await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: verificationCode.trim() });
      if (result.error) {
        const raw = result.error.message || "";
        setError(/too many|rate limit|429/i.test(raw)
          ? authText(locale, 'Too many attempts. Wait a moment and try again.')
          : authText(locale, 'Verification failed. Check the code and try again.'));
        return;
      }
      router.replace(nextFromLocation()); router.refresh();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setError(/too many|rate limit|429/i.test(raw)
        ? authText(locale, 'Too many attempts. Wait a moment and try again.')
        : authText(locale, 'Verification failed. Check the code and try again.'));
    }
    finally { setPending(false); }
  }

  async function resendVerification() {
    if (pending || resendWait > 0) return;
    setError(""); setPending(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" });
      if (result.error) {
        const raw = result.error.message || "";
        setError(/too many|rate limit|429/i.test(raw)
          ? authText(locale, 'Too many attempts. Wait a moment and try again.')
          : authText(locale, 'Could not resend the verification code.'));
      } else {
        setError(authText(locale, 'If this email is registered, a new code is on its way.'));
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setError(/too many|rate limit|429/i.test(raw)
        ? authText(locale, 'Too many attempts. Wait a moment and try again.')
        : authText(locale, 'Could not resend the verification code.'));
    }
    finally { setPending(false); setResendWait((value) => Math.max(value, 30)); }
  }
  async function signInWithSocial(provider: "google" | "github") {
    setError("");
    setPending(true);
    try {
      const result = await authClient.signIn.social({ provider, callbackURL: nextFromLocation() });
      if (result.error) {
        setError(provider + " " + authText(locale, 'Sign-in could not be started. Please try again.'));
        setPending(false);
      }
    } catch {
      setError(provider + " " + authText(locale, 'Sign-in could not be started. Please try again.'));
      setPending(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="prism-ambient fx-aurora-mesh fx-grain" aria-hidden="true" />
      <div className="auth-layout">
        <section className="auth-intro" aria-label="Neftis workspace">
          <Link className="auth-brand" href="/" aria-label={authText(locale, 'Neftis home')}>
            <span className="auth-brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 25V7l18 18V7" stroke="currentColor" strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter"/><path d="M21 7h4v4" stroke="var(--accent)" strokeWidth="3"/></svg></span>
            <span>NEFTIS</span>
          </Link>
          <div className="auth-intro-copy">
            <span className="auth-intro-kicker">{authText(locale, 'PERSONAL AI WORKSPACE')}</span>
            <h2>{authText(locale, 'A workspace for your AI work.')}</h2>
            <p>{authText(locale, 'Your models. Your tools. Your conversations.')}</p>
          </div>
          <div className="auth-module-grid" aria-label="Workspace areas">
            <div className="auth-module auth-module-primary"><span>01 / {authText(locale, 'CHAT')}</span><strong>{authText(locale, 'AI workspace')}</strong><small>{authText(locale, 'Conversations and ongoing work')}</small></div>
            <div className="auth-module"><span>02 / {authText(locale, 'MODELS')}</span><strong>{authText(locale, 'Model Library')}</strong></div>
            <div className="auth-module"><span>03 / {authText(locale, 'CONNECTORS')}</span><strong>{authText(locale, 'Connected services')}</strong></div>
          </div>
          <div className="auth-intro-foot"><span>NEFTIS / V2</span><span>{authText(locale, 'YOUR WORKSPACE, YOUR SETUP')}</span></div>
        </section>

      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-top">
          <span className="section-kicker">{authText(locale, 'NEFTIS / ACCOUNT')}</span>
        </div>
        <div className="auth-symbol" aria-hidden="true"><Logo /></div>
        <h1 id="auth-title">{authText(locale, isRegister ? 'Create your space.' : 'Welcome back.')}</h1>
        <p className="auth-lead">
          {isRegister
            ? authText(locale, 'One account for your conversations and AI workspace.')
            : authText(locale, 'Sign in to continue to your private Neftis workspace.')}
        </p>

        <div className="auth-social-grid">
          <button className="auth-social-button" type="button" onClick={() => void signInWithSocial("google")} disabled={pending}>
            <span className="auth-google-mark" aria-hidden="true">G</span>Google<span className="auth-button-arrow" aria-hidden="true">↗</span>
          </button>
          <button className="auth-social-button" type="button" onClick={() => void signInWithSocial("github")} disabled={pending}>
            <svg className="auth-github-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.68-3.75-1.32-3.75-1.32-.5-1.3-1.24-1.65-1.24-1.65-1.02-.7.08-.69.08-.69 1.12.08 1.7 1.15 1.7 1.15 1 .1.75 2.07 3.05 1.45.1-.73.4-1.23.7-1.52-2.47-.28-5.07-1.24-5.07-5.5 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.27-2.6 5.21-5.08 5.49.4.35.76 1.02.76 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/></svg>GitHub<span className="auth-button-arrow" aria-hidden="true">↗</span>
          </button>
        </div>

        <div className="auth-divider"><span>{authText(locale, 'OR WITH EMAIL')}</span></div>

        <form className="auth-fields" onSubmit={submit}>
          {isRegister && !awaitingVerification && (
            <label>
              <span>{authText(locale, 'Display name')}</span>
              <input
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                required
              />
            </label>
          )}
          <label>
            <span>{authText(locale, 'Email address')}</span>
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required readOnly={awaitingVerification} />
          </label>
          {!awaitingVerification && (
            <label>
              <span>{authText(locale, 'Password')}</span>
              <input
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
              />
            </label>
          )}

          {error && <p className="auth-error" role="alert">{error}</p>}

          {!awaitingVerification && (
            <button className="auth-submit" type="submit" disabled={pending}>
              {pending ? authText(locale, 'Please wait…') : authText(locale, isRegister ? 'Create account' : 'Sign in')}
              <span aria-hidden="true">↗</span>
            </button>
          )}
        </form>

        {awaitingVerification ? (
        <section className="auth-verification" aria-live="polite">
          <strong>{authText(locale, 'Check your email')}</strong>
          <p>{authText(locale, 'Enter the 6-digit verification code sent to ')}{email.trim()}.</p>
          <input aria-label={authText(locale, 'Email verification code')} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
          <button className="auth-submit" type="button" disabled={pending || verificationCode.length !== 6} onClick={() => void verifyEmail()}>{pending ? authText(locale, 'Verifying…') : authText(locale, 'Verify email')}<span aria-hidden="true">↗</span></button>
          <button className="auth-resend" type="button" disabled={pending || resendWait > 0} onClick={() => void resendVerification()} >{resendWait > 0 ? authText(locale, 'Resend in') + ' ' + resendWait + 's' : authText(locale, 'Resend code')}</button>
        </section>
      ) : (
        <p className="auth-switch">
          {authText(locale, isRegister ? 'Already have an account?' : 'New to Neftis?')}{" "}
          <Link href={isRegister ? "/login" : "/register"}>{authText(locale, isRegister ? 'Sign in' : 'Create an account')}</Link>
        </p>
      )}      </section>
      </div>

      <div className='auth-language'><label>{authText(locale, 'Language')}<select value={preference} onChange={(event) => setPreference(event.target.value as 'system' | 'id' | 'en')}><option value='system'>{authText(locale, 'Follow device')}</option><option value='id'>Indonesia</option><option value='en'>English</option></select></label></div>
      <footer className="auth-footer">
        <span>{authText(locale, 'PRIVATE BY DEFAULT')}</span>
        <span>NEFTIS / AI WORKSPACE</span>
      </footer>
    </main>
  );
}
