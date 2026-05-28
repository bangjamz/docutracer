import { useState } from "react";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { X, Plus } from "lucide-react";

/**
 * Tag editor with chip-style display and inline add.
 * - value: array of strings (current tags)
 * - onChange: receives new array
 * - suggestions: optional array of suggested tags to show as quick-add
 */
export default function TagInput({ value = [], onChange, suggestions = [], placeholder = "Tambah tag...", testId = "tag-input" }) {
  const [input, setInput] = useState("");

  const addTag = (t) => {
    const clean = (t || "").trim();
    if (!clean) return;
    if (value.includes(clean)) return;
    onChange?.([...value, clean]);
    setInput("");
  };

  const removeTag = (t) => {
    onChange?.(value.filter((x) => x !== t));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(input);
    } else if (e.key === "Backspace" && !input && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  const availableSuggestions = suggestions.filter((s) => !value.includes(s));

  return (
    <div className="space-y-2" data-testid={testId}>
      <div className="flex gap-1.5">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          data-testid={`${testId}-field`}
        />
        <button
          type="button"
          onClick={() => addTag(input)}
          data-testid={`${testId}-add-btn`}
          className="px-2 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50"
        >
          <Plus size={15} />
        </button>
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid={`${testId}-list`}>
          {value.map((t) => (
            <Badge
              key={t}
              variant="secondary"
              className="cursor-pointer hover:bg-red-100 hover:text-red-700 text-xs font-normal py-1 gap-1"
              onClick={() => removeTag(t)}
              data-testid={`${testId}-chip-${t}`}
            >
              {t}
              <X size={11} />
            </Badge>
          ))}
        </div>
      )}

      {availableSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <span className="text-[10px] text-slate-400 uppercase tracking-wide">Saran:</span>
          {availableSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addTag(s)}
              data-testid={`${testId}-suggestion-${s}`}
              className="text-xs px-2 py-0.5 rounded-full border border-slate-200 hover:bg-slate-100 text-slate-600"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
