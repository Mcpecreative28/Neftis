import { notFound } from 'next/navigation';
import ConnectorHub from '@/components/connectors/ConnectorHub';
import { getConnector } from '@/lib/connectors/catalog';

export default async function ConnectorDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getConnector(slug)) notFound();
  return <ConnectorHub selectedId={slug} />;
}
