import Anthropic, { CredentialsError } from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { ClaudeRecipeGenerator } from "@/adapters/outbound/claude-recipe-generator";
import {
  GenerationRefusedError,
  GeneratorUnavailableError,
  InvalidModelOutputError,
} from "@/core/domain/errors";
import { sampleRecipe } from "./fixtures";

const request = { ingredients: ["eggs", "spinach"], dietary: [], maxRecipes: 1 };

function clientWith(parse: ReturnType<typeof vi.fn>): Anthropic {
  return { beta: { messages: { parse } } } as unknown as Anthropic;
}

describe("ClaudeRecipeGenerator", () => {
  it("sends the structured-output contract and returns parsed_output", async () => {
    const parsed = { recipes: [sampleRecipe()] };
    const parse = vi.fn().mockResolvedValue({ stop_reason: "end_turn", parsed_output: parsed });

    const result = await new ClaudeRecipeGenerator({ client: clientWith(parse) }).generate(request);

    expect(result).toBe(parsed);
    const params = parse.mock.calls[0][0];
    expect(params.model).toBe("claude-opus-5-5");
    expect(params.output_config.format.type).toBe("json_schema");
    expect(params.fallbacks).toBe("default");
    expect(params.messages[0].content).toContain("<fridge>");
  });

  it("maps a refusal stop reason to GenerationRefusedError", async () => {
    const parse = vi.fn().mockResolvedValue({ stop_reason: "refusal", parsed_output: null });
    await expect(
      new ClaudeRecipeGenerator({ client: clientWith(parse) }).generate(request),
    ).rejects.toBeInstanceOf(GenerationRefusedError);
  });

  it("maps a missing parsed_output to InvalidModelOutputError", async () => {
    const parse = vi.fn().mockResolvedValue({ stop_reason: "end_turn", parsed_output: null });
    await expect(
      new ClaudeRecipeGenerator({ client: clientWith(parse) }).generate(request),
    ).rejects.toBeInstanceOf(InvalidModelOutputError);
  });

  it("explains missing credentials instead of a generic failure", async () => {
    const parse = vi.fn().mockRejectedValue(new CredentialsError("Could not resolve authentication method."));
    const error = (await new ClaudeRecipeGenerator({ client: clientWith(parse) })
      .generate(request)
      .catch((e: unknown) => e)) as GeneratorUnavailableError;
    expect(error).toBeInstanceOf(GeneratorUnavailableError);
    expect(error.message).toMatch(/ANTHROPIC_API_KEY/);
    expect(error.retryable).toBe(false);
  });

  it("maps SDK errors to GeneratorUnavailableError", async () => {
    const parse = vi.fn().mockRejectedValue(new Error("socket hang up"));
    await expect(
      new ClaudeRecipeGenerator({ client: clientWith(parse) }).generate(request),
    ).rejects.toBeInstanceOf(GeneratorUnavailableError);
  });
});
