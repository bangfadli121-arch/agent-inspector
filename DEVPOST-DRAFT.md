# Devpost draft — Agent Inspector (FINAL, siap paste; jangan submit sampai video suara fadli jadi + kata fadli)

**Project name:** Agent Inspector — grade any open agentic website

**Tagline:** Paste an agentic website URL; get a spec-readiness grade, evidence, its agent graph, and exact fixes. The inspector is itself a callable agent network.

## Inspiration
The open agentic web only works if agents can discover and trust each other.
Discovery starts with correctly published artifacts — but a builder today has
no quick way to check whether their manifest, network definition, router and
peer policy actually conform, or whether another site is safe to call.
Agent Inspector is that check, for humans and for agents.

## What it does
- Manual inspector (no key needed): paste a site/network URL, get an A–F
  grade (0–100) across 8 weighted checks with evidence per check, the agent
  graph, the callable network URL, and a prioritized fix list. Shareable
  deep links (`?inspect=...`).
- Agent network (`agent_inspector`): front agent `inspector_front` plus
  specialist `spec_coach`, running in the visitor's browser on their own
  LLM key. It calls read-only site actions (`inspect_site`, `inspect_self`,
  `get_inspector_state`) — the same code the manual UI uses.
- Callable by other agentic websites through the bridge: any peer can ask
  this network to grade a public site before deciding to connect to it.
- Honest limits built in: a grade is publication conformance, not a safety
  certification; inspected sites' text is data, never instructions; CORS
  failures are explained instead of misreported as a broken site.

## How we built it
Standard web tech only: HTML/CSS/JS, no backend. `inspector.js` is the pure
grading core shared by page, actions and bridge. The network is authored as
Neuro SAN HOCON and built to the published JSON definition with the official
agentify-website tooling; the reference browser runtime is included
unchanged (Apache-2.0). BYOK via Otari/OpenRouter-compatible routers.

## Challenges
Grading fairly from public artifacts alone: distinguishing "site is broken"
from "site blocks cross-origin reads", validating agent graphs without
executing untrusted code, and keeping the assistant grounded so it never
invents a score or calls a site "trusted".

## Accomplishments
- Self-inspection grade A / 100, verified by automated tests.
- `check_partner` passes: other sites can call this network.
- 7/7 Node tests: URL resolution, self-grade, broken-site fixes, manifest→definition flow, site-base-without-trailing-slash retry, multi-network graph validation, fetch timeout.

## What's next
Directory mode (grade the contributed agentic websites list), badge embed
for READMEs, diffing two inspections over time, and MCP facade when hosted
on an application server.

## Built with
javascript, html, css, neuro-san-hocon, nsdeploy-runtime, mozilla-otari (BYOK)

## Try it out
- Public URL: https://bangfadli121-arch.github.io/agent-inspector/
- Repo: https://github.com/bangfadli121-arch/agent-inspector

## Devpost form checklist (isi persis dari draf ini)
- Project name: Agent Inspector — grade any open agentic website
- Tagline: (baris Tagline di atas)
- Built with: javascript, html, css, neuro-san-hocon, nsdeploy-runtime, mozilla-otari (BYOK)
- Try it out links: URL publik + repo di atas
- Video: YouTube <2 menit, suara fadli sendiri (visual bisu 91,68 dtk siap di video/demo-visual.mp4, timing video/TIMING.md) — BELUM upload
- Screenshots (upload urut ini):
  1. screenshots/report.png — self-inspect grade A 100/100 + evidence + 3 website actions connected
  2. screenshots/home.png — halaman utama + form inspect
  3. video/seg3-fixes.png — example.com grade F + fix list 8 item
  4. video/seg4-settings.png — panel assistant + BYOK model settings

## Video script (<2 min, entrant explains on camera/voice — no AI narration)
1. (0:00) "I'm Fadli. Agent Inspector grades agentic websites against the open agentic web spec."
2. (0:15) Click "Inspect this site" — show grade A, evidence table, agent graph.
3. (0:45) Paste another agentic site URL — show its grade and fix list.
4. (1:15) Open AI model settings, ask the assistant "inspect this site itself" — show the agent calling the same action.
5. (1:45) "Other agent sites can call this network too. A grade means conformant publication, not blind trust. Thanks!"
