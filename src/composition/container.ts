import { ClaudeRecipeGenerator } from "@/adapters/outbound/claude-recipe-generator";
import { FakeRecipeGenerator } from "@/adapters/outbound/fake-recipe-generator";
import { SuggestRecipesUseCase } from "@/core/application/suggest-recipes";
import type { RecipeGenerator } from "@/core/ports/recipe-generator";
import type { SuggestRecipes } from "@/core/ports/suggest-recipes";

/** Composition root: the only place that knows which adapter plugs into which port. */
function createGenerator(env: NodeJS.ProcessEnv): RecipeGenerator {
  if (env.RECIPE_GENERATOR === "fake") {
    return new FakeRecipeGenerator(Number(env.FAKE_LATENCY_MS ?? 0));
  }
  return new ClaudeRecipeGenerator({ model: env.CLAUDE_MODEL || undefined });
}

let instance: SuggestRecipes | undefined;

export function getSuggestRecipes(): SuggestRecipes {
  instance ??= new SuggestRecipesUseCase(createGenerator(process.env));
  return instance;
}
