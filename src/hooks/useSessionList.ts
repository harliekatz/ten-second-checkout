import { useState } from 'react';
import { readSession, writeSession } from '@/lib/session';

/** A list of codes kept while the tab is open. */
export function useSessionList(key: string) {
  const [list, setList] = useState(() => readSession<string[]>(key) ?? []);
  const add = (item: string) => {
    if (list.includes(item)) return;
    const next = [...list, item];
    writeSession(key, next);
    setList(next);
  };
  return [list, add] as const;
}
