import { useContext } from "react";
import { ModerationContext } from "./ModerationContext";
import type { ModerationState } from "./ModerationContext";

export function useModeration(): ModerationState {
  return useContext(ModerationContext);
}
