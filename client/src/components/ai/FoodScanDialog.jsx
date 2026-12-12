import { Camera, Plus, ScanLine, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useApiMutation } from '../../hooks/useApiMutation';
import { aiService } from '../../services/ai.service';
import { Badge } from '../ui/Badge';
import { Button, IconButton } from '../ui/Button';
import { Alert } from '../ui/Feedback';
import { Input, Select } from '../ui/FormField';
import { ImageUpload } from '../ui/ImageUpload';
import { Modal } from '../ui/Modal';
import { MEAL_OPTIONS } from './options';

const portion = (per100g, grams) => Math.round((per100g.calories * grams) / 100);

function ScanFlow({ date, defaultMeal, onDone }) {
  const [file, setFile] = useState(null);
  const [items, setItems] = useState(null);
  const [notes, setNotes] = useState('');
  const [mealType, setMealType] = useState(defaultMeal);

  const scan = useApiMutation(aiService.scanFood, {
    onSuccess: (result) => {
      setItems(result.items);
      setNotes(result.notes);
    },
  });
  const save = useApiMutation((entries) => aiService.addFoodLogs(entries, date), {
    invalidate: [['ai', 'tracker']],
    successMessage: 'Meal added to your log',
    onSuccess: onDone,
  });

  const update = (index, changes) => setItems((current) => current.map((item, i) => (i === index ? { ...item, ...changes } : item)));

  if (!items) {
    return (
      <div className="space-y-4">
        <ImageUpload label="Meal photo" hint="Photograph the whole plate from above in good light." onChange={setFile} />
        <Button icon={ScanLine} className="w-full" size="lg" disabled={!file} loading={scan.isPending} onClick={() => scan.mutate(file)}>
          {scan.isPending ? 'Analysing your meal…' : 'Analyse photo'}
        </Button>
        <p className="text-xs text-muted">Your photo is only used for this analysis and is not stored.</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <Alert tone="warning" title="No food detected">{notes}</Alert>
        <Button variant="secondary" icon={Camera} onClick={() => setItems(null)}>
          Try another photo
        </Button>
      </div>
    );
  }

  const total = items.reduce((sum, item) => sum + portion(item.per100g, item.grams || 0), 0);

  return (
    <div className="space-y-4">
      <Alert tone="info" title="Check the estimates">
        Adjust quantities or remove anything that isn&apos;t right. Values are estimates{items.some((i) => i.nutritionSource === 'usda') ? ', matched to USDA nutrition data where possible' : ''}.
      </Alert>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={index} className="rounded-xl border border-line p-3">
            <div className="flex items-start gap-3">
              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[1fr_110px]">
                <Input aria-label="Food name" value={item.name} onChange={(e) => update(index, { name: e.target.value })} />
                <Input aria-label="Grams" type="number" min="1" value={item.grams} onChange={(e) => update(index, { grams: Number(e.target.value) })} />
              </div>
              <IconButton icon={Trash2} size="sm" variant="danger-ghost" label={`Remove ${item.name}`} onClick={() => setItems((c) => c.filter((_, i) => i !== index))} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-semibold text-fg">≈ {portion(item.per100g, item.grams || 0)} kcal</span>
              <Badge tone={item.nutritionSource === 'usda' ? 'success' : 'warning'}>{item.nutritionSource === 'usda' ? 'USDA data' : 'AI estimate'}</Badge>
              <Badge>{item.confidence} confidence</Badge>
              {item.matchedFood && <span className="truncate">matched: {item.matchedFood}</span>}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
        <Select label="Meal" options={MEAL_OPTIONS} value={mealType} onChange={(e) => setMealType(e.target.value)} className="w-40" />
        <div className="text-right">
          <p className="text-xs text-muted">Estimated total</p>
          <p className="text-xl font-semibold text-fg">≈ {total.toLocaleString()} kcal</p>
        </div>
      </div>
      <Button
        icon={Plus}
        size="lg"
        className="w-full"
        disabled={items.length === 0}
        loading={save.isPending}
        onClick={() => save.mutate(items.filter((i) => i.grams > 0).map((i) => ({ name: i.name, grams: i.grams, mealType, per100g: i.per100g, source: 'scan' })))}
      >
        Add to my log
      </Button>
    </div>
  );
}

export function FoodScanDialog({ open, onClose, date, defaultMeal = 'lunch' }) {
  return (
    <Modal open={open} onClose={onClose} title="Scan a meal" description="AI identifies the food and estimates portions." size="lg">
      <ScanFlow date={date} defaultMeal={defaultMeal} onDone={onClose} />
    </Modal>
  );
}
