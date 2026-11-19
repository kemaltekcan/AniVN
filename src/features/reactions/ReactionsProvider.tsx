import { useCallback, useReducer } from "react";
import type { ReactNode } from "react";
import { emptyReactions, reactionKey } from "../../domain/reactions";
import type { PersonSummary, ReactionTarget, ReactionsByKey } from "../../domain/types";
import { createReactionActions } from "./createReactionActions";
import { ReactionsContext } from "./ReactionsContext";
import { reactionsReducer } from "./reactionsReducer";

type Props = {
  userId: string;
  currentPerson: PersonSummary; // yeni yorumların yazarı olarak gösterilir
  children: ReactNode;
};

export function ReactionsProvider({ userId, currentPerson, children }: Props) {
  const [reactionsByKey, dispatch] = useReducer(reactionsReducer, {});

  const seedReactions = useCallback((reactions: ReactionsByKey) => dispatch({ type: "seeded", reactions }), []);
  const reactionsOf = (target: ReactionTarget) => reactionsByKey[reactionKey(target)] ?? emptyReactions();
  const actions = createReactionActions(userId, currentPerson, reactionsByKey, dispatch);

  return <ReactionsContext.Provider value={{ reactionsOf, seedReactions, ...actions }}>{children}</ReactionsContext.Provider>;
}
