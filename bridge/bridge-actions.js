import { Inspector } from "../inspector.js";

// Shared reads for other agentic websites: any caller may ask this network
// to grade a public site. Returns only what public artifacts show.
class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "get_inspector_state",
      description: "Read what Agent Inspector does and what it cannot do.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({
        tool: "Agent Inspector",
        whatItDoes: "Grades any published open agentic website against the Worldwide Agentic Web MVP spec.",
        lastReport: null, inspectedCount: 0, history: [],
        cannotDo: ["It cannot run another site's agents.", "A high score is not a safety certification."],
      }),
    });
    actions.register({
      name: "inspect_site",
      description: "Inspect a published open agentic website by URL and return its spec-readiness grade, evidence, agents and fixes. Read-only.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: {
        type: "object", additionalProperties: false, required: ["url"],
        properties: { url: { type: "string" } },
      },
      execute: args => Inspector.inspect(args.url),
    });
    actions.register({
      name: "inspect_self",
      description: "Grade the Agent Inspector site itself.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => Inspector.inspect(new URL("../", import.meta.url).href),
    });
  }
}
export const registerActions = BridgeActions.registerActions;
