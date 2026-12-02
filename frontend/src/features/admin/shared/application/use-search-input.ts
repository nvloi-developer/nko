'use client';
import { useEffect, useState } from 'react';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';
import { KEYWORD_DEBOUNCE_MS } from '@/shared/constants/limits';

/** Text box bound to a URL param: types instantly, commits after a pause, follows external resets (Clear filters). */
export function useSearchInput(value: string, commit: (v: string) => void) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const debounced = useDebouncedValue(text, KEYWORD_DEBOUNCE_MS);
  useEffect(() => {
    if (debounced.trim() !== value) commit(debounced.trim());
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps -- commit only when the debounced text changes
  return [text, setText] as const;
}
