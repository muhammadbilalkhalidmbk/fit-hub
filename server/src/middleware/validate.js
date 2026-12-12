import { ApiError } from '../utils/ApiError.js';

/**
 * Validates `req[source]` against a Zod schema. On success the parsed
 * (trimmed / coerced) data replaces the original; on failure responds 400
 * with a `{ field: message }` map the frontend can show next to inputs.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.') || 'form';
        errors[field] ??= issue.message;
      }
      throw ApiError.badRequest('Please fix the highlighted fields', errors);
    }

    if (source === 'query') {
      // req.query is a read-only getter in Express 5, so expose parsed values separately.
      req.validatedQuery = result.data;
    } else {
      req[source] = result.data;
    }
    next();
  };
}
