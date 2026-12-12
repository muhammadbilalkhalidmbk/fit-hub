import { useQuery } from '@tanstack/react-query';
import { ImageIcon, Plus, ScanEye, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AIDisclaimer } from '../../components/ai/MacroMeter';
import { MemberGate } from '../../components/ai/MemberGate';
import { WeightChart } from '../../components/ai/WeightChart';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, PageLoader } from '../../components/ui/Feedback';
import { Input, Textarea, Toggle } from '../../components/ui/FormField';
import { ImageUpload } from '../../components/ui/ImageUpload';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { formatDate, toDateTimeLocal } from '../../lib/format';
import { aiService } from '../../services/ai.service';

const MEASUREMENTS = [
  ['waistCm', 'Waist'],
  ['chestCm', 'Chest'],
  ['hipsCm', 'Hips'],
  ['armCm', 'Arm'],
  ['thighCm', 'Thigh'],
];

function NewEntryForm({ onDone }) {
  const form = useForm({ date: toDateTimeLocal(new Date()).slice(0, 10), weightKg: '', waistCm: '', chestCm: '', hipsCm: '', armCm: '', thighCm: '', notes: '', analyze: true, photo: null });
  const save = useApiMutation(aiService.addProgress, {
    form,
    invalidate: [['ai', 'progress'], ['ai', 'tracker'], ['ai', 'profile']],
    successMessage: (result) => (result.analysisError ? 'Entry saved (AI analysis failed — try again later)' : 'Progress entry saved'),
    onSuccess: onDone,
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(Object.entries(form.values).filter(([, v]) => v !== ''));
        save.mutate(values);
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Date" type="date" max={toDateTimeLocal(new Date()).slice(0, 10)} {...form.register('date')} />
        <Input label="Weight (kg)" type="number" step="0.1" {...form.register('weightKg')} />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-fg-soft">Measurements (cm, optional)</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {MEASUREMENTS.map(([key, label]) => (
            <Input key={key} aria-label={label} placeholder={label} type="number" step="0.1" {...form.register(key)} />
          ))}
        </div>
      </div>
      <ImageUpload label="Progress photo (optional)" hint="Private — only you can see it. Same pose and lighting each time works best." onChange={(file) => form.setValue('photo', file)} />
      <Textarea label="Notes" rows={2} maxLength={500} {...form.register('notes')} />
      <Toggle label="Analyse photo with AI" description="Visual observations and comparison with your previous photo." checked={form.values.analyze} onChange={(v) => form.setValue('analyze', v)} />
      <Button type="submit" size="lg" className="w-full" loading={save.isPending} icon={Plus}>
        {save.isPending && form.values.analyze && form.values.photo ? 'Saving & analysing…' : 'Save entry'}
      </Button>
    </form>
  );
}

function Analysis({ analysis }) {
  return (
    <div className="space-y-3 rounded-xl bg-surface-2 p-4 text-sm">
      <p className="flex items-center gap-1.5 font-semibold text-fg">
        <Sparkles className="size-4 text-brand-400" aria-hidden="true" /> AI observations
      </p>
      <ul className="list-disc space-y-1 pl-5 text-fg-soft">
        {analysis.observations.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>
      {analysis.comparison && (
        <p className="text-fg-soft">
          <span className="font-medium text-fg">Compared with last photo: </span>
          {analysis.comparison}
        </p>
      )}
      {analysis.recommendations.length > 0 && (
        <>
          <p className="font-medium text-fg">Next steps</p>
          <ul className="list-disc space-y-1 pl-5 text-fg-soft">
            {analysis.recommendations.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function EntryCard({ entry }) {
  const confirm = useConfirm();
  const analyze = useApiMutation(() => aiService.analyzeProgress(entry._id), { invalidate: [['ai', 'progress']], successMessage: 'Analysis ready' });
  const remove = useApiMutation(() => aiService.deleteProgress(entry._id), { invalidate: [['ai', 'progress']], successMessage: 'Entry and photo deleted' });
  const measurements = MEASUREMENTS.filter(([key]) => entry.measurements?.[key]).map(([key, label]) => `${label} ${entry.measurements[key]} cm`);

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <div className="grid gap-0 md:grid-cols-[220px_1fr]">
        {entry.hasPhoto ? (
          <img src={aiService.progressPhotoUrl(entry._id)} alt={`Progress photo from ${formatDate(entry.date)}`} className="h-64 w-full object-cover md:h-full" loading="lazy" />
        ) : (
          <div className="flex h-32 items-center justify-center bg-surface-2 text-ink-400 md:h-full">
            <ImageIcon className="size-8" aria-hidden="true" />
          </div>
        )}
        <div className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-fg">{formatDate(entry.date)}</p>
              <p className="text-sm text-fg-soft">
                {entry.weightKg ? `${entry.weightKg} kg` : 'No weight'}
                {measurements.length > 0 && ` · ${measurements.join(' · ')}`}
              </p>
            </div>
            <IconButton
              icon={Trash2}
              size="sm"
              variant="danger-ghost"
              label="Delete entry"
              onClick={async () => {
                const ok = await confirm({ title: 'Delete this entry?', message: 'The record and its photo are permanently removed.', confirmLabel: 'Delete', tone: 'danger' });
                if (ok) remove.mutate();
              }}
            />
          </div>
          {entry.notes && <p className="text-sm text-fg-soft">“{entry.notes}”</p>}
          {entry.analysis?.generatedAt ? (
            <Analysis analysis={entry.analysis} />
          ) : (
            entry.hasPhoto && (
              <Button size="sm" variant="secondary" icon={ScanEye} loading={analyze.isPending} onClick={() => analyze.mutate()}>
                {analyze.isPending ? 'Analysing…' : 'Analyse with AI'}
              </Button>
            )
          )}
        </div>
      </div>
    </article>
  );
}

function Progress() {
  const [adding, setAdding] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: ['ai', 'progress'], queryFn: aiService.progress });
  if (isLoading) return <PageLoader />;

  const weights = data.filter((e) => e.weightKg).map((e) => ({ date: e.date, weightKg: e.weightKg })).reverse();

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button icon={Plus} onClick={() => setAdding(true)}>
          New progress entry
        </Button>
      </div>
      <Card title="Weight history">
        <WeightChart points={weights} />
      </Card>
      {data.length === 0 ? (
        <Card>
          <EmptyState icon={ImageIcon} title="No progress entries yet" description="Log your weight, measurements and a photo to start tracking your transformation." />
        </Card>
      ) : (
        <div className="stagger space-y-4">
          {data.map((entry) => (
            <EntryCard key={entry._id} entry={entry} />
          ))}
        </div>
      )}
      <AIDisclaimer>Photo analysis gives general visual observations only. It does not measure body fat or assess health.</AIDisclaimer>
      <Modal open={adding} onClose={() => setAdding(false)} title="New progress entry" size="lg">
        <NewEntryForm onDone={() => setAdding(false)} />
      </Modal>
    </div>
  );
}

export default function ProgressPage() {
  return (
    <>
      <PageHeader title="Body progress" description="Weight, measurements and private progress photos with AI observations." />
      <MemberGate title="AI progress analysis" description="Members can track weight and measurements and get AI observations on private progress photos.">
        <Progress />
      </MemberGate>
    </>
  );
}
