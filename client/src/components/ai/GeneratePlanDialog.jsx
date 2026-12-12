import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/FormField';
import { Modal } from '../ui/Modal';

/** Rotating status lines so a 30–60 s generation doesn't feel frozen. */
function Progress({ steps }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % steps.length), 3500);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div className="flex flex-col items-center py-8 text-center" role="status">
      <span className="relative flex size-14 items-center justify-center rounded-2xl bg-brand-400/10 text-brand-400">
        <Sparkles className="size-6 animate-pulse" aria-hidden="true" />
      </span>
      <p className="mt-4 font-semibold text-fg">{steps[index]}</p>
      <p className="mt-1 text-sm text-muted">This usually takes 20–60 seconds.</p>
    </div>
  );
}

/** Asks for optional wishes, then runs the AI generation with a progress view. */
export function GeneratePlanDialog({ open, onClose, title, placeholder, steps, onGenerate, isGenerating }) {
  const [notes, setNotes] = useState('');

  return (
    <Modal open={open} onClose={isGenerating ? () => {} : onClose} title={title} description="Your saved fitness profile is used automatically.">
      {isGenerating ? (
        <Progress steps={steps} />
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onGenerate(notes);
          }}
          className="space-y-4"
        >
          <Textarea label="Anything else? (optional)" rows={3} maxLength={300} placeholder={placeholder} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" icon={Sparkles}>
              Generate plan
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
