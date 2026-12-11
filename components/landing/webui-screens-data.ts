/**
 * Screens of the Bernstein web UI shown on the home page.
 *
 * Images are produced by scripts/capture-webui-screens.mjs from the
 * read-only demo at demo.bernstein.run and live in public/screens/webui/.
 * The slugs here must match SCREENS in that script; the capture writes
 * data/webui-screens.json, and tests/webui-screens.test.ts checks that
 * every slug below has all four images at the recorded size.
 *
 * Alt text says what the screen shows. It avoids counts and clock times
 * that change every time the screens are regenerated.
 */

export interface WebUiScreen {
  slug: string;
  /** Path in the demo, shown in the frame's address strip. */
  path: string;
  title: string;
  description: string;
  alt: string;
}

export const WEBUI_SCREEN_WIDTHS = [1440, 2880] as const;
export const WEBUI_SCREEN_SIZE = { width: 2880, height: 1800 } as const;

export function webUiScreenSrc(slug: string, theme: 'light' | 'dark', width: number): string {
  return `/screens/webui/${slug}-${theme}-${width}.webp`;
}

export function webUiScreenSrcSet(slug: string, theme: 'light' | 'dark'): string {
  return WEBUI_SCREEN_WIDTHS.map((w) => `${webUiScreenSrc(slug, theme, w)} ${w}w`).join(', ');
}

export const WEBUI_SCREENS: readonly WebUiScreen[] = [
  {
    slug: 'tasks',
    path: '/ui/tasks',
    title: 'tasks',
    description:
      'the screen you land on. every task in the run with its role and how long it has been open; filter by agent, status or role.',
    alt:
      'The Tasks screen of the Bernstein web UI. A sidebar lists Tasks, Agents, Approvals, Audit, Governance, Costs, Missions, Fleet and Settings. The main area has a filter bar, status filters for running, queued, stalled, done and failed, and a table of tasks such as "Add idempotency keys to POST /charges", each with an ID, a role such as backend, qa or security, and a duration.',
  },
  {
    slug: 'approvals',
    path: '/ui/approvals',
    title: 'approvals',
    description:
      'a gated tool call waits here until a person approves or denies it. the panel shows the rule that stopped it and the exact arguments.',
    alt:
      'The Approvals queue with three pending tool calls: WebFetch from a frontend agent, Write from a backend agent and Bash from a security agent. The selected WebFetch request shows why it needs review, its URL argument, and Approve once and Deny buttons, which are disabled in the demo.',
  },
  {
    slug: 'audit',
    path: '/ui/audit',
    title: 'audit log',
    description:
      'the hmac-chained event log. verify chain recomputes it, and each row shows whether its link in the chain checks out.',
    alt:
      'The Audit log screen. A status strip shows the chain as verified with the head entry number. Below are search, actor, action and time filters and a table of timestamped events such as task.created and task.claim_receipt from task_server and spawner, each marked verified in the chain column.',
  },
  {
    slug: 'governance',
    path: '/ui/governance',
    title: 'governance coverage',
    description:
      'what a recorded run can attribute, decide and recompute, as fractions. a metric with no evidence behind it is shown as not measured, not as zero.',
    alt:
      'Governance coverage for a recorded example run, four of six metrics measured. Bars show 34 percent of actions attributable to a principal, 12 percent of consequential actions with a recorded decision, 100 percent of decisions recomputable from their recorded inputs and 0 percent of gated actions approved before execution. Delegation hops and per-call identity records are marked not measured.',
  },
  {
    slug: 'costs',
    path: '/ui/costs',
    title: 'costs',
    description:
      'spend per hour, per adapter and per task. in the demo the adapters are mock ones and the amounts are synthetic.',
    alt:
      'The Costs screen: spend today, over seven days and projected for the month next to the daily budget, an hourly bar chart for the last 24 hours, a table of spend by adapter with calls, tokens and share, and the top tasks by spend.',
  },
];
