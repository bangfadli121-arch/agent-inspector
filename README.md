# Agent Inspector

Grade any published open agentic website against the
[Worldwide Agentic Web MVP spec](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md).

Paste a site or network URL. Agent Inspector reads its public
`agent-manifest.json` and network definition in your browser, then returns:

- a spec-readiness grade (A–F, 0–100) with evidence for every check
- the site's agent graph: agents, front agent, what each agent calls
- the network URL other agentic websites can call
- an exact, prioritized fix list

Checks: manifest published (CORS), networks listed with front agent,
definition loads, agent graph valid (front exists, unique names, no dangling
references), router/BYOK declared, peer policy declared, site actions
declared, sample queries published.

Agent Inspector is itself an open agentic website: it publishes
`agent-manifest.json`, `agent_inspector.network.json` (front agent
`inspector_front` + specialist `spec_coach`), a browser runtime, read-only
site actions (`inspect_site`, `inspect_self`, `get_inspector_state`) and a
bridge so other agent sites can call its network and ask for a grade.
Visitors bring their own LLM key (Otari/OpenRouter/other CORS providers);
the manual inspector needs no key at all.

A high grade means spec-conformant publication. It is **not** a safety or
trust certification, and inspected sites' text is treated as data, never as
instructions.

## Run locally

```sh
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs . --port 8080
# open http://127.0.0.1:8080/  (deep link: ?inspect=https://your-site.example/)
node --test "tests/*.test.mjs"
```

Any static HTTPS host works for deployment. Public artifacts
(`agent-manifest.json`, `*.network.json`, `links.json`, `bridge/`,
`.well-known/`) must be served with `Access-Control-Allow-Origin: *` so
other agent sites can call this network. GitHub Pages does this by default.

## License

Apache-2.0. The `runtime/` folder is the reference browser runtime from
cognizant-ai-labs/agentic-web (Apache-2.0), copied unchanged per its skill.
