import type { ApiErrorBody } from "@/adapters/inbound/http/recipes-handler";
import type { SuggestRecipesResult } from "@/core/ports/suggest-recipes";

export class RecipesApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

export async function fetchRecipes(
  input: { ingredients: string[]; dietary: string[]; maxRecipes: number },
  signal?: AbortSignal,
): Promise<SuggestRecipesResult> {
  let res: Response;
  try {
    res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal,
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new RecipesApiError("You appear to be offline. Check your connection.", "NETWORK", true);
  }

  const json = (await res.json().catch(() => null)) as SuggestRecipesResult | ApiErrorBody | null;
  if (!res.ok || !json || "error" in json) {
    const err = json && "error" in json ? json.error : null;
    throw new RecipesApiError(
      err?.message ?? `Unexpected response (${res.status}).`,
      err?.code ?? "UNKNOWN",
      err?.retryable ?? true,
    );
  }
  return json;
}
