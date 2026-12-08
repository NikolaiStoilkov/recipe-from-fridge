import { describe, expect, it, vi } from "vitest";
import { SuggestRecipesUseCase } from "@/core/application/suggest-recipes";
import { InvalidInputError, InvalidModelOutputError } from "@/core/domain/errors";
import type { RecipeGenerator } from "@/core/ports/recipe-generator";
import { sampleRecipe } from "./fixtures";

const generatorReturning = (value: unknown): RecipeGenerator => ({
  generate: vi.fn().mockResolvedValue(value),
});

describe("SuggestRecipesUseCase", () => {
  it("normalizes ingredients before calling the generator", async () => {
    const generator = generatorReturning({ recipes: [sampleRecipe()] });
    const useCase = new SuggestRecipesUseCase(generator);

    const result = await useCase.execute({ ingredients: ["  Eggs ", "eggs", "", "Baby   Spinach"] });

    expect(generator.generate).toHaveBeenCalledWith({
      ingredients: ["eggs", "baby spinach"],
      dietary: [],
      maxRecipes: 3,
    });
    expect(result.ingredients).toEqual(["eggs", "baby spinach"]);
    expect(result.recipes).toHaveLength(1);
  });

  it("rejects an empty ingredient list", async () => {
    const useCase = new SuggestRecipesUseCase(generatorReturning({ recipes: [] }));
    await expect(useCase.execute({ ingredients: ["   "] })).rejects.toBeInstanceOf(InvalidInputError);
  });

  it("rejects unknown dietary preferences", async () => {
    const useCase = new SuggestRecipesUseCase(generatorReturning({ recipes: [] }));
    await expect(
      useCase.execute({ ingredients: ["eggs"], dietary: ["carnivore"] }),
    ).rejects.toThrow(/carnivore/);
  });

  it("rejects out-of-range maxRecipes", async () => {
    const useCase = new SuggestRecipesUseCase(generatorReturning({ recipes: [] }));
    await expect(useCase.execute({ ingredients: ["eggs"], maxRecipes: 9 })).rejects.toBeInstanceOf(
      InvalidInputError,
    );
  });

  it("caps the number of recipes at maxRecipes", async () => {
    const generator = generatorReturning({
      recipes: [sampleRecipe(), sampleRecipe({ title: "B" }), sampleRecipe({ title: "C" })],
    });
    const result = await new SuggestRecipesUseCase(generator).execute({
      ingredients: ["eggs"],
      maxRecipes: 2,
    });
    expect(result.recipes.map((r) => r.title)).toEqual(["Spinach & Feta Omelette", "B"]);
  });

  it("treats schema-violating model output as an upstream error", async () => {
    const generator = generatorReturning({ recipes: [{ title: "No steps" }] });
    await expect(
      new SuggestRecipesUseCase(generator).execute({ ingredients: ["eggs"] }),
    ).rejects.toBeInstanceOf(InvalidModelOutputError);
  });

  it("treats an empty recipe list as an upstream error", async () => {
    await expect(
      new SuggestRecipesUseCase(generatorReturning({ recipes: [] })).execute({ ingredients: ["eggs"] }),
    ).rejects.toBeInstanceOf(InvalidModelOutputError);
  });
});
