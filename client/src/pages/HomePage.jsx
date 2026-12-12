import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BadgeCheck, CalendarCheck, Crown, Dumbbell, MapPinned, Store, UserRoundPlus } from 'lucide-react';
import { GymCard } from '../components/gyms/GymCard';
import { Hero } from '../components/home/Hero';
import { ProductCard } from '../components/products/ProductCard';
import { TrainerCard } from '../components/trainers/TrainerCard';
import { Button } from '../components/ui/Button';
import { SectionHeading } from '../components/ui/PageHeader';
import { Reveal } from '../components/ui/Reveal';
import { gymService } from '../services/gym.service';
import { productService } from '../services/product.service';
import { trainerService } from '../services/trainer.service';

const STEPS = [
  { icon: Crown, title: 'Pick a membership', text: 'Monthly, 6-month or yearly — one plan unlocks every partner gym.' },
  { icon: MapPinned, title: 'Train at any gym', text: 'Walk into any FitHub partner gym in your city, as often as you like.' },
  { icon: CalendarCheck, title: 'Book expert coaches', text: 'Schedule online or in-person sessions with certified trainers.' },
];

function HowItWorks() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <SectionHeading eyebrow="How it works" title="Your fitness, simplified" align="center" />
      </Reveal>
      <ol className="mt-12 grid gap-6 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <Reveal as="li" key={step.title} delay={index * 120} className="flex">
            <div className="group card-hover relative w-full rounded-2xl border border-line bg-surface p-7 shadow-sm">
            <span className="absolute top-6 right-7 font-display text-5xl font-bold text-surface-3 transition-colors duration-300 group-hover:text-brand-400/30" aria-hidden="true">
              0{index + 1}
            </span>
            <span className="flex size-12 items-center justify-center rounded-xl bg-brand-400/10 text-brand-400 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-brand-400 group-hover:text-ink-950">
              <step.icon className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-lg font-semibold text-fg">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-fg-soft">{step.text}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function Showcase({ eyebrow, title, description, link, linkLabel, children, className }) {
  return (
    <section className={className}>
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow={eyebrow} title={title} description={description} />
          <Button to={link} variant="secondary" iconRight={ArrowRight}>
            {linkLabel}
          </Button>
        </Reveal>
        <Reveal delay={120} className="mt-10">
          {children}
        </Reveal>
      </div>
    </section>
  );
}

function JoinCta() {
  const cards = [
    {
      icon: UserRoundPlus,
      title: 'Coach on FitHub',
      text: 'Create a trainer profile, set your own rates and get booked by members across the platform.',
      to: '/register/trainer',
      label: 'Apply as a trainer',
    },
    {
      icon: Store,
      title: 'Sell on FitHub',
      text: 'List supplements, gear and apparel, manage stock and fulfil orders from your seller dashboard.',
      to: '/register/seller',
      label: 'Open a store',
    },
  ];
  return (
    <section className="border-t border-white/10 bg-ink-950">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 md:grid-cols-2 lg:px-8">
        {cards.map((card, index) => (
          <Reveal key={card.title} delay={index * 150} className="flex">
          <div className="card-hover w-full rounded-3xl border border-white/10 bg-white/3 p-8">
            <card.icon className="size-8 text-brand-400" aria-hidden="true" />
            <h2 className="mt-5 font-display text-4xl font-bold text-white uppercase">{card.title}</h2>
            <p className="mt-3 max-w-md text-ink-300">{card.text}</p>
            <Button to={card.to} className="mt-7" iconRight={ArrowRight}>
              {card.label}
            </Button>
          </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  const gyms = useQuery({ queryKey: ['gyms', {}], queryFn: () => gymService.list() });
  const trainers = useQuery({ queryKey: ['trainers', { sort: 'rating' }], queryFn: () => trainerService.list({ sort: 'rating' }) });
  const products = useQuery({ queryKey: ['products', { limit: 4 }], queryFn: () => productService.list({ limit: 4 }) });

  const stats = [
    { label: 'Partner gyms', value: gyms.data?.length },
    { label: 'Expert trainers', value: trainers.data?.length },
    { label: 'Products', value: products.data?.pagination.total },
  ];

  return (
    <>
      <Hero stats={stats} trainers={trainers.data} />
      <HowItWorks />

      <Showcase
        className="border-y border-line bg-section"
        eyebrow="Partner gyms"
        title="Where you'll train"
        description="Modern facilities in every major city — all included in your membership."
        link="/gyms"
        linkLabel="All gyms"
      >
        <div className="stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {gyms.data?.slice(0, 3).map((gym) => <GymCard key={gym._id} gym={gym} />)}
        </div>
      </Showcase>

      <Showcase
        eyebrow="Top rated coaches"
        title="Train with the best"
        description="Certified trainers rated by FitHub members after real sessions."
        link="/trainers"
        linkLabel="All trainers"
      >
        <div className="stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {trainers.data?.slice(0, 4).map((trainer) => <TrainerCard key={trainer._id} trainer={trainer} />)}
        </div>
      </Showcase>

      <Showcase
        className="border-y border-line bg-section"
        eyebrow="FitHub shop"
        title="Fuel your training"
        description="Supplements, equipment and accessories from verified sellers. Cash on delivery."
        link="/shop"
        linkLabel="Visit the shop"
      >
        <div className="stagger grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.data?.products.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </Showcase>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal className="relative overflow-hidden rounded-3xl bg-brand-400 px-8 py-14 sm:px-14">
          <Dumbbell className="absolute -right-6 -bottom-10 size-64 -rotate-12 animate-float text-brand-600/40" aria-hidden="true" />
          <div className="relative max-w-xl">
            <h2 className="font-display text-5xl font-bold text-ink-950 uppercase">Ready to start?</h2>
            <p className="mt-3 text-lg text-ink-800">
              Join FitHub today: one membership for every partner gym, plus expert coaching whenever you need it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/membership" variant="on-brand" size="lg" iconRight={ArrowRight}>
                Choose your plan
              </Button>
              <Button to="/register/customer" variant="on-brand-soft" size="lg" icon={BadgeCheck}>
                Create free account
              </Button>
            </div>
          </div>
        </Reveal>
      </section>

      <JoinCta />
    </>
  );
}
