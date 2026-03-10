"use client";

import { useCallback, useEffect, useState } from "react";

import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
} from "@/lib/currency";

const STORAGE_KEY = "zenfinance-currency";
const EVENT_NAME = "zenfinance:currency-change";

function readCurrencyPreference(): CurrencyCode {
  if (typeof window === "undefined") {
    return DEFAULT_CURRENCY;
  }

  return normalizeCurrency(localStorage.getItem(STORAGE_KEY));
}

export function useCurrency() {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => readCurrencyPreference());

  const setCurrency = useCallback((nextCurrency: CurrencyCode) => {
    setCurrencyState(nextCurrency);

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, nextCurrency);
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: nextCurrency }));
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    function onCurrencyChange(event: Event) {
      const customEvent = event as CustomEvent<string>;
      setCurrencyState(normalizeCurrency(customEvent.detail));
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      setCurrencyState(normalizeCurrency(event.newValue));
    }

    window.addEventListener(EVENT_NAME, onCurrencyChange as EventListener);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener(EVENT_NAME, onCurrencyChange as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return {
    currency,
    setCurrency,
    options: SUPPORTED_CURRENCIES,
  };
}
