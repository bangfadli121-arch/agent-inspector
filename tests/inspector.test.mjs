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
