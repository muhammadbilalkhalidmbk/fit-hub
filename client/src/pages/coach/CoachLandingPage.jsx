import { ArrowRight, Bot, Camera, ChartLine, ClipboardCheck, Crown, Dumbbell, Lock, LogIn, Salad, Sparkles } from 'lucide-react';
import { CalculatorCard } from '../../components/ai/CalculatorCard';
import { ChatPanel } from '../../components/ai/ChatPanel';
import { AIDisclaimer } from '../../components/ai/MacroMeter';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { PageHero } from '../../components/ui/PageHeader';
import { useAIStatus } from '../../hooks/useAIStatus';

const PREMIUM = [
  { icon: Bot, title: 'Personal AI coach', text: 'Chat that knows your goals, targets, allergies and progress.' },
  { icon: Salad, title: 'Diet planner', text: 'Weekly meal plans built around your calories, macros and preferences.' },
  { icon: Dumbbell, title: 'Workout planner', text: 'Schedules matched to your level, equipment and recovery.' },
  { icon: Camera, title: 'Food scanner', text: 'Snap a meal to estimate calories and macros with USDA data.' },
  { icon: ChartLine, title: 'Progress analysis', text: 'Private progress photos, weight history and AI observations.' },
  { icon: ClipboardCheck, title: 'Daily check-ins & reports', text: 'Daily follow-ups and weekly reports from your real data.' },
];

function PremiumGrid({ isMember }) {
  return (
    <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {PREMIUM.map(({ icon: Icon, title, text }) => (
        <div key={title} className="card-hover relative rounded-2xl border border-line bg-surface p-5 shadow-sm">
          {!isMember && <Lock className="absolute top-5 right-5 size-4 text-ink-400" aria-label="Members only" />}
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand-400/10 text-brand-400">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-semibold text-fg">{title}</h3>
          <p className="mt-1 text-sm text-fg-soft">{text}</p>
        </div>
      ))}
    </div>
  );
}

/** Public AI Coach page: free tools for everyone, premium features for members. */
export default function CoachLandingPage() {
  const { tier, isMember } = useAIStatus();

  return (
    <>
      <PageHero eyebrow="AI fitness coach" title="Your coach, 24/7" description="Smart nutrition and training guidance powered by AI — free calculators for everyone, a fully personal coach for members.">
        <div className="mt-8 flex flex-wrap gap-3">
          {isMember ? (
            <Button to="/account/coach" size="lg" iconRight={ArrowRight}>
              Open my AI Coach
            </Button>
          ) : (
            <Button to="/membership" size="lg" icon={Crown}>
              Unlock the full coach
            </Button>
          )}
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        <div className="stagger grid gap-6 lg:grid-cols-2">
          <CalculatorCard />

          <Card title="Ask a fitness question" description={isMember ? 'Members get the personal coach in their dashboard.' : 'General guidance on training, nutrition and weight goals.'} padded={false}>
            {tier === 'guest' ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-400/10 text-brand-400">
                  <Bot className="size-6" aria-hidden="true" />
                </span>
                <p className="mt-4 font-semibold text-fg">Log in to chat with the coach</p>
                <p className="mt-1 max-w-sm text-sm text-muted">Free accounts can ask general fitness questions. Members get a personal coach.</p>
                <Button to="/login?redirect=/coach" icon={LogIn} className="mt-5">
                  Log in
                </Button>
              </div>
            ) : (
              <ChatPanel
                className="h-[28rem]"
                suggestions={['How do I lose belly fat?', 'Best foods for muscle gain?', 'How many rest days do I need?']}
              />
            )}
          </Card>
        </div>

        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-brand-400 uppercase">
                <Sparkles className="size-3.5" aria-hidden="true" /> Member features
              </p>
              <h2 className="mt-2 font-display text-4xl font-bold text-fg uppercase">Everything personalised</h2>
            </div>
            {!isMember && (
              <Button to="/membership" variant="dark" iconRight={ArrowRight}>
                View membership plans
              </Button>
            )}
          </div>
          <PremiumGrid isMember={isMember} />
        </section>

        <AIDisclaimer />
      </div>
    </>
  );
}
