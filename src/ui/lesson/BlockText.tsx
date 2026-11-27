import { Paragraphs } from './Paragraphs';

export function BlockText({ md }: { md: string }) {
  return <Paragraphs text={md} />;
}
