import { notFound } from 'next/navigation';
import { cheatSheetsForTopic } from '@/content/cheatSheets';
import { topicPlace } from '@/content/path/study';
import { TopicScreen } from '@/ui/ladder/TopicScreen';
import { TOPIC_IDS, topicSummary } from '@/ui/buildOutlineIds';

export const dynamicParams = false;

export function generateStaticParams() {
  return TOPIC_IDS.map((topicId) => ({ topicId }));
}

export default async function TopicPage({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = await params;
  if (!TOPIC_IDS.includes(topicId)) notFound();
  return <TopicScreen topicId={topicId} summary={topicSummary(topicId)} cheatSheets={cheatSheetsForTopic(topicId)} place={topicPlace(topicId)} />;
}
