"use client";

import { useRef, useState } from "react";
import { IngredientInput } from "@/components/IngredientInput";
import { RecipeCard, RecipeCardSkeleton } from "@/components/RecipeCard";
import { DIETARY_PREFERENCES, type Recipe } from "@/core/domain/recipe";
import { fetchRecipes, RecipesApiError } from "@/ui/recipes-client";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; recipes: Recipe[] }
  | { status: "error"; message: string; retryable: boolean };

export default function Home() {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [dietary, setDietary] = useState<string[]>([]);
  const [maxRecipes, setMaxRecipes] = useState(3);
  const [state, setState] = useState<State>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  const loading = state.status === "loading";

  async function submit() {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: "loading" });
    try {
      const result = await fetchRecipes({ ingredients, dietary, maxRecipes }, controller.signal);
      setState({ status: "success", recipes: result.recipes });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      const e = error instanceof RecipesApiError ? error : null;
      setState({
        status: "error",
        message: e?.message ?? "Something went wrong.",
        retryable: e?.retryable ?? true,
      });
    }
  }

  const toggleDiet = (d: string) =>
    setDietary((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">What&apos;s in your fridge?</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          List what you have and get recipes you can cook tonight.
        </p>
      </header>

      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (ingredients.length && !loading) submit();
        }}
      >
        <IngredientInput value={ingredients} onChange={setIngredients} disabled={loading} />

        <fieldset className="flex flex-wrap gap-2" disabled={loading}>
          <legend className="sr-only">Dietary preferences</legend>
          {DIETARY_PREFERENCES.map((d) => (
            <button
              type="button"
              key={d}
              aria-pressed={dietary.includes(d)}
              onClick={() => toggleDiet(d)}
              className={`rounded-full border px-3 py-1 text-sm capitalize transition ${
                dietary.includes(d)
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-zinc-300 hover:border-emerald-500 dark:border-zinc-700"
              }`}
            >
              {d}
            </button>
          ))}
        </fieldset>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            Recipes
            <select
              value={maxRecipes}
              disabled={loading}
              onChange={(e) => setMaxRecipes(Number(e.target.value))}
              className="rounded-md border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={!ingredients.length || loading}
            className="rounded-xl bg-emerald-600 px-5 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Cooking up ideas…" : "Suggest recipes"}
          </button>
          {loading && (
            <button type="button" onClick={() => { abortRef.current?.abort(); setState({ status: "idle" }); }} className="text-sm text-zinc-500 underline">
              Cancel
            </button>
          )}
        </div>
      </form>

      <section aria-live="polite" aria-busy={loading}>
        {state.status === "error" && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100">
            <span>{state.message}</span>
            {state.retryable && (
              <button onClick={submit} className="rounded-lg bg-rose-600 px-3 py-1 text-sm text-white hover:bg-rose-700">
                Try again
              </button>
            )}
          </div>
        )}

        {state.status === "idle" && (
          <p className="text-center text-zinc-500">Your recipes will appear here.</p>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {loading && Array.from({ length: maxRecipes }, (_, i) => <RecipeCardSkeleton key={i} />)}
          {state.status === "success" &&
            state.recipes.map((recipe) => <RecipeCard key={recipe.title} recipe={recipe} />)}
        </div>
      </section>
    </main>
  );
}
