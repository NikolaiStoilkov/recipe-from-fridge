import { createRecipesHandler } from "@/adapters/inbound/http/recipes-handler";
import { getSuggestRecipes } from "@/composition/container";

export async function POST(request: Request) {
  return createRecipesHandler(getSuggestRecipes())(request);
}
