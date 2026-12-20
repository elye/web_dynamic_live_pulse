import { type LucideIcon } from "lucide-react";
import { definitionOf, kinds, kindsByCategory, type Kind } from "../questions";
import { metaOf } from "../questions/ui/metaRegistry";

export const icons = Object.fromEntries(
  kinds.map((kind) => [kind, metaOf(kind).icon]),
) as Record<Kind, LucideIcon>;

const definitions = kinds.map((kind) => definitionOf(kind));

export const kindHints = Object.fromEntries(
  definitions.map((definition) => [definition.kind, definition.hint]),
) as Record<Kind, string>;

const categories = kindsByCategory();

/** Question picker categories are derived from the behavior each type declares. */
export const kindGroups: { title: string; hint: string; kinds: Kind[] }[] = [
  {
    title: "Survey",
    hint: "Questions without a right answer. Gather opinions and ideas.",
    kinds: categories.survey,
  },
  {
    title: "Quiz",
    hint: "Questions with a correct answer. Score players and show rankings.",
    kinds: categories.quiz,
  },
  {
    title: "Presentation",
    hint: "Information only. Share a title and description without responses.",
    kinds: categories.presentation,
  },
];

/** Question types a player can write themselves. */
export const crowdGroups = kindGroups
  .map((group) => ({
    ...group,
    kinds: group.kinds.filter(
      (kind) => definitionOf(kind).traits.playerAuthorable,
    ),
  }))
  .filter((group) => group.kinds.length > 0);
