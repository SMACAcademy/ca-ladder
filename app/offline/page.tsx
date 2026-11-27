import { ButtonLink } from '@/ui/components/Button';
import { routes } from '@/ui/routes';

export default function OfflinePage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">You are offline</h1>
      <p className="text-muted">
        This page has not been saved on this device yet. Pages opened before keep working without a connection, and
        progress is saved on this device either way.
      </p>
      <ButtonLink href={routes.home}>Go to Home</ButtonLink>
    </div>
  );
}
