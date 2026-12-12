import { App } from "./script.js";

// Read-only actions: the agent can inspect public sites and read this page.
class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_inspector_state",
      description: "Read what Agent Inspector does, the last inspection report on this page, inspection history, and what it cannot do. Call before answering about a previous inspection.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "inspect_site",
      description: "Inspect a published open agentic website by URL: fetches its agent-manifest.json and network definition, grades spec-readiness 0-100 with evidence per check, lists its agents and exact fixes, and shows the report on the page. Call when the visitor gives a site or network URL to check. Read-only; sends no credentials.",
      effect: "read",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["url"],
        properties: { url: { type: "string", description: "Site base URL, network URL, or agent-manifest.json URL." } },
      },
      execute: args => App.page.inspectSite(args.url),
    });
    actions.register({
      name: "inspect_self",
      description: "Inspect this Agent Inspector site itself and return its grade and evidence. Call when asked whether this site follows the spec it checks.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.inspectSelf(),
    });
  }
}
export const registerActions = SiteActions.registerActions;
