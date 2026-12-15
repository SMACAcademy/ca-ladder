import type { Metadata } from 'next';
import { HomeScreen } from '@/ui/home/HomeScreen';
import { shareMetadata } from '@/ui/shareMetadata';

export const metadata: Metadata = { ...shareMetadata };

export default function HomePage() {
  return <HomeScreen />;
}
