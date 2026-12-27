/** Task category (label) contracts shared by the API and the web client. */

/** Curated on-brand palette users pick a category color from (hex, tuned for the dark UI). */
export const CATEGORY_COLORS = [
  '#e0a458', // marigold
  '#5bbf9b', // mint
  '#e8734a', // coral
  '#6ea8d8', // sky
  '#b58ad1', // lilac
  '#d98da6', // rose
  '#8bbf5b', // lime
  '#c9a227', // gold
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number];

/** Spec-adjacent limit: a sane cap on how many categories one user can create. */
export const MAX_CATEGORIES_PER_USER = 30;

export interface Category {
  id: string;
  name: string;
  /** Hex color, e.g. "#e0a458". */
  color: string;
  createdAt: string;
}

export interface CreateCategoryRequest {
  name: string;
  color: string;
}

export interface UpdateCategoryRequest {
  name?: string;
  color?: string;
}
