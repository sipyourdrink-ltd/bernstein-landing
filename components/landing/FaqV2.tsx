/**
 * FaqV2 - 4 questions in a 2×2 grid.
 *
 * The four are the ones readers ask before installing or opening the
 * repo: is the scheduler an LLM, does it phone home, where does it run,
 * and how it relates to Claude Code.
 *
 * The id `faq` is preserved so /#faq deep-links from blog posts still
 * land here.
 */

const QAS = [
  {
    q: 'is the scheduler an llm?',
    a: 'no. the scheduler uses rules to decide which tasks can run and which changes can merge. you can opt into model recommendations or use an llm to compare candidate outputs.',
  },
  {
    q: 'does it phone home?',
    a: 'telemetry stays local by default. you can export run logs, tool calls and costs to your own collector. the agents you choose may contact their model providers.',
  },
  {
    q: 'where does it run?',
    a: 'start on your laptop. you can also run on your own servers, on cloudflare workers or across a kubernetes cluster.',
  },
  {
    q: 'how is this different from claude code?',
    a: 'claude code can run its own subagents. bernstein coordinates different coding tools on the same project and checks their changes against your tests. claude code can be one of those tools.',
  },
];

export function FaqV2() {
  return (
    <section
      className="v2-section v2-faq"
      id="faq"
      aria-labelledby="faq-heading"
    >
      <p className="v2-kicker">frequently asked</p>
      <h2 id="faq-heading">
        before you <em>install</em>.
      </h2>
      <div className="v2-grid">
        {QAS.map((qa) => (
          <div className="v2-qa" key={qa.q}>
            <h3 className="v2-q">{qa.q}</h3>
            <div className="v2-a">{qa.a}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
