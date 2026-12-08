import { z } from "zod";

/**
 * Domain model for a recipe suggestion.
 *
 * The Zod schema is the single source of truth: the outbound LLM adapter sends it
 * to the model as the structured-output contract, and the application layer
 * re-validates every response against it before it reaches the UI.
 */
export const DifficultySchema = z.enum(["easy", "medium", "hard"]);

export const RecipeIngredientSchema = z.object({
  name: z.string().describe("Ingredient name, e.g. 'eggs'"),
  quantity: z.string().describe("Human-readable amount, e.g. '2 large' or '200 g'"),
  fromFridge: z
    .boolean()
    .describe("true if the user listed this ingredient, false if it is a pantry staple or must be bought"),
});

export const RecipeSchema = z.object({
  title: z.string(),
  summary: z.string().describe("One or two sentences that sell the dish"),
  cuisine: z.string(),
  difficulty: DifficultySchema,
  prepMinutes: z.number().int(),
  cookMinutes: z.number().int(),
  servings: z.number().int(),
  ingredients: z.array(RecipeIngredientSchema),
  missingIngredients: z
    .array(z.string())
    .describe("Ingredients the user does NOT have and would need to buy (excluding basic pantry staples)"),
  steps: z.array(z.string()).describe("Ordered cooking steps, one action per step"),
  tags: z.array(z.string()).describe("Short labels such as 'vegetarian', 'one-pan', 'quick'"),
});

export const RecipeSuggestionsSchema = z.object({
  recipes: z.array(RecipeSchema),
});

export type Difficulty = z.infer<typeof DifficultySchema>;
export type RecipeIngredient = z.infer<typeof RecipeIngredientSchema>;
export type Recipe = z.infer<typeof RecipeSchema>;
export type RecipeSuggestions = z.infer<typeof RecipeSuggestionsSchema>;

export const DIETARY_PREFERENCES = [
  "vegetarian",
  "vegan",
  "gluten-free",
  "dairy-free",
  "low-carb",
  "high-protein",
] as const;
export type DietaryPreference = (typeof DIETARY_PREFERENCES)[number];

export interface RecipeRequest {
  ingredients: string[];
  dietary: DietaryPreference[];
  maxRecipes: number;
}
