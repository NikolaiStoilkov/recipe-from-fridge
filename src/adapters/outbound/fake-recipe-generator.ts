import type { Recipe, RecipeRequest } from "@/core/domain/recipe";
import type { RecipeGenerator } from "@/core/ports/recipe-generator";

const TEMPLATES: Array<Pick<Recipe, "cuisine" | "difficulty"> & { prefix: string; technique: string }> = [
  { prefix: "Quick", technique: "Stir-fry", cuisine: "Asian-inspired", difficulty: "easy" },
  { prefix: "Rustic", technique: "Traybake", cuisine: "Mediterranean", difficulty: "easy" },
  { prefix: "Hearty", technique: "Soup", cuisine: "Comfort food", difficulty: "medium" },
  { prefix: "Crispy", technique: "Fritters", cuisine: "Home-style", difficulty: "medium" },
  { prefix: "Fancy", technique: "Risotto", cuisine: "Italian", difficulty: "hard" },
];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Deterministic generator for offline development, demos and E2E tests.
 * Enabled with RECIPE_GENERATOR=fake. Set FAKE_LATENCY_MS to exercise loading states.
 */
export class FakeRecipeGenerator implements RecipeGenerator {
  constructor(private readonly latencyMs = 0) {}

  async generate(request: RecipeRequest): Promise<unknown> {
    if (this.latencyMs > 0) await new Promise((r) => setTimeout(r, this.latencyMs));
    const main = request.ingredients.slice(0, 3);

    const recipes: Recipe[] = TEMPLATES.slice(0, request.maxRecipes).map((t, i) => ({
      title: `${t.prefix} ${main.map(capitalize).join(" & ")} ${t.technique}`,
      summary: `A ${t.difficulty} ${t.technique.toLowerCase()} built around ${main.join(", ")}.`,
      cuisine: t.cuisine,
      difficulty: t.difficulty,
      prepMinutes: 10 + i * 5,
      cookMinutes: 15 + i * 10,
      servings: 2,
      ingredients: [
        ...request.ingredients.map((name) => ({ name, quantity: "to taste", fromFridge: true })),
        { name: "olive oil", quantity: "1 tbsp", fromFridge: false },
      ],
      missingIngredients: i === 0 ? [] : ["fresh herbs"],
      steps: [
        "Prep and chop all ingredients.",
        `Start the ${t.technique.toLowerCase()} over medium heat.`,
        "Season, taste and adjust.",
        "Serve warm.",
      ],
      tags: [...request.dietary, t.technique.toLowerCase()],
    }));

    return { recipes };
  }
}
