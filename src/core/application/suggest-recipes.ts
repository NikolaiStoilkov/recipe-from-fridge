import { normalizeIngredients } from "../domain/ingredients";
import { InvalidInputError, InvalidModelOutputError } from "../domain/errors";
import {
  DIETARY_PREFERENCES,
  RecipeSuggestionsSchema,
  type DietaryPreference,
  type RecipeRequest,
} from "../domain/recipe";
import type { RecipeGenerator } from "../ports/recipe-generator";
import type {
  SuggestRecipes,
  SuggestRecipesCommand,
  SuggestRecipesResult,
} from "../ports/suggest-recipes";

export const DEFAULT_MAX_RECIPES = 3;
export const MAX_RECIPES_LIMIT = 5;

export class SuggestRecipesUseCase implements SuggestRecipes {
  constructor(private readonly generator: RecipeGenerator) {}

  async execute(command: SuggestRecipesCommand): Promise<SuggestRecipesResult> {
    const request = this.toRequest(command);
    const raw = await this.generator.generate(request);

    const parsed = RecipeSuggestionsSchema.safeParse(raw);
    if (!parsed.success) {
      throw new InvalidModelOutputError(
        `Model output did not match the recipe schema: ${parsed.error.issues[0]?.message ?? "unknown issue"}`,
      );
    }

    const recipes = parsed.data.recipes.slice(0, request.maxRecipes);
    if (recipes.length === 0) {
      throw new InvalidModelOutputError("The model returned no recipes.");
    }
    return { ingredients: request.ingredients, recipes };
  }

  private toRequest(command: SuggestRecipesCommand): RecipeRequest {
    if (!Array.isArray(command.ingredients)) {
      throw new InvalidInputError("`ingredients` must be an array of strings.");
    }
    const ingredients = normalizeIngredients(
      command.ingredients.filter((i): i is string => typeof i === "string"),
    );

    const dietary = (command.dietary ?? []).map((d) => d.trim().toLowerCase());
    const unknown = dietary.filter(
      (d) => !(DIETARY_PREFERENCES as readonly string[]).includes(d),
    );
    if (unknown.length > 0) {
      throw new InvalidInputError(`Unknown dietary preference(s): ${unknown.join(", ")}`);
    }

    const maxRecipes = command.maxRecipes ?? DEFAULT_MAX_RECIPES;
    if (!Number.isInteger(maxRecipes) || maxRecipes < 1 || maxRecipes > MAX_RECIPES_LIMIT) {
      throw new InvalidInputError(`maxRecipes must be an integer between 1 and ${MAX_RECIPES_LIMIT}.`);
    }

    return {
      ingredients,
      dietary: [...new Set(dietary)] as DietaryPreference[],
      maxRecipes,
    };
  }
}
