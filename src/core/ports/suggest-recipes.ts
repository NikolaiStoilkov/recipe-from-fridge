import type { Recipe } from "../domain/recipe";

/** Inbound (driving) port: what the UI/API layer is allowed to ask the core. */
export interface SuggestRecipesCommand {
  ingredients: string[];
  dietary?: string[];
  maxRecipes?: number;
}

export interface SuggestRecipesResult {
  ingredients: string[];
  recipes: Recipe[];
}

export interface SuggestRecipes {
  execute(command: SuggestRecipesCommand): Promise<SuggestRecipesResult>;
}
