import { Inspector } from "./inspector.js";

// Agent Inspector page. The manual UI and the agent actions share App.page.
export class App {
  static page = {
    lastReport: null,
    history: [],

    getState() {
      return {
        tool: "Agent Inspector",
        whatItDoes: "Grades any published open agentic website against the Worldwide Agentic Web MVP spec: manifest, network definition, agent graph, router/BYOK, peer policy, site actions, sample queries.",
        lastReport: App.page.lastReport,
        inspectedCount: App.page.history.length,
        history: App.page.history.map(h => ({ input: h.input, score: h.score, grade: h.grade })),
        cannotDo: [
          "It cannot run another site's agents or spend a visitor's key.",
          "It cannot see behind CORS: a site that blocks cross-origin reads will fail the manifest check here even if it works for its own visitors.",
          "It does not certify trust or safety; a high score means spec-conformant publication, not honest agents.",
        ],
      };
    },

    async inspectSite(url) {
      const report = await Inspector.inspect(url);
      if (!report.ok) return report;
      App.page.lastReport = report;
      App.page.history.push(report);
      if (typeof document !== "undefined") App.render(report);
      return report;
    },

    async inspectSelf() {
      const base = typeof location !== "undefined" ? new URL("./", location.href).href : "./";
      return App.page.inspectSite(base);
    },
  };

  static esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  static render(r) {
    const el = document.querySelector("#report");
    if (!el) return;
    const rows = r.checks.map(c =>
      `<tr><td>${c.pass ? "PASS" : "FAIL"}</td><td>${App.esc(c.label)}</td><td>${c.pass ? c.weight : 0}/${c.weight}</td><td>${App.esc(c.detail)}</td></tr>`).join("");
    const agents = r.summaries.map(s =>
      `<h3>${App.esc(s.network)} <small>front agent: ${App.esc(s.frontMan)}</small></h3>
       <p>${App.esc(s.description)}</p>
       <ul>${s.agents.map(a => `<li><strong>${App.esc(a.name)}</strong> — ${App.esc(a.description)}${a.calls.length ? `<br><small>calls: ${App.esc(a.calls.join(", "))}</small>` : ""}</li>`).join("")}</ul>
       ${s.sampleQueries.length ? `<p><small>Try asking: ${s.sampleQueries.map(q => `“${App.esc(q)}”`).join(" · ")}</small></p>` : ""}`).join("");
    el.innerHTML = `
      <div class="score"><span class="grade grade-${r.grade}">${r.grade}</span>
        <div><strong>${r.score}/100</strong> spec-readiness<br>
        <small>${App.esc(r.brand || r.base)} · manifest: ${App.esc(r.manifestUrl)}${r.networkUrl ? `<br>network URL other agents can call: ${App.esc(r.networkUrl)}` : ""}</small></div></div>
      ${r.manifestError ? `<p class="err">Manifest could not be read: ${App.esc(r.manifestError)}. If the site works for its own visitors, it may be missing CORS headers for cross-origin callers.</p>` : ""}
      <table><thead><tr><th></th><th>Check</th><th>Points</th><th>Evidence</th></tr></thead><tbody>${rows}</tbody></table>
      ${agents}
      ${r.fixes.length ? `<h3>Fix list</h3><ol>${r.fixes.map(f => `<li>${App.esc(f)}</li>`).join("")}</ol>` : "<p>No fixes needed. This site publishes a conformant agent network.</p>"}
      <p><small><a href="?inspect=${encodeURIComponent(r.input)}">Shareable link to this report</a></small></p>`;
  }

  static boot() {
    const form = document.querySelector("#inspect-form");
    const input = document.querySelector("#inspect-url");
    const status = document.querySelector("#inspect-status");
    form?.addEventListener("submit", async e => {
      e.preventDefault();
      status.textContent = "Inspecting…";
      const r = await App.page.inspectSite(input.value);
      status.textContent = r.ok ? `Done: grade ${r.grade}, ${r.score}/100.` : r.reason;
    });
    document.querySelector("#inspect-self")?.addEventListener("click", async () => {
      status.textContent = "Inspecting this site…";
      const r = await App.page.inspectSelf();
      status.textContent = r.ok ? `This site: grade ${r.grade}, ${r.score}/100.` : r.reason;
    });
    // Deep link: ?inspect=<url> runs immediately, so reports are shareable.
    const q = new URLSearchParams(location.search).get("inspect");
    if (q) { input.value = q; form.requestSubmit(); }
  }
}

if (typeof document !== "undefined") App.boot();
