"use client";

import {
  useEffect,
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectMenuOption {
  value: string;
  label: string;
  description?: string;
}

interface SelectMenuProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectMenuOption[];
  placeholder?: string;
  ariaLabel?: string;
  icon?: ReactNode;
  size?: "sm" | "md";
  align?: "left" | "right";
  disabled?: boolean;
  className?: string;
}

interface PopoverPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function SelectMenu({
  id,
  value,
  onChange,
  options,
  placeholder = "Select...",
  ariaLabel,
  icon,
  size = "md",
  align = "left",
  disabled = false,
  className,
}: SelectMenuProps) {
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [position, setPosition] = useState<PopoverPosition | null>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const selected = options[selectedIndex];

  const calculatePosition = useCallback((): PopoverPosition | null => {
    const trigger = triggerRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return null;

    const viewportPadding = 8;
    const availableAbove = Math.max(0, rect.top - viewportPadding);
    const availableBelow = Math.max(
      0,
      window.innerHeight - rect.bottom - viewportPadding
    );
    const estimatedMenuHeight = Math.min(240, 8 + options.length * 44);
    const openUpward =
      availableBelow < estimatedMenuHeight &&
      availableAbove > availableBelow;
    const availableHeight = openUpward ? availableAbove : availableBelow;
    const maxHeight = Math.max(0, Math.min(240, availableHeight - 16));
    const width = Math.min(
      Math.max(rect.width, 180),
      Math.max(0, window.innerWidth - viewportPadding * 2)
    );
    const maxLeft = Math.max(viewportPadding, window.innerWidth - width - viewportPadding);
    const preferredLeft =
      align === "right" ? rect.right - width : rect.left;
    const left = Math.max(
      viewportPadding,
      Math.min(maxLeft, preferredLeft)
    );
    const top = openUpward
      ? rect.top - maxHeight - 16
      : rect.bottom + 6;

    return {
      top,
      left,
      width,
      maxHeight,
    };
  }, [align, options.length]);

  const closeMenu = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  function openMenu() {
    if (disabled) return;
    setHighlightedIndex(
      Math.max(
        0,
        options.findIndex((option) => option.value === value)
      )
    );
    setPosition(calculatePosition());
    setOpen(true);
  }

  function chooseOption(option: SelectMenuOption) {
    onChange(option.value);
    closeMenu(true);
  }

  useEffect(() => {
    if (!open) return;

    function handleReposition() {
      const nextPosition = calculatePosition();
      if (nextPosition) {
        setPosition(nextPosition);
      } else {
        closeMenu(false);
      }
    }
    function handleMouseDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(true);
    }

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [calculatePosition, closeMenu, open]);

  function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
      event.preventDefault();
      openMenu();
    }
  }

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((index) =>
        options.length ? (index + 1) % options.length : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((index) =>
        options.length ? (index - 1 + options.length) % options.length : 0
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      setHighlightedIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setHighlightedIndex(Math.max(0, options.length - 1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const option = options[highlightedIndex];
      if (option) chooseOption(option);
    }
  }

  useEffect(() => {
    if (!open) return;
    popoverRef.current?.focus();
  }, [open]);

  return (
    <>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => (open ? closeMenu(true) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          "flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 text-foreground transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
          open && "border-foreground/40 bg-card",
          size === "sm" ? "h-9 text-xs" : "h-10 text-sm",
          className
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon}
          <span className="truncate">{selected?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open &&
        position &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-activedescendant={
              options[highlightedIndex]
                ? `${listboxId}-option-${highlightedIndex}`
                : undefined
            }
            onKeyDown={handleMenuKeyDown}
            className="fixed overflow-hidden rounded-md border border-border bg-[#0E0E10] p-1 shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)]"
            style={{
              zIndex: 80,
              top: position.top,
              left: position.left,
              width: position.width,
            }}
          >
            <div
              className="space-y-0.5 overflow-y-auto"
              style={{ maxHeight: position.maxHeight }}
            >
              {options.map((option, index) => {
                const selectedOption = option.value === value;
                const highlighted = index === highlightedIndex;
                return (
                  <div
                    id={`${listboxId}-option-${index}`}
                    key={option.value}
                    role="option"
                    aria-selected={selectedOption}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => chooseOption(option)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left text-xs transition-colors",
                      highlighted
                        ? "bg-accent text-foreground"
                        : selectedOption
                          ? "bg-secondary text-foreground font-medium"
                          : "text-muted-foreground",
                      !highlighted && "hover:bg-accent/70 hover:text-foreground"
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      {option.description ? (
                        <span className="mt-0.5 block truncate font-mono text-[10px] text-muted-foreground">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {selectedOption ? (
                      <Check className="size-3.5 shrink-0 text-primary" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
