import {
  DomainError,
  GenerationRefusedError,
  GeneratorUnavailableError,
  InvalidInputError,
  InvalidModelOutputError,
} from "@/core/domain/errors";
import type { SuggestRecipes } from "@/core/ports/suggest-recipes";

export interface ApiErrorBody {
  error: { code: string; message: string; retryable: boolean };
}

/**
 * Driving adapter: translates HTTP <-> the SuggestRecipes inbound port.
 * Framework-agnostic (Web Request/Response), so it is unit-testable without Next.js.
 */
export function createRecipesHandler(suggestRecipes: SuggestRecipes) {
  return async function handle(request: Request): Promise<Response> {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(new InvalidInputError("Request body must be valid JSON."));
    }

    if (!isObject(body)) {
      return errorResponse(new InvalidInputError("Request body must be a JSON object."));
    }

    try {
      const result = await suggestRecipes.execute({
        ingredients: body.ingredients as string[],
        dietary: Array.isArray(body.dietary) ? (body.dietary as string[]) : undefined,
        maxRecipes: typeof body.maxRecipes === "number" ? body.maxRecipes : undefined,
      });
      return Response.json(result);
    } catch (error) {
      if (error instanceof DomainError) return errorResponse(error);
      console.error("Unexpected error in recipes handler", error);
      return Response.json(
        { error: { code: "INTERNAL", message: "Something went wrong.", retryable: true } } satisfies ApiErrorBody,
        { status: 500 },
      );
    }
  };
}

function errorResponse(error: DomainError): Response {
  const status =
    error instanceof InvalidInputError
      ? 400
      : error instanceof GenerationRefusedError
        ? 422
        : error instanceof InvalidModelOutputError
          ? 502
          : 503;
  const retryable =
    error instanceof GeneratorUnavailableError
      ? error.retryable
      : error instanceof InvalidModelOutputError;
  const body: ApiErrorBody = { error: { code: error.code, message: error.message, retryable } };
  return Response.json(body, { status });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
