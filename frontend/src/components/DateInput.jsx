import { useState, useEffect } from "react";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Input } from "./ui/input";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, parse, isValid } from "date-fns";

/**
 * Date input that supports BOTH manual typing (dd/mm/yyyy) and calendar picker.
 * Allows going back many years easily.
 */
export default function DateInput({ value, onChange, placeholder = "dd/mm/yyyy", testId }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (value && value instanceof Date && isValid(value)) {
      setText(format(value, "dd/MM/yyyy"));
    } else if (!value) {
      setText("");
    }
  }, [value]);

  const tryParseManual = (raw) => {
    const cleaned = raw.trim();
    if (!cleaned) {
      onChange?.(null);
      return;
    }
    // Try dd/mm/yyyy
    let d = parse(cleaned, "dd/MM/yyyy", new Date());
    if (!isValid(d)) d = parse(cleaned, "d/M/yyyy", new Date());
    if (!isValid(d)) d = parse(cleaned, "yyyy-MM-dd", new Date());
    if (!isValid(d)) d = parse(cleaned, "dd-MM-yyyy", new Date());
    if (isValid(d)) {
      onChange?.(d);
    }
  };

  const handleBlur = () => {
    tryParseManual(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      tryParseManual(text);
    }
  };

  const handleCalendarSelect = (d) => {
    if (d) {
      onChange?.(d);
      setText(format(d, "dd/MM/yyyy"));
    }
    setOpen(false);
  };

  return (
    <div className="flex gap-1.5" data-testid={testId}>
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="flex-1 font-mono text-sm"
        data-testid={`${testId}-text`}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-testid={`${testId}-picker-btn`}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            title="Buka kalender"
          >
            <CalendarIcon size={15} strokeWidth={1.6} className="text-slate-500" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-auto" align="end">
          <Calendar
            mode="single"
            selected={value}
            onSelect={handleCalendarSelect}
            captionLayout="dropdown-buttons"
            fromYear={2000}
            toYear={new Date().getFullYear() + 5}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
