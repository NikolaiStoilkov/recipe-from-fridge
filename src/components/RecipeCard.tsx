import type { Recipe } from "@/core/domain/recipe";

const difficultyColor: Record<Recipe["difficulty"], string> = {
  easy: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  hard: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
};

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const total = recipe.prepMinutes + recipe.cookMinutes;
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-2 py-0.5 font-medium capitalize ${difficultyColor[recipe.difficulty]}`}>
            {recipe.difficulty}
          </span>
          <span className="text-zinc-500">{recipe.cuisine}</span>
          <span className="text-zinc-500">· {total} min</span>
          <span className="text-zinc-500">· serves {recipe.servings}</span>
        </div>
        <h2 className="text-xl font-semibold">{recipe.title}</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{recipe.summary}</p>
      </header>

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">Ingredients</h3>
        <ul className="grid gap-1 text-sm">
          {recipe.ingredients.map((ing) => (
            <li key={ing.name} className="flex justify-between gap-4">
              <span className={ing.fromFridge ? "font-medium" : "text-zinc-500"}>
                {ing.fromFridge ? "✓ " : ""}
                {ing.name}
              </span>
              <span className="text-zinc-500">{ing.quantity}</span>
            </li>
          ))}
        </ul>
        {recipe.missingIngredients.length > 0 && (
          <p className="mt-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
            You&apos;ll need: {recipe.missingIngredients.join(", ")}
          </p>
        )}
      </section>

      <details className="group">
        <summary className="cursor-pointer text-sm font-semibold text-emerald-700 dark:text-emerald-400">
          Show {recipe.steps.length} steps
        </summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
          {recipe.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </details>

      {recipe.tags.length > 0 && (
        <footer className="flex flex-wrap gap-1">
          {recipe.tags.map((tag) => (
            <span key={tag} className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              #{tag}
            </span>
          ))}
        </footer>
      )}
    </article>
  );
}

export function RecipeCardSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse flex-col gap-4 rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
      <div className="h-4 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-6 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-3 w-full rounded bg-zinc-100 dark:bg-zinc-800/60" />
        ))}
      </div>
    </div>
  );
}
