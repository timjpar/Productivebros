export const CATEGORIES = ["Work", "Fitness", "Side project", "Learning", "Health", "Money", "Home", "Relationships", "Creative"] as const;
export const DEFAULT_GOALS = 3;
export const MAX_GOALS = 10;
export const isPreset = (c: string) => (CATEGORIES as readonly string[]).includes(c);
/** CSS hook for the category colour; anything custom shares one colour. */
export const categoryKey = (c: string) => (isPreset(c) ? c.toLowerCase().replace(" ", "-") : "custom");
