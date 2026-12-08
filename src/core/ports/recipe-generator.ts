import type { RecipeRequest, RecipeSuggestions } from "../domain/recipe";

/**
 * Outbound (driven) port: anything that can turn a normalized request into recipes.
 * Implemented by the Claude adapter in production and by a fake in tests/offline dev.
 *
 * Implementations must throw only DomainError subclasses.
 * They may return loosely-typed data; the application layer re-validates it.
 */
export interface RecipeGenerator {
  generate(request: RecipeRequest): Promise<unknown>;
}

export type { RecipeSuggestions };
