import { useMemo, useSyncExternalStore } from "react";

export interface StoredUser {
  id?: number;
  full_name?: string;
  email?: string;
  role?: string;
}

const subscribe = () => () => {};

function readStoredUser(): StoredUser | null {
  const savedUser = localStorage.getItem("user");

  if (!savedUser || !localStorage.getItem("token")) return null;

  try {
    return JSON.parse(savedUser);
  } catch {
    return null;
  }
}

/**
 * The user saved at login: undefined until the browser storage can be read,
 * null when nobody is logged in. It is read once per page, so logging out
 * does not change a page that is about to be left.
 */
export function useStoredUser(): StoredUser | null | undefined {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  return useMemo(
    () => (inBrowser ? readStoredUser() : undefined),
    [inBrowser]
  );
}
