"use client";

import { useState, type KeyboardEvent } from "react";

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}

export function IngredientInput({ value, onChange, disabled }: Props) {
  const [draft, setDraft] = useState("");

  const commit = (text: string) => {
    const items = text
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .filter((s) => !value.includes(s));
    if (items.length) onChange([...value, ...items]);
    setDraft("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit(draft);
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-300 bg-white p-3 focus-within:ring-2 focus-within:ring-emerald-500 dark:border-zinc-700 dark:bg-zinc-900">
      {value.map((item) => (
        <span
          key={item}
          className="flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-sm text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100"
        >
          {item}
          <button
            type="button"
            aria-label={`Remove ${item}`}
            disabled={disabled}
            onClick={() => onChange(value.filter((v) => v !== item))}
            className="ml-1 text-emerald-700 hover:text-emerald-950 dark:text-emerald-300"
          >
            ×
          </button>
        </span>
      ))}
      <input
        aria-label="Add an ingredient"
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => draft && commit(draft)}
        placeholder={value.length ? "Add more…" : "eggs, spinach, feta… (press Enter)"}
        className="min-w-[12rem] flex-1 bg-transparent py-1 outline-none placeholder:text-zinc-400"
      />
    </div>
  );
}
