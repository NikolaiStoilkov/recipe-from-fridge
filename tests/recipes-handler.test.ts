import { describe, expect, it } from "vitest";
import { createRecipesHandler } from "@/adapters/inbound/http/recipes-handler";
import { FakeRecipeGenerator } from "@/adapters/outbound/fake-recipe-generator";
import { SuggestRecipesUseCase } from "@/core/application/suggest-recipes";
import { GenerationRefusedError } from "@/core/domain/errors";

const post = (body: unknown) =>
  new Request("http://test/api/recipes", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const handler = createRecipesHandler(new SuggestRecipesUseCase(new FakeRecipeGenerator()));

describe("POST /api/recipes", () => {
  it("returns recipes for a valid request", async () => {
    const res = await handler(post({ ingredients: ["eggs", "rice"], maxRecipes: 2 }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.recipes).toHaveLength(2);
    expect(json.ingredients).toEqual(["eggs", "rice"]);
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await handler(post("{not json"));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_INPUT");
  });

  it("returns 400 for an empty ingredient list", async () => {
    const res = await handler(post({ ingredients: [] }));
    expect(res.status).toBe(400);
  });

  it("returns 422 when the model refuses", async () => {
    const refusing = createRecipesHandler({
      execute: async () => {
        throw new GenerationRefusedError("nope");
      },
    });
    const res = await refusing(post({ ingredients: ["eggs"] }));
    expect(res.status).toBe(422);
    expect((await res.json()).error.retryable).toBe(false);
  });
});
