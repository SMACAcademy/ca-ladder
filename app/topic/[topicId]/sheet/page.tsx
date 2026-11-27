import { notFound } from 'next/navigation';
import { QuickSheet } from '@/ui/sheet/QuickSheet';
import { TOPIC_IDS } from '@/ui/buildOutlineIds';

export const dynamicParams = false;

// The outline lists only topics that have a pack, so every one of them has a sheet.
export function generateStaticParams() {
  return TOPIC_IDS.map((topicId) => ({ topicId }));
}

export default async function QuickSheetPage({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = await params;
  if (!TOPIC_IDS.includes(topicId)) notFound();
  return <QuickSheet topicId={topicId} />;
}
