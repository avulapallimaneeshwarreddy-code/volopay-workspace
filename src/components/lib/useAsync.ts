"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Loads data when `key` changes. `reload()` refetches. No synchronous setState in effects. */
export function useAsync<T>(fn: () => Promise<T>, key: string) {
  const [nonce, setNonce] = useState(0);
  const [res, setRes] = useState<{ id: string; value: T } | null>(null);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const id = `${key}#${nonce}`;
  useEffect(() => {
    let cancelled = false;
    fnRef
      .current()
      .then((value) => {
        if (!cancelled) setRes({ id, value });
      })
      .catch(() => {
        if (!cancelled) setRes({ id, value: undefined as T });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { loading: !res || res.id.split("#")[0] !== key, data: res?.value, reload };
}
