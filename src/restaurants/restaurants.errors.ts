// Domain errors for restaurants. The service throws these; the global
// AllExceptionsFilter turns each into the right status code. Keeping them as
// plain Error subclasses keeps the service free of @nestjs/common.

/** The referenced restaurant does not exist. -> 404 */
export class RestaurantNotFoundError extends Error {
  constructor(id: number) {
    super(`Restaurant ${id} was not found.`);
    this.name = 'RestaurantNotFoundError';
  }
}

/**
 * The restaurant exists but is not accepting orders right now. -> 409
 *
 * This is a state refusal, not a malformed request: the body was fine, the
 * current state of the restaurant refused it. A 409 tells the client to
 * re-read the restaurant and pick another, not to fix a request that is
 * already correct.
 */
export class RestaurantClosedError extends Error {
  constructor(id: number) {
    super(`Restaurant ${id} is not accepting orders right now.`);
    this.name = 'RestaurantClosedError';
  }
}
