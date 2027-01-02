import type { Metadata } from 'next';
import AuthForm from '@/components/auth/auth-form';

export const metadata: Metadata = {
  title: { absolute: 'Sign in to Neftis — A private AI workspace' },
  description: 'Sign in to Neftis to continue your AI chats, connected models, projects, skills and memory on any device.',
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
