/**
 * Static `as featured in` data for the in-fold SocialProofStrip.
 *
 * Voice rule: ONLY operator-confirmed badges. The list mirrors the
 * footer's existing badge set (CodeTrendy, SaaSHub) so we don't
 * introduce a new claim surface. Add new entries only after the
 * operator confirms the listing exists and the badge URL is current.
 *
 * Each entry is rendered as a single link with kebab-case copy in
 * the strip. The first cell ALWAYS renders the GitHub star count
 * (live, from /api/stats) so the strip leads with a fact rather than
 * a logo wall.
 */

export interface SocialProofItem {
  /** Stable id for the entry. */
  id: string;
  /** Display label in the strip. lowercase. */
  label: string;
  /** Outbound href. */
  href: string;
  /** Optional aria-label override; falls back to `featured in: ${label}`. */
  ariaLabel?: string;
}

// Self-submitted aggregator entries (CodeTrendy, SaaSHub) were removed
// in issue #35 - submission-driven listings carry low signal and
// rendered as "thirsty" to the engineer audience the strip targets.
// Add new entries only after the operator confirms an earned editorial
// pickup (Python Weekly, Future Digest, awesome-agentic-patterns, etc.).
// While the list is empty, the strip is guarded to render nothing.
export const SOCIAL_PROOF_ITEMS: readonly SocialProofItem[] = [];

/**
 * A listing that names the project, mirrored from the README's
 * `mentioned in` section.
 */
interface PressMention {
  /** Stable react key. */
  id: string;
  /** Display label, lowercase, as named in the README. */
  label: string;
  /**
   * README link target. Omitted when the README entry carries no link -
   * the label then renders as plain text instead of a guessed URL.
   */
  href?: string;
}

/* Copied from bernstein/README.md, section `mentioned in`. Keep names,
   issue numbers and URLs byte-identical to the README; when the README
   section changes, this list is updated to match, not extended past
   it. */
export const PRESS_MENTIONS: readonly PressMention[] = [
  {
    id: 'agent-orchestrators',
    label: 'open-source agent orchestrators',
    href: 'https://www.augmentcode.com/tools/open-source-agent-orchestrators',
  },
  {
    id: 'python-weekly-742',
    label: 'python weekly #742',
    href: 'https://www.pythonweekly.com/p/python-weekly-issue-742-april-23-2026',
  },
  {
    id: 'awesome-agentic-patterns',
    label: 'awesome-agentic-patterns',
    href: 'https://github.com/nibzard/awesome-agentic-patterns/blob/main/patterns/deterministic-zero-llm-orchestration.md',
  },
];
