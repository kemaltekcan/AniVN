import { createContext } from "react";
import type { ReactionTarget, Reactions, ReactionsByKey } from "../../domain/types";
import type { ReactionActions } from "./createReactionActions";

export type ReactionsContextValue = ReactionActions & {
  reactionsOf: (target: ReactionTarget) => Reactions;
  /** Sunucudan yeni gelen içeriklerin beğeni/yorumlarını kaydeder. */
  seedReactions: (reactions: ReactionsByKey) => void;
};

export const ReactionsContext = createContext<ReactionsContextValue | null>(null);
