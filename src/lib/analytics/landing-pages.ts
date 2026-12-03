/**
 * The public pages a visitor can arrive on from outside, as `visit_attributed`
 * names them. No imports: the browser's visit beacon reads this list.
 */
export const LANDING_PAGES = ['home', 'together', 'together_pack', 'questions', 'question_list'] as const;

export type LandingPage = (typeof LANDING_PAGES)[number];
