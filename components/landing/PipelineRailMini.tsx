/**
 * The site's four-stage overview. Preserve #how for existing incoming
 * links and the optional cross-model review in the verification stage.
 */

import { SectionIllustration } from '@/components/design/Illustrations';

interface Stage {
  n: string;
  label: string;
  detail: string;
}

const STAGES: Stage[] = [
  { n: '01', label: 'decompose', detail: 'manager → tasks · roles · signals' },
  { n: '02', label: 'spawn', detail: 'agents → isolated worktrees' },
  {
    n: '03',
    label: 'verify',
    detail: 'janitor → tests · types · lint · optional cross-model review',
  },
  { n: '04', label: 'merge', detail: 'only verified diffs land' },
];

export function PipelineRailMini() {
  return (
    <section
      className="v2-rail"
      id="how"
      aria-labelledby="pipeline-rail-mini-heading"
    >
      <div className="v2-rail-inner">
        <div className="v2-rail-intro">
          <div>
            <h2 id="pipeline-rail-mini-heading">
              one run, <em>four stages</em>.
            </h2>
            <p>see how a task moves from the initial plan to the merge.</p>
            <a href="https://docs.bernstein.run/en/latest/getting-started/first-run/">
              follow your first run <span aria-hidden="true">↗</span>
            </a>
          </div>
          <SectionIllustration
            className="v2-rail-art"
            src="/illustrations/red-queen.svg"
            width={1448}
            height={1086}
            alt="The Red Queen and Alice run on a chessboard treadmill attached to a laptop."
          />
        </div>
        <div className="v2-rail-pipe" role="list">
          {STAGES.map((s) => (
            <div className="v2-rail-ph" role="listitem" key={s.n}>
              <div className="v2-n">{s.n}</div>
              <div className="v2-label">
                <em>{s.label}</em>
              </div>
              <div className="v2-det">{s.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
