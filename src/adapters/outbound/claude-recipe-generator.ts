import Anthropic, { CredentialsError } from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import {
  GenerationRefusedError,
  GeneratorUnavailableError,
  InvalidModelOutputError,
} from "@/core/domain/errors";
import { RecipeSuggestionsSchema, type RecipeRequest } from "@/core/domain/recipe";
import type { RecipeGenerator } from "@/core/ports/recipe-generator";
import { buildRecipeUserMessage, RECIPE_SYSTEM_PROMPT } from "./recipe-prompt";

export interface ClaudeRecipeGeneratorOptions {
  model?: string;
  client?: Anthropic;
}

/**
 * Driven adapter that implements RecipeGenerator with Claude structured outputs.
 * `output_config.format` constrains the response to the domain JSON schema, and
 * `messages.parse` returns it already validated as `parsed_output`.
 */
export class ClaudeRecipeGenerator implements RecipeGenerator {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(options: ClaudeRecipeGeneratorOptions = {}) {
    this.client = options.client ?? new Anthropic();
    this.model = options.model ?? "claude-opus-5-5";
  }

  async generate(request: RecipeRequest): Promise<unknown> {
    let response;
    try {
      response = await this.client.beta.messages.parse({
        model: this.model,
        max_tokens: 16000,
        // Recipes are a light task: low effort keeps latency down.
        output_config: { effort: "low", format: betaZodOutputFormat(RecipeSuggestionsSchema) },
        // If the model declines on policy grounds, let the API retry on its default fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: RECIPE_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: buildRecipeUserMessage(request) }],
      });
    } catch (error) {
      throw mapSdkError(error);
    }

    if (response.stop_reason === "refusal") {
      throw new GenerationRefusedError("The model declined to suggest recipes for this request.");
    }
    if (response.stop_reason === "max_tokens") {
      throw new InvalidModelOutputError("The model ran out of output tokens before finishing.");
    }
    if (!response.parsed_output) {
      throw new InvalidModelOutputError("The model response could not be parsed as recipes.");
    }
    return response.parsed_output;
  }
}

function mapSdkError(error: unknown): Error {
  // Log the real cause server-side; the client only gets the mapped domain error.
  console.error("[ClaudeRecipeGenerator]", error);
  if (error instanceof CredentialsError) {
    return new GeneratorUnavailableError(
      "No Claude credentials found. Run `ant auth login` or set ANTHROPIC_API_KEY in .env.local, then restart the server.",
      false,
    );
  }
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return new GeneratorUnavailableError("The Claude API rejected the credentials (invalid or revoked API key).", false);
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new GeneratorUnavailableError("Could not connect to the Claude API. Check your network connection.");
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new GeneratorUnavailableError("Too many requests right now — try again in a moment.");
  }
  if (error instanceof Anthropic.BadRequestError) {
    return new GeneratorUnavailableError(`The model rejected the request: ${error.message}`, false);
  }
  if (error instanceof Anthropic.APIError) {
    return new GeneratorUnavailableError(`The model provider returned an error (${error.status ?? "network"}).`);
  }
  return new GeneratorUnavailableError("The recipe service failed unexpectedly. Check the server logs.");
}
