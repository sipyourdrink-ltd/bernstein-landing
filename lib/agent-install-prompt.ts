// First text fence under "Ask your agent" in bernstein/docs/getting-started/install.md.
export const AGENT_INSTALL_PROMPT = `Help me set up Bernstein using its official install guide at
https://docs.bernstein.run/en/latest/getting-started/install/

Ask one question at a time. Start with what I want to see or produce.
Adapt after each answer and skip what you know. If I am unsure, offer
a local trial. With permission, check only the OS and relevant tool
names and versions. Without a terminal, guide me one step at a time.
Never ask for secrets, read private files or send private data to a
remote service.

Reuse my working installation. Otherwise recommend one supported route
for my machine. Prefer a local install with uv if available. Explain
why, what will change, the command, downloads, possible costs and how
to undo it. Wait for approval before changes. Stop on refusal or error.

In a fresh empty local folder, check bernstein --version and then run
bernstein demo --dry-run if supported. Show me the actual mock plan
and confirm no agents ran. For proof, offer to verify the signed sample
with its pinned public key. Distinguish a preview, a sample and my work.

Suggest one next step for my goal, such as a tested code change or a
report with acceptance checks. Start small, even for 100 agents.
Ask separately before any real work, spending or remote setup.
`;
