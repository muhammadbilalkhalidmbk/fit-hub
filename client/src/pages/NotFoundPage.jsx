import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-display text-8xl font-bold text-brand-500">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-fg">This page skipped leg day</h1>
      <p className="mt-2 text-fg-soft">The page you're looking for doesn't exist or has moved.</p>
      <Button to="/" variant="dark" icon={ArrowLeft} className="mt-8">
        Back to home
      </Button>
    </div>
  );
}
