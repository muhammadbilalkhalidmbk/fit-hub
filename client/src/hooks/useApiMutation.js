import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '../lib/api';

/**
 * useMutation with the app's standard behaviour: refresh related queries,
 * show a success toast, and on failure show the error (and field errors on `form`).
 */
export function useApiMutation(mutationFn, { successMessage, invalidate = [], onSuccess, form } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: async (data, variables) => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (successMessage) {
        toast.success(typeof successMessage === 'function' ? successMessage(data, variables) : successMessage);
      }
      onSuccess?.(data, variables);
    },
    onError: (error) => {
      form?.setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    },
  });
}
