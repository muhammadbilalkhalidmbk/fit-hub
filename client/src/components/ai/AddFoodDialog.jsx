import { useQuery } from '@tanstack/react-query';
import { Barcode, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { getErrorMessage } from '../../lib/api';
import { aiService } from '../../services/ai.service';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Feedback';
import { FilterTabs } from '../ui/FilterTabs';
import { Input, Select } from '../ui/FormField';
import { Modal } from '../ui/Modal';
import { MEAL_OPTIONS } from './options';

/** Quantity + meal step for a chosen food (per-100 g values). */
function Portion({ food, date, defaultMeal, onDone, onBack }) {
  const [grams, setGrams] = useState(100);
  const [mealType, setMealType] = useState(defaultMeal);
  const save = useApiMutation((entry) => aiService.addFoodLogs([entry], date), {
    invalidate: [['ai', 'tracker']],
    successMessage: `${food.name} added`,
    onSuccess: onDone,
  });
  const kcal = Math.round((food.per100g.calories * (Number(grams) || 0)) / 100);

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-surface-2 p-4">
        <p className="font-semibold text-fg">{food.name}</p>
        <p className="text-xs text-muted">
          Per 100 g: {food.per100g.calories} kcal · P {food.per100g.protein} g · C {food.per100g.carbs} g · F {food.per100g.fat} g
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Quantity (g)" type="number" min="1" max="5000" value={grams} onChange={(e) => setGrams(e.target.value)} />
        <Select label="Meal" options={MEAL_OPTIONS} value={mealType} onChange={(e) => setMealType(e.target.value)} />
      </div>
      <p className="text-sm text-fg-soft">
        That&apos;s <span className="font-semibold text-fg">{kcal} kcal</span>.
      </p>
      <div className="flex justify-between gap-3">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button
          icon={Plus}
          loading={save.isPending}
          disabled={!(Number(grams) > 0)}
          onClick={() => save.mutate({ name: food.name.slice(0, 120), grams: Number(grams), mealType, per100g: food.per100g, source: food.source })}
        >
          Add to log
        </Button>
      </div>
    </div>
  );
}

function SearchTab({ onPick }) {
  const [term, setTerm] = useState('');
  const query = useDebouncedValue(term.trim(), 400);
  const results = useQuery({ queryKey: ['ai', 'food-search', query], queryFn: () => aiService.searchFood(query), enabled: query.length >= 3, retry: false });

  return (
    <div className="space-y-3">
      <Input aria-label="Search foods" icon={Search} placeholder="e.g. boiled egg, basmati rice, banana" value={term} onChange={(e) => setTerm(e.target.value)} data-autofocus />
      {results.isFetching && <Spinner className="mx-auto block" />}
      {results.isError && <p className="text-sm text-red-400">{getErrorMessage(results.error)}</p>}
      <ul className="max-h-72 divide-y divide-line overflow-y-auto">
        {(results.data ?? []).map((food) => (
          <li key={food.fdcId}>
            <button type="button" onClick={() => onPick(food)} className="flex w-full items-center justify-between gap-3 px-1 py-2.5 text-left hover:bg-surface-2">
              <span className="text-sm text-fg-soft">{food.name}</span>
              <span className="shrink-0 text-xs text-muted">{food.per100g.calories} kcal/100g</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">Nutrition data from USDA FoodData Central.</p>
    </div>
  );
}

function BarcodeTab({ onPick }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const lookup = async () => {
    setLoading(true);
    try {
      onPick(await aiService.barcode(code.trim()));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2">
        <Input label="Barcode number" inputMode="numeric" placeholder="e.g. 3017624010701" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="flex-1" />
        <Button icon={Barcode} loading={loading} disabled={code.length < 6} onClick={lookup}>
          Look up
        </Button>
      </div>
      <p className="text-xs text-muted">Packaged products from Open Food Facts.</p>
    </div>
  );
}

function CustomTab({ onPick }) {
  const [values, setValues] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' });
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const valid = values.name.trim() && values.calories !== '';
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onPick({
          name: values.name.trim(),
          source: 'manual',
          per100g: { calories: Number(values.calories), protein: Number(values.protein) || 0, carbs: Number(values.carbs) || 0, fat: Number(values.fat) || 0 },
        });
      }}
    >
      <Input label="Food name" value={values.name} onChange={set('name')} required />
      <p className="text-xs font-medium text-muted">Nutrition per 100 g</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Input label="kcal" type="number" min="0" value={values.calories} onChange={set('calories')} required />
        <Input label="Protein g" type="number" min="0" step="0.1" value={values.protein} onChange={set('protein')} />
        <Input label="Carbs g" type="number" min="0" step="0.1" value={values.carbs} onChange={set('carbs')} />
        <Input label="Fat g" type="number" min="0" step="0.1" value={values.fat} onChange={set('fat')} />
      </div>
      <Button type="submit" disabled={!valid} className="w-full">
        Continue
      </Button>
    </form>
  );
}

export function AddFoodDialog({ open, onClose, date, defaultMeal = 'lunch' }) {
  const [tab, setTab] = useState('search');
  const [food, setFood] = useState(null);

  const close = () => {
    setFood(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={close} title="Add food" size="lg">
      {food ? (
        <Portion food={food} date={date} defaultMeal={defaultMeal} onDone={close} onBack={() => setFood(null)} />
      ) : (
        <div className="space-y-4">
          <FilterTabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'search', label: 'Search' },
              { value: 'barcode', label: 'Barcode' },
              { value: 'custom', label: 'Custom' },
            ]}
          />
          {tab === 'search' && <SearchTab onPick={setFood} />}
          {tab === 'barcode' && <BarcodeTab onPick={setFood} />}
          {tab === 'custom' && <CustomTab onPick={setFood} />}
        </div>
      )}
    </Modal>
  );
}
