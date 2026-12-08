import { notFound } from 'next/navigation';
import ChatApp from '@/components/chat/ChatApp';
import { getConnector } from '@/lib/connectors/catalog';

export default async function ConnectorDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getConnector(slug)) notFound();
  return <ChatApp initialView='connectors' initialConnector={slug} />;
}
