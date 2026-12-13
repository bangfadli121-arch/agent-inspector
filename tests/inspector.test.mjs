import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Inspector } from "../inspector.js";

const root = new URL("../", import.meta.url);
async function ownFiles() {
  const manifest = JSON.parse(await readFile(new URL("agent-manifest.json", root), "utf8"));
  const def = JSON.parse(await readFile(new URL("agent_inspector.network.json", root), "utf8"));
  return { manifest, def };
}

test("resolveTarget handles base, network and manifest URLs", () => {
  assert.equal(Inspector.resolveTarget("https://x.example/agents/").manifestUrl, "https://x.example/agents/agent-manifest.json");
  const net = Inspector.resolveTarget("https://x.example/agents/my_net");
  assert.equal(net.networkName, "my_net");
  assert.equal(net.manifestUrl, "https://x.example/agents/agent-manifest.json");
  assert.equal(Inspector.resolveTarget("http://evil.example/").ok, false);
  assert.equal(Inspector.resolveTarget("").ok, false);
});

test("this site grades itself A / 100", async () => {
  const { manifest, def } = await ownFiles();
  const r = Inspector.grade(manifest, { agent_inspector: def });
  assert.equal(r.score, 100, JSON.stringify(r.checks.filter(c => !c.pass)));
  assert.equal(r.grade, "A");
  assert.equal(r.summaries[0].agents.length, 2);
});

test("broken site gets fixes, not a crash", async () => {
  const fetchFn = async () => ({ ok: false, status: 404, json: async () => ({}) });
  const r = await Inspector.inspect("https://nope.example/", fetchFn);
  assert.equal(r.ok, true);
  assert.equal(r.score, 0);
  assert.ok(r.fixes.length >= 5);
  assert.match(r.manifestError, /404/);
});

test("inspect follows manifest to definition", async () => {
  const { manifest, def } = await ownFiles();
  const fetchFn = async url => ({
    ok: true, status: 200,
    json: async () => url.endsWith("agent-manifest.json") ? manifest : def,
  });
  const r = await Inspector.inspect("https://inspector.example/agent_inspector", fetchFn);
  assert.equal(r.score, 100);
  assert.equal(r.networkUrl, "https://inspector.example/agent_inspector");
});

test("site base without trailing slash is not misread as a network name", async () => {
  const { manifest, def } = await ownFiles();
  const fetchFn = async url => {
    if (url === "https://bangfadli121-arch.github.io/agent-manifest.json")
      return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => url.endsWith("agent-manifest.json") ? manifest : def };
  };
  const r = await Inspector.inspect("bangfadli121-arch.github.io/agent-inspector", fetchFn);
  assert.equal(r.score, 100);
  assert.equal(r.base, "https://bangfadli121-arch.github.io/agent-inspector/");
});

test("agents check fails if any network graph is broken, not just the last", async () => {
  const { manifest, def } = await ownFiles();
  const two = { ...manifest, networks: [
    { name: "broken_net", front_man: "ghost", hocon: "./broken.network.json" },
    manifest.networks[0],
  ] };
  const r = Inspector.grade(two, { broken_net: def, agent_inspector: def });
  assert.equal(r.checks.find(c => c.id === "agents").pass, false);
  assert.match(r.checks.find(c => c.id === "agents").detail, /broken_net/);
});

test("slow manifest fetch times out with a clear error", async () => {
  const fetchFn = (url, opts) => new Promise((_, reject) => {
    opts.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
  });
  await assert.rejects(() => Inspector.fetchJson("https://slow.example/agent-manifest.json", fetchFn, 30), /Timed out/);
});
