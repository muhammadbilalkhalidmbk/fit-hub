import axios from 'axios';

/** Axios instance for the backend. Auth is an httpOnly cookie, sent automatically. */
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

/** Human-readable message for any request error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || fallback;
}

/** `{ field: message }` map returned by the API's validation layer. */
export function getFieldErrors(error) {
  return error?.response?.data?.errors ?? {};
}

/**
 * Builds multipart form data for requests that include an image.
 * Arrays become comma-separated strings; null/undefined values are skipped.
 */
export function toFormData(values) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null) continue;
    if (value instanceof File) formData.append(key, value);
    else if (Array.isArray(value)) formData.append(key, value.join(','));
    else formData.append(key, String(value));
  }
  return formData;
}
