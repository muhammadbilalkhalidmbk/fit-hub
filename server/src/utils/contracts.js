/**
 * Design-by-contract helpers: preconditions, postconditions and invariants.
 * A broken contract is a programming error, so it throws a dedicated error
 * type that the global error handler reports as a server error.
 */

export class ContractViolationError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
}

export class PreconditionError extends ContractViolationError {
  constructor(message) {
    super('precondition', message);
    this.name = 'PreconditionError';
  }
}

export class PostconditionError extends ContractViolationError {
  constructor(message) {
    super('postcondition', message);
    this.name = 'PostconditionError';
  }
}

export class InvariantError extends ContractViolationError {
  constructor(message) {
    super('invariant', message);
    this.name = 'InvariantError';
  }
}

/** Throws `ErrorType` with `message` unless `condition` is truthy. */
function check(ErrorType, condition, message) {
  if (!condition) throw new ErrorType(message);
}

/** Precondition: what the caller must guarantee before calling a method. */
export const requires = (condition, message) => check(PreconditionError, condition, message);

/** Postcondition: what a method guarantees to its caller when it returns. */
export const ensures = (condition, message) => check(PostconditionError, condition, message);

/** Invariant: a rule that must hold for an object or data set at all times. */
export const invariant = (condition, message) => check(InvariantError, condition, message);
