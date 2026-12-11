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

export function requires(condition, message) {
  if (!condition) throw new PreconditionError(message);
}

export function ensures(condition, message) {
  if (!condition) throw new PostconditionError(message);
}

export function invariant(condition, message) {
  if (!condition) throw new InvariantError(message);
}
