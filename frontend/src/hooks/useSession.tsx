import { createContext, useContext } from "react";
import type { SessionUser } from "../types/domain";
export const SessionContext = createContext<SessionUser | null>(null);
export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("Session provider is missing");
  return value;
}
