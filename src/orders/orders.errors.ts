/** The referenced order does not exist. -> 404 */
export class OrderNotFoundError extends Error {
  constructor(id: number) {
    super(`Order ${id} was not found.`);
    this.name = 'OrderNotFoundError';
  }
}

/**
 * The order cannot move from its current status to the requested one. -> 409
 *
 * The PATCH body was valid — `status` is a genuine member of the union — so a
 * 400 would mislead the client into fixing a request that has nothing wrong
 * with it. What refused the call was the order's current state. A 409 tells
 * the client to re-read the order and stop retrying the same transition.
 */
export class InvalidTransitionError extends Error {
  constructor(from: string, to: string) {
    super(`An order cannot transition from ${from} to ${to}.`);
    this.name = 'InvalidTransitionError';
  }
}
