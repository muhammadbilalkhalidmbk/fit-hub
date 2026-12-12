import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { AIDisclaimer, MacroMeter } from '../../components/ai/MacroMeter';
import { MemberGate } from '../../components/ai/MemberGate';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate, toDateTimeLocal } from '../../lib/format';
import { aiService } from '../../services/ai.service';

const dayKey = (date) => toDateTimeLocal(date).slice(0, 10);
function mondayOf(date = new Date()) {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(d);
}
const shiftWeek = (key, weeks) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + weeks * 7));
};
const show = (value, suffix = '') => (value == null ? '—' : `${value.toLocaleString()}${suffix}`);

function Insights({ start }) {
  const insights = useApiMutation(() => aiService.weeklyInsights(start));
  const data = insights.data;

  return (
    <Card
      title="Coach review"
      actions={
        <Button size="sm" icon={Sparkles} loading={insights.isPending} onClick={() => insights.mutate()}>
          {data ? 'Regenerate' : 'Get AI review'}
        </Button>
      }
    >
      {!data ? (
        <p className="text-sm text-muted">Get a personalised review of this week, based only on the numbers above.</p>
      ) : (
        <div className="space-y-4 text-sm text-fg-soft">
          <p className="leading-relaxed">{data.summary}</p>
          {[
            ['What went well', data.wins],
            ['What to improve', data.improvements],
            ['Recommendations', data.recommendations],
          ]
            .filter(([, list]) => list.length)
            .map(([title, list]) => (
              <div key={title}>
                <p className="font-semibold text-fg">{title}</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      )}
    </Card>
  );
}

function Report() {
  const [start, setStart] = useState(() => mondayOf());
  const { data: report, isLoading } = useQuery({ queryKey: ['ai', 'report', start], queryFn: () => aiService.weeklyReport(start), placeholderData: (p) => p });
  if (isLoading) return <PageLoader />;

  const { nutrition, workouts, checkins, weight, targets } = report;
  const isCurrentWeek = start === mondayOf();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <IconButton icon={ChevronLeft} size="sm" variant="secondary" label="Previous week" onClick={() => setStart(shiftWeek(start, -1))} />
        <span className="min-w-52 text-center text-sm font-semibold text-fg">
          {formatDate(report.period.start)} – {formatDate(report.period.end)}
        </span>
        <IconButton icon={ChevronRight} size="sm" variant="secondary" label="Next week" disabled={isCurrentWeek} onClick={() => setStart(shiftWeek(start, 1))} />
      </div>

      <StatGrid>
        <StatCard label="Average calories" value={show(nutrition.averageCalories, ' kcal')} hint={targets ? `target ${targets.calories.toLocaleString()} · ${nutrition.daysLogged}/7 days logged` : `${nutrition.daysLogged}/7 days logged`} />
        <StatCard label="Average protein" value={show(nutrition.averageProtein, ' g')} hint={targets ? `target ${targets.protein} g` : undefined} />
        <StatCard label="Workout sessions" value={workouts.sessionsCompleted} hint={workouts.plannedSessions ? `of ${workouts.plannedSessions} planned` : 'no active plan'} />
        <StatCard
          label="Weight change"
          value={weight.changeKg == null ? '—' : `${weight.changeKg > 0 ? '+' : ''}${weight.changeKg} kg`}
          hint={weight.end ? `latest ${weight.end.weightKg} kg` : 'no weigh-ins this week'}
        />
      </StatGrid>

      <div className="stagger grid gap-6 lg:grid-cols-2">
        <Card title="Daily calories" description={targets ? `Against your ${targets.calories.toLocaleString()} kcal target` : undefined}>
          <div className="space-y-3">
            {nutrition.daily.map((day) => (
              <MacroMeter key={day.date} label={new Date(`${day.date}T00:00`).toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric' })} consumed={day.calories} target={targets?.calories} unit="kcal" />
            ))}
          </div>
          {nutrition.daysOnCalorieTarget != null && nutrition.daysLogged > 0 && (
            <p className="mt-4 text-sm text-fg-soft">
              On target (±10%) on <span className="font-semibold text-fg">{nutrition.daysOnCalorieTarget}</span> of {nutrition.daysLogged} logged days.
            </p>
          )}
        </Card>

        <Card title="Habits">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Check-ins completed', `${checkins.completed} / 7`],
              ['Diet followed', `${checkins.dietFollowed.yes} yes · ${checkins.dietFollowed.partly} partly · ${checkins.dietFollowed.no} no`],
              ['Average sleep', show(checkins.averageSleepHours, ' h')],
              ['Average energy', checkins.averageEnergy == null ? '—' : `${checkins.averageEnergy} / 5`],
              ['Average water', checkins.averageWaterMl == null ? '—' : `${(checkins.averageWaterMl / 1000).toFixed(1)} L`],
              ['Exercises completed', workouts.exercisesCompleted],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-surface-2 p-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-0.5 font-semibold text-fg">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <Insights key={start} start={start} />
      <AIDisclaimer>All statistics come from your own logged data. The review is AI-generated guidance.</AIDisclaimer>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <>
      <PageHeader title="Weekly report" description="How your week went — nutrition, training, habits and weight." />
      <MemberGate title="Weekly fitness reports" description="Members get weekly reports from their real tracking data with personalised AI recommendations.">
        <Report />
      </MemberGate>
    </>
  );
}
