import type { Metadata } from 'next';
import AuthForm from '@/components/auth/auth-form';

export const metadata: Metadata = {
  title: { absolute: 'Create your Neftis account — Private AI workspace' },
  description: 'Create a free Neftis account and set up your own models, connectors, skills and private workspace.',
  robots: { index: false, follow: true },
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
