import { Crown, Lock, Sparkles } from 'lucide-react';
import { useAIStatus } from '../../hooks/useAIStatus';
import { Button } from '../ui/Button';
import { PageLoader } from '../ui/Feedback';

/** Upgrade prompt shown to non-members instead of a premium AI feature. */
export function LockedFeature({ title, description }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-ink-950 px-6 py-14 text-center text-white sm:px-12">
      <div className="absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-brand-400/15 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto max-w-lg">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white/10 text-brand-400 ring-1 ring-white/15">
          <Lock className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand-400/15 px-3 py-1 text-xs font-semibold tracking-wide text-brand-300 uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" /> Members only
        </p>
        <h2 className="mt-3 font-display text-4xl font-bold uppercase">{title}</h2>
        <p className="mt-3 text-ink-300">{description}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/membership" size="lg" icon={Crown}>
            Get a membership
          </Button>
          <Button to="/coach" size="lg" variant="outline">
            Try the free tools
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Renders `children` only for active members (the API enforces this too). */
export function MemberGate({ title, description, children }) {
  const { isMember, isLoading } = useAIStatus();
  if (isLoading) return <PageLoader />;
  if (!isMember) return <LockedFeature title={title} description={description} />;
  return children;
}
