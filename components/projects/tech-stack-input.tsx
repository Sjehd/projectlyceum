"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
  normalizeTechTag,
  searchTechCatalog,
  type TechDefinition,
} from "@/config/tech-stack";
import { TechBadge } from "@/components/ui/tech-badge";

interface TechStackInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  error?: string;
}

export function TechStackInput({
  value,
  onChange,
  error,
}: TechStackInputProps) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = searchTechCatalog(draft, value, 8);
  const normalizedDraft = normalizeTechTag(draft);
  const showCustom =
    normalizedDraft &&
    !value.some(
      (tag) => tag.toLowerCase() === normalizedDraft.toLowerCase()
    ) &&
    !suggestions.some(
      (item) => item.label.toLowerCase() === normalizedDraft.toLowerCase()
    );

  function addTag(raw: string) {
    const tag = normalizeTechTag(raw);
    if (
      !tag ||
      value.length >= 12 ||
      value.some((item) => item.toLowerCase() === tag.toLowerCase())
    ) {
      return;
    }
    onChange([...value, tag]);
    setDraft("");
    setActiveIndex(0);
    setOpen(false);
    inputRef.current?.focus();
  }

  function removeTag(tag: string) {
    onChange(value.filter((item) => item !== tag));
  }

  function selectSuggestion(index: number) {
    const suggestion = suggestions[index];
    if (suggestion) addTag(suggestion.label);
  }

  const options: Array<
    | { kind: "catalog"; item: TechDefinition }
    | { kind: "custom"; label: string }
  > = [
    ...suggestions.map((item) => ({ kind: "catalog" as const, item })),
    ...(showCustom
      ? [{ kind: "custom" as const, label: normalizedDraft }]
      : []),
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">
          Tech Stack <span className="text-muted-foreground">*</span>
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">
          {value.length}/12
        </span>
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          role="combobox"
          aria-label="Add technology"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={Boolean(open && draft && options.length > 0)}
          aria-controls="tech-stack-suggestions"
          aria-activedescendant={
            open && draft && options[activeIndex]
              ? `tech-stack-option-${activeIndex}`
              : undefined
          }
          onChange={(event) => {
            setDraft(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 120);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex((index) =>
                options.length ? (index + 1) % options.length : 0
              );
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((index) =>
                options.length
                  ? (index - 1 + options.length) % options.length
                  : 0
              );
            } else if (event.key === "Enter") {
              event.preventDefault();
              if (open && options[activeIndex]) {
                const option = options[activeIndex];
                addTag(option.kind === "catalog" ? option.item.label : option.label);
              } else {
                addTag(draft);
              }
            } else if (event.key === ",") {
              event.preventDefault();
              addTag(draft);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Type a tech (e.g., Next.js, Rust, PyTorch)"
          className="h-10 w-full rounded-md border border-border bg-background px-3 pr-20 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => addTag(draft)}
          disabled={value.length >= 12 || !draft.trim()}
          className="absolute right-1.5 top-1/2 inline-flex h-7 -translate-y-1/2 items-center gap-1 rounded-md border border-border bg-secondary px-2 text-xs font-medium text-foreground disabled:opacity-50"
        >
          <Plus className="size-3" />
          Add
        </button>

        {open && draft && options.length > 0 ? (
          <div
            id="tech-stack-suggestions"
            role="listbox"
            className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-border bg-card p-1.5 shadow-none"
          >
            {options.map((option, index) => {
              const label =
                option.kind === "catalog" ? option.item.label : option.label;
              return (
                <button
                  key={`${option.kind}-${label}`}
                  id={`tech-stack-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={activeIndex === index}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() =>
                    option.kind === "catalog"
                      ? selectSuggestion(index)
                      : addTag(option.label)
                  }
                  className={`flex w-full items-center rounded-md px-2.5 py-2 text-left text-xs ${
                    activeIndex === index
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  }`}
                >
                  {option.kind === "catalog" ? (
                    <TechBadge tech={option.item.label} size="sm" />
                  ) : (
                    <span className="font-mono text-[11px]">
                      + Add custom tag &ldquo;{option.label}&rdquo;
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {value.map((tag) => (
            <TechBadge
              key={tag}
              tech={tag}
              size="md"
              onRemove={() => removeTag(tag)}
            />
          ))}
        </div>
      ) : null}
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
    </div>
  );
}
