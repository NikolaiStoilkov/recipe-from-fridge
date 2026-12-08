import { InvalidInputError } from "./errors";

export const MIN_INGREDIENTS = 1;
export const MAX_INGREDIENTS = 30;
export const MAX_INGREDIENT_LENGTH = 60;

/**
 * Normalizes a raw ingredient list coming from the user:
 * trims, lower-cases, collapses whitespace, drops empties and duplicates.
 * Throws InvalidInputError when the list cannot produce a useful prompt.
 */
export function normalizeIngredients(raw: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    const cleaned = item.trim().toLowerCase().replace(/\s+/g, " ");
    if (!cleaned) continue;
    if (cleaned.length > MAX_INGREDIENT_LENGTH) {
      throw new InvalidInputError(
        `Ingredient "${cleaned.slice(0, 20)}…" is longer than ${MAX_INGREDIENT_LENGTH} characters.`,
      );
    }
    if (seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
  }

  if (result.length < MIN_INGREDIENTS) {
    throw new InvalidInputError("Add at least one ingredient.");
  }
  if (result.length > MAX_INGREDIENTS) {
    throw new InvalidInputError(`Use at most ${MAX_INGREDIENTS} ingredients.`);
  }
  return result;
}
