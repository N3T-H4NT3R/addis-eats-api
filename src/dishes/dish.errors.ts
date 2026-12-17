/** The referenced dish does not exist. -> 404 */
export class DishNotFoundError extends Error {
  constructor(id: number) {
    super(`Dish ${id} was not found.`);
    this.name = 'DishNotFoundError';
  }
}

/**
 * The dish exists but belongs to a different restaurant. -> 422
 *
 * The request was well-formed and every id is real, but the relationship
 * between them is impossible: this dish is not on that restaurant's menu.
 * 422 (not 404, not 409) says "I understood you, and what you asked for
 * cannot be done with the things you named."
 */
export class DishNotOnMenuError extends Error {
  constructor(dishId: number, restaurantId: number) {
    super(
      `Dish ${dishId} is not on the menu of restaurant ${restaurantId}.`,
    );
    this.name = 'DishNotOnMenuError';
  }
}
