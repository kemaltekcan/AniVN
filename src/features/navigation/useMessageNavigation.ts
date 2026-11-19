import { useContext } from "react";
import { MessageNavigationContext } from "./MessageNavigationContext";
import type { MessageNavigation } from "./MessageNavigationContext";

export function useMessageNavigation(): MessageNavigation {
  return useContext(MessageNavigationContext);
}
