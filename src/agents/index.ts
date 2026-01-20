import type { AgentConfig as SDKAgentConfig } from "@opencode-ai/sdk";
import { DEFAULT_MODELS, type PluginConfig, type AgentOverrideConfig, type CustomAgentConfig } from "../config";
import { createOrchestratorAgent, type AgentDefinition, type OrchestratorPromptOptions } from "./orchestrator";
import { createOracleAgent } from "./oracle";
import { createLibrarianAgent } from "./librarian";
import { createExplorerAgent } from "./explorer";
import { createDesignerAgent } from "./designer";
import { createFixerAgent } from "./fixer";

export type { AgentDefinition } from "./orchestrator";

type AgentFactory = (model: string) => AgentDefinition;

/** Map old agent names to new names for backward compatibility */
const AGENT_ALIASES: Record<string, string> = {
  "explore": "explorer",
  "frontend-ui-ux-engineer": "designer",
};

/** Reserved names that cannot be used for custom agents */
const RESERVED_NAMES = new Set([
  "orchestrator",
  ...Object.keys(AGENT_ALIASES),
]);

function getOverride(overrides: Record<string, AgentOverrideConfig>, name: string): AgentOverrideConfig | undefined {
  return overrides[name] ?? overrides[Object.keys(AGENT_ALIASES).find(k => AGENT_ALIASES[k] === name) ?? ""];
}

function applyOverrides(agent: AgentDefinition, override: AgentOverrideConfig): void {
  if (override.model) agent.config.model = override.model;
  if (override.temperature !== undefined) agent.config.temperature = override.temperature;
  if (override.prompt) agent.config.prompt = override.prompt;
  if (override.prompt_append) {
    agent.config.prompt = `${agent.config.prompt}\n\n${override.prompt_append}`;
  }
}

type PermissionValue = "ask" | "allow" | "deny";

function applyDefaultPermissions(agent: AgentDefinition): void {
  const existing = (agent.config.permission ?? {}) as Record<string, PermissionValue>;
  agent.config.permission = { ...existing, question: "allow" } as SDKAgentConfig["permission"];
}

/** Constants for agent classification */
export const PRIMARY_AGENT_NAMES = ["orchestrator"] as const;
export type PrimaryAgentName = (typeof PRIMARY_AGENT_NAMES)[number];

export const SUBAGENT_NAMES = ["explorer", "librarian", "oracle", "designer", "fixer"] as const;
export type SubagentName = (typeof SUBAGENT_NAMES)[number];

export function getPrimaryAgentNames(): PrimaryAgentName[] {
  return [...PRIMARY_AGENT_NAMES];
}

export function getSubagentNames(): SubagentName[] {
  return [...SUBAGENT_NAMES];
}

export function isBuiltinSubagent(name: string): name is SubagentName {
  return (SUBAGENT_NAMES as readonly string[]).includes(name);
}

/** @deprecated Use isBuiltinSubagent instead */
export const isSubagent = isBuiltinSubagent;

/** Agent factories indexed by name */
const SUBAGENT_FACTORIES: Record<SubagentName, AgentFactory> = {
  explorer: createExplorerAgent,
  librarian: createLibrarianAgent,
  oracle: createOracleAgent,
  designer: createDesignerAgent,
  fixer: createFixerAgent,
};

/** Get list of agent names */
export function getAgentNames(): SubagentName[] {
  return getSubagentNames();
}

/**
 * Validate custom agent names to prevent conflicts
 * @throws Error if a name conflict is detected
 */
export function validateCustomAgentNames(customAgents: CustomAgentConfig[]): void {
  const builtinNames = new Set([...SUBAGENT_NAMES, ...RESERVED_NAMES]);
  const customNames = new Set<string>();

  for (const agent of customAgents) {
    const name = agent.name.toLowerCase();
    
    // Check against built-ins
    if (builtinNames.has(name)) {
      throw new Error(
        `Custom agent name "${agent.name}" conflicts with built-in agent or reserved name. ` +
        `Reserved names: ${[...builtinNames].join(", ")}`
      );
    }
    
    // Check for @ prefix
    if (agent.name.startsWith("@")) {
      throw new Error(
        `Custom agent name "${agent.name}" cannot start with '@'. ` +
        `The @ prefix is added automatically in prompt references.`
      );
    }
    
    // Check for duplicates within custom agents
    if (customNames.has(name)) {
      throw new Error(`Duplicate custom agent name: "${agent.name}"`);
    }
    customNames.add(name);
  }
}

/**
 * Create a custom agent from config
 */
function createCustomAgent(config: CustomAgentConfig, defaultModel: string): AgentDefinition {
  return {
    name: config.name,
    description: config.description,
    config: {
      model: config.model ?? defaultModel,
      temperature: config.temperature ?? 0.1,
      prompt: config.prompt,
    },
  };
}

export function createAgents(config?: PluginConfig): AgentDefinition[] {
  const disabledAgents = new Set(config?.disabled_agents ?? []);
  const agentOverrides = config?.agents ?? {};
  const customAgents = config?.custom_agents ?? [];

  // Validate custom agent names
  if (customAgents.length > 0) {
    validateCustomAgentNames(customAgents);
  }

  // TEMP: If fixer has no config, inherit from librarian's model to avoid breaking
  // existing users who don't have fixer in their config yet
  const getModelForAgent = (name: SubagentName): string => {
    if (name === "fixer" && !getOverride(agentOverrides, "fixer")?.model) {
      return getOverride(agentOverrides, "librarian")?.model ?? DEFAULT_MODELS["librarian"];
    }
    return DEFAULT_MODELS[name];
  };

  // Default model for custom agents (inherit from fixer/librarian)
  const customAgentDefaultModel = getModelForAgent("fixer");

  // 1. Gather all built-in sub-agent proto-definitions
  const protoSubAgents = (Object.entries(SUBAGENT_FACTORIES) as [SubagentName, AgentFactory][]).map(
    ([name, factory]) => factory(getModelForAgent(name))
  );

  // 2. Apply common filtering and overrides to built-in agents
  const builtinSubAgents = protoSubAgents
    .filter((a) => !disabledAgents.has(a.name))
    .map((agent) => {
      const override = getOverride(agentOverrides, agent.name);
      if (override) {
        applyOverrides(agent, override);
      }
      return agent;
    });

  // 3. Create custom agents
  const customSubAgents = customAgents
    .filter((c) => !disabledAgents.has(c.name))
    .map((c) => createCustomAgent(c, customAgentDefaultModel));

  // 4. Combine all subagents
  const allSubAgents = [...builtinSubAgents, ...customSubAgents];

  // 5. Create Orchestrator (with custom agents and config for dynamic prompt)
  const orchestratorModel =
    getOverride(agentOverrides, "orchestrator")?.model ?? DEFAULT_MODELS["orchestrator"];
  
  const orchestratorPromptOptions: OrchestratorPromptOptions = {
    customAgents,
    orchestratorConfig: config?.orchestrator,
  };
  
  const orchestrator = createOrchestratorAgent(orchestratorModel, orchestratorPromptOptions);
  applyDefaultPermissions(orchestrator);
  
  const oOverride = getOverride(agentOverrides, "orchestrator");
  if (oOverride) {
    applyOverrides(orchestrator, oOverride);
  }

  return [orchestrator, ...allSubAgents];
}

/** Track custom agent names for isSubagent checks */
let _customAgentNames: Set<string> = new Set();

export function getAgentConfigs(config?: PluginConfig): Record<string, SDKAgentConfig> {
  // Update custom agent names for isSubagent checks
  _customAgentNames = new Set((config?.custom_agents ?? []).map(a => a.name));
  
  const agents = createAgents(config);
  return Object.fromEntries(
    agents.map((a) => {
      const sdkConfig: SDKAgentConfig = { ...a.config, description: a.description };

      // Apply classification-based visibility and mode
      const isSubagentType = isBuiltinSubagent(a.name) || _customAgentNames.has(a.name);
      if (isSubagentType) {
        sdkConfig.mode = "subagent";
        sdkConfig.hidden = true;
      } else if (a.name === "orchestrator") {
        sdkConfig.mode = "primary";
      }

      return [a.name, sdkConfig];
    })
  );
}
