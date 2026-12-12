import { useId, useState } from 'react';

/**
 * Minimal form state helper.
 *   const form = useForm({ email: '' });
 *   <Input label="Email" {...form.register('email')} />
 * `register` wires value, onChange, a unique id and the field's error message.
 */
export function useForm(initialValues) {
  const formId = useId();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  const setValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  };

  const register = (name) => ({
    id: `${formId}-${name}`,
    name,
    value: values[name] ?? '',
    error: errors[name],
    onChange: (event) => setValue(name, event.target.value),
  });

  const reset = (next = initialValues) => {
    setValues(next);
    setErrors({});
  };

  return { values, setValues, setValue, errors, setErrors, register, reset };
}
