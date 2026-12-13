// Agent Inspector core: fetch and grade a published open agentic website.
// Pure logic, shared by the page, the site actions and the bridge.
// It only reads public artifacts: agent-manifest.json and the network
// definition the manifest points at. It never sends credentials.

export class Inspector {
  static CHECKS = [
    ["manifest", "Manifest published", 20],
    ["networks", "Networks listed with front agent", 15],
    ["definition", "Network definition loads", 20],
    ["agents", "Agent graph is valid", 15],
    ["router", "Inference router declared (BYOK-ready)", 10],
    ["peer_policy", "Peer policy declared", 10],
    ["actions", "Site actions declared", 5],
    ["samples", "Sample queries published", 5],
  ];

  /** Normalize a user-entered site or network URL to a manifest URL + base. */
  static resolveTarget(input) {
    let raw = String(input || "").trim();
    if (!raw) return { ok: false, reason: "Enter a site URL first." };
    if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
    let url;
    try { url = new URL(raw); } catch { return { ok: false, reason: "That is not a valid URL." }; }
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      return { ok: false, reason: "Agentic sites must be served over HTTPS (localhost excepted)." };
    }
    let path = url.pathname;
    let networkName = null;
    if (path.endsWith("agent-manifest.json")) {
      path = path.slice(0, -"agent-manifest.json".length);
    } else if (!path.endsWith("/")) {
      // A network URL: last segment is the network name, base is the parent.
      const parts = path.split("/");
      networkName = decodeURIComponent(parts.pop());
      path = parts.join("/") + "/";
    }
    const base = url.origin + path;
    return { ok: true, base, manifestUrl: base + "agent-manifest.json", networkName };
  }

  static async fetchJson(url, fetchFn, timeoutMs = 12000) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetchFn(url, { headers: { accept: "application/json" }, signal: ctrl?.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (e) {
      if (e?.name === "AbortError") throw new Error(`Timed out after ${timeoutMs / 1000}s fetching ${url}`);
      throw e;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** Grade a manifest + definitions. definitions: {networkName: object|null} */
  static grade(manifest, definitions) {
    const results = [];
    const add = (id, pass, detail) => {
      const meta = Inspector.CHECKS.find(c => c[0] === id);
      results.push({ id, label: meta[1], weight: meta[2], pass: !!pass, detail });
    };
    const networks = Array.isArray(manifest?.networks) ? manifest.networks : [];
    add("manifest", !!manifest && typeof manifest === "object" && !Array.isArray(manifest),
      manifest ? `brand: ${manifest.brand || "(none)"}` : "agent-manifest.json missing or not JSON");
    const listed = networks.filter(n => n?.name && n?.front_man && n?.hocon);
    add("networks", listed.length > 0,
      listed.length ? listed.map(n => `${n.name} (front: ${n.front_man})`).join(", ") : "no network with name, front_man and hocon");
    const loaded = listed.filter(n => definitions[n.name]);
    add("definition", listed.length > 0 && loaded.length === listed.length,
      `${loaded.length}/${listed.length} network definitions loaded`);
    const agentDetails = [];
    let agentsOk = loaded.length > 0;
    const summaries = [];
    for (const n of loaded) {
      const def = definitions[n.name];
      const tools = Array.isArray(def.tools) ? def.tools : [];
      const names = tools.map(t => t?.name).filter(Boolean);
      const dupes = names.length !== new Set(names).size;
      const frontOk = names.includes(n.front_man);
      const refsOk = tools.every(t => (t.tools || []).every(ref =>
        typeof ref !== "string" || ref.startsWith("website_") || ref.startsWith("http") || names.includes(ref)));
      agentsOk = agentsOk && tools.length > 0 && frontOk && !dupes && refsOk;
      agentDetails.push(`${n.name}: ${tools.length} agents [${names.join(", ")}], front ${frontOk ? "ok" : "MISSING"}, duplicates ${dupes ? "YES" : "none"}, dangling refs ${refsOk ? "none" : "YES"}`);
      summaries.push({
        network: n.name, frontMan: n.front_man, description: n.description || def.metadata?.description || "",
        agents: tools.filter(t => !String(t.name).startsWith("website_")).map(t => ({
          name: t.name, description: t.function?.description || "",
          calls: (t.tools || []).map(x => typeof x === "string" ? x : (x.url || JSON.stringify(x))),
        })),
        sampleQueries: n.sample_queries || def.metadata?.sample_queries || [],
      });
    }
    add("agents", agentsOk, agentDetails.length ? agentDetails.join(" | ") : "no definition to validate");
    const router = manifest?.llm_router || {};
    add("router", !!(router.base_url || router.byok_router),
      router.base_url ? `router ${router.base_url}${router.byok_router ? ", BYOK offered" : ""}` : "no llm_router declared");
    add("peer_policy", !!(manifest?.peer_policy || manifest?.allowed_peers),
      manifest?.peer_policy ? `mode ${manifest.peer_policy.mode || "?"}, allowed peers ${(manifest.allowed_peers || []).length}` : "no peer policy declared");
    const acts = manifest?.actions?.agentTools || [];
    add("actions", acts.length > 0, acts.length ? acts.join(", ") : "no site actions declared (optional, but agents cannot act on the page)");
    const samples = summaries.flatMap(s => s.sampleQueries);
    add("samples", samples.length > 0, samples.length ? `${samples.length} sample queries` : "no sample queries");
    const score = results.reduce((s, r) => s + (r.pass ? r.weight : 0), 0);
    const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : score >= 35 ? "D" : "F";
    const fixes = results.filter(r => !r.pass).map(r => Inspector.fixFor(r.id));
    return { score, grade, checks: results, summaries, fixes };
  }

  static fixFor(id) {
    return {
      manifest: "Publish agent-manifest.json at the site base, CORS-enabled.",
      networks: "List each network with name, front_man and hocon in the manifest.",
      definition: "Make the hocon path in the manifest resolve to a public JSON network definition.",
      agents: "Fix the agent graph: front agent must exist, names unique, every tool reference resolvable.",
      router: "Declare llm_router (and byok_router) so visitors can bring their own key.",
      peer_policy: "Declare peer_policy and allowed_peers so callers know who may connect.",
      actions: "Register site actions so agents can act on the page, not only chat.",
      samples: "Publish sample_queries so visitors and other agents know what to ask.",
    }[id];
  }

  /** Full inspection of a URL. fetchFn injectable for tests. */
  static async inspect(input, fetchFn = fetch) {
    const target = Inspector.resolveTarget(input);
    if (!target.ok) return target;
    let manifest = null, manifestError = null;
    try { manifest = await Inspector.fetchJson(target.manifestUrl, fetchFn); }
    catch (e) { manifestError = String(e.message || e); }
    if (!manifest && target.networkName) {
      // Ambiguous path: ".../agent-inspector" may be a site base without a
      // trailing slash (e.g. a GitHub Pages project), not a network name.
      // Retry once treating the full path as the base before grading F.
      const altBase = target.base + encodeURIComponent(target.networkName) + "/";
      try {
        const alt = await Inspector.fetchJson(altBase + "agent-manifest.json", fetchFn);
        if (alt && typeof alt === "object" && !Array.isArray(alt)) {
          manifest = alt; manifestError = null;
          target.base = altBase;
          target.manifestUrl = altBase + "agent-manifest.json";
          target.networkName = null;
        }
      } catch { /* keep the original error and target */ }
    }
    const definitions = {};
    const defErrors = {};
    for (const n of manifest?.networks || []) {
      if (!n?.name || !n?.hocon) continue;
      try {
        definitions[n.name] = await Inspector.fetchJson(new URL(n.hocon, target.base).href, fetchFn);
      } catch (e) { definitions[n.name] = null; defErrors[n.name] = String(e.message || e); }
    }
    const report = Inspector.grade(manifest, definitions);
    return {
      ok: true, input: String(input), base: target.base, manifestUrl: target.manifestUrl,
      requestedNetwork: target.networkName, manifestError, defErrors,
      brand: manifest?.brand || null, ...report,
      networkUrl: report.summaries.length ? target.base + report.summaries[0].network : null,
    };
  }
}
