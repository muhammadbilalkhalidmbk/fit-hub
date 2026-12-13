# Error handling and logging

## Custom exceptions

| Class | File | Meaning | Becomes |
|---|---|---|---|
| `ApiError` (+ factories) | `server/src/utils/ApiError.js` | The request is wrong: validation, missing record, permission, conflict | JSON response with the same status (400/401/403/404/409) |
| `ProviderError` | `server/src/services/ai/providers.js` | One AI provider failed; `retryable` says whether to try the next model | caught inside `aiClient.generate`; after all fail, an `ApiError` 503 |
| `ContractViolationError` → `PreconditionError`, `PostconditionError`, `InvariantError` | `server/src/utils/contracts.js` | A programming error: a contract was broken | 500 with a generic message; details only in the log |

## Where errors are handled

1. **Throw close to the problem.** Controllers and services throw `ApiError`.
2. **Validate early.** `server/src/middleware/validate.js` runs Zod schemas and turns
   failures into a 400 with a `{ field: message }` map.
3. **One global handler.** `server/src/middleware/error.js` maps every error to JSON:
   `ApiError` keeps its status and message; Mongoose `CastError` → 400; duplicate key
   (11000) → 409 naming the field; `VersionError` → 409 "refresh and try again";
   malformed JSON → 400; anything unexpected → generic 500, details hidden from the client.
4. **Roll back on failure.** `placeOrder` restocks and releases the coupon if a later
   step fails; user registration removes the account if the trainer profile cannot be created.

## No empty catch blocks

Earlier versions swallowed some errors (failed file clean-up, rejected login tokens).
These now log at an appropriate level (`warn` or `debug`) and carry on. The code-metrics
script counts empty `catch` handlers: **5 before, 0 after** (`docs/quality/`).

## Logging

`server/src/utils/logger.js` provides `createLogger(scope)` with four levels:

| Level | Java `java.util.logging` equivalent | Used for |
|---|---|---|
| `debug` | FINE | detail useful when developing |
| `info` | INFO | normal events ("API running", "created N follow-ups") |
| `warn` | WARNING | something went wrong but the app continues |
| `error` | SEVERE | an operation failed |

`LOG_LEVEL` (`debug`, `info`, `warn`, `error`, `silent`) controls the threshold. Warnings
and errors go to stderr. Application code does not call `console.*` (14 calls before,
3 after – all in the one-off seed script, which prints to the terminal on purpose).
