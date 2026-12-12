import { clsx } from 'clsx';
import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

const controlBase =
  'block w-full rounded-lg border bg-surface text-base text-fg shadow-sm transition placeholder:text-ink-400 focus:outline-none focus:ring-2 disabled:bg-surface-3 disabled:text-muted sm:text-sm';

const controlState = (error) =>
  error
    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/30'
    : 'border-line-strong focus:border-brand-600 focus:ring-brand-300/60';

/** Label + control + hint/error, wired together for screen readers. */
function Field({ id, label, hint, error, required, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg-soft">
          {label}
          {required && <span className="ml-0.5 text-red-400" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function useFieldIds(id, error, hint) {
  const fallbackId = useId();
  const fieldId = id ?? fallbackId;
  const describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;
  return { fieldId, describedBy };
}

export function Input({ id, label, hint, error, required, icon: Icon, className, inputClassName, ...props }) {
  const { fieldId, describedBy } = useFieldIds(id, error, hint);
  return (
    <Field id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
        )}
        <input
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={clsx(controlBase, controlState(error), 'h-11 px-3.5', Icon && 'pl-10', inputClassName)}
          {...props}
        />
      </div>
    </Field>
  );
}

export function Textarea({ id, label, hint, error, required, className, rows = 4, ...props }) {
  const { fieldId, describedBy } = useFieldIds(id, error, hint);
  return (
    <Field id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={clsx(controlBase, controlState(error), 'px-3.5 py-2.5 leading-relaxed')}
        {...props}
      />
    </Field>
  );
}

/** `options` is `[{ value, label }]`; `placeholder` adds an empty first option. */
export function Select({ id, label, hint, error, required, options, placeholder, className, ...props }) {
  const { fieldId, describedBy } = useFieldIds(id, error, hint);
  return (
    <Field id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={clsx(controlBase, controlState(error), 'h-11 cursor-pointer appearance-none pr-10 pl-3.5')}
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      </div>
    </Field>
  );
}

/** Accessible on/off switch. */
export function Toggle({ checked, onChange, label, description, disabled }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-fg-soft">
          {label}
        </label>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={clsx(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-50',
          checked ? 'bg-brand-500' : 'bg-line-strong',
        )}
      >
        <span
          className={clsx(
            'inline-block size-5 rounded-full bg-white shadow transition-transform duration-200',
            checked ? 'translate-x-5.5' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}
