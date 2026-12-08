import type { Recipe } from "@/core/domain/recipe";

export const sampleRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  title: "Spinach & Feta Omelette",
  summary: "A fluffy omelette packed with greens.",
  cuisine: "Mediterranean",
  difficulty: "easy",
  prepMinutes: 5,
  cookMinutes: 8,
  servings: 1,
  ingredients: [
    { name: "eggs", quantity: "3", fromFridge: true },
    { name: "spinach", quantity: "1 handful", fromFridge: true },
    { name: "olive oil", quantity: "1 tsp", fromFridge: false },
  ],
  missingIngredients: [],
  steps: ["Whisk the eggs.", "Wilt the spinach.", "Cook the omelette."],
  tags: ["vegetarian", "quick"],
  ...overrides,
});
