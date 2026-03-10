"use client";

import { Globe2 } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrency } from "@/lib/hooks/use-currency";

export function CurrencySelector() {
  const { currency, setCurrency, options } = useCurrency();

  return (
    <div className="flex items-center gap-2 rounded-full border border-[color:var(--line)] bg-[color:var(--panel)] px-2">
      <Globe2 className="h-4 w-4 text-[color:var(--muted)]" />
      <Select value={currency} onValueChange={(value) => setCurrency(value as typeof currency)}>
        <SelectTrigger className="h-9 w-[110px] border-0 bg-transparent px-1">
          <SelectValue placeholder="Currency" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.code} value={option.code}>
              {option.code}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
