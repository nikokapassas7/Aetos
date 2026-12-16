"use client";

import { useState } from "react";

/**
 * Keeps the last loaded value on screen while a query with new arguments
 * loads, so a search or filter change never blanks the list. `stale` is true
 * while the shown value is the old one.
 */
export function useKeptValue<T>(value: T | undefined) {
  const [kept, setKept] = useState(value);
  if (value !== undefined && value !== kept) setKept(value);
  return {
    value: value ?? kept,
    stale: value === undefined && kept !== undefined,
  };
}
