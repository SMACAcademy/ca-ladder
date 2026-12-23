import { notFound } from 'next/navigation';
import { PAPER_PLANS } from '@/content/path/study';
import { CatalogueScreen } from '@/ui/catalogue/CatalogueScreen';
import { COURSE_IDS } from '@/ui/buildOutlineIds';

export const dynamicParams = false;

export function generateStaticParams() {
  return COURSE_IDS.map((courseId) => ({ courseId }));
}

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const id = COURSE_IDS.find((c) => c === courseId);
  if (!id) notFound();
  return <CatalogueScreen courseId={id} plan={PAPER_PLANS[id]} />;
}
