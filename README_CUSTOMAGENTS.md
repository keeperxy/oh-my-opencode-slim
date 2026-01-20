# Custom Agents / Benutzerdefinierte Agenten

## English

### Overview

Custom agents allow you to extend the orchestrator with your own specialized agents. Each custom agent gets its own prompt, model configuration, and can be automatically integrated into the orchestrator's delegation logic.

### Configuration

Add custom agents to your `~/.config/opencode/oh-my-opencode-slim.json` or project-level `.opencode/oh-my-opencode-slim.json`:

```jsonc
{
  "custom_agents": [
    {
      "name": "coder",
      "description": "Primary agent for code writing tasks",
      "prompt": "You are a code writing specialist. Focus on clean, efficient implementations...",
      "model": "google/gemini-3-flash",
      "temperature": 0.1,
      "skills": ["playwright"],
      "orchestrator_hint": "- Role: Code writing specialist\n- Capabilities: Writes clean, efficient code with best practices\n- Triggers: \"write code\", \"implement\", \"create function\"\n- Delegate to @coder when you need:\n  * New code implementations\n  * File creation tasks\n  * Boilerplate generation"
    }
  ],
  
  "orchestrator": {
    "prompt_append": "## Custom Delegation Rules\n\nPrefer @coder over @fixer for all new code writing tasks."
  }
}
```

### Field Reference

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Unique agent name (no `@` prefix, no conflicts with built-ins) |
| `description` | No | Shown in agent picker UI |
| `prompt` | Yes | The agent's system prompt |
| `model` | No | Model to use (defaults to fixer's model) |
| `temperature` | No | LLM temperature (0-2, default: 0.1) |
| `skills` | No | Array of skills the agent can use |
| `orchestrator_hint` | No | Injected into orchestrator's `<Agents>` section |

### Orchestrator Integration

There are two ways to make the orchestrator aware of your custom agents:

1. **Per-agent hints** (`orchestrator_hint`): Added to the `<Agents>` section, describing when to delegate to this specific agent.

2. **Global rules** (`orchestrator.prompt_append`): Appended to the end of the orchestrator prompt for cross-cutting delegation policies.

### Reserved Names

The following names cannot be used for custom agents:
- `orchestrator`, `explorer`, `librarian`, `oracle`, `designer`, `fixer`
- Aliases: `explore`, `frontend-ui-ux-engineer`

### Example: Documentation Writer Agent

```jsonc
{
  "custom_agents": [
    {
      "name": "docwriter",
      "description": "Technical documentation specialist",
      "prompt": "You are a technical documentation specialist. Write clear, concise documentation with examples. Follow the project's existing documentation style.",
      "orchestrator_hint": "- Role: Documentation writer\n- Capabilities: Creates README files, API docs, inline comments\n- Triggers: \"document\", \"write docs\", \"add comments\"\n- Delegate to @docwriter for documentation tasks"
    }
  ]
}
```

---

## Deutsch

### Überblick

Custom Agents ermöglichen es, den Orchestrator mit eigenen spezialisierten Agenten zu erweitern. Jeder Custom Agent erhält seinen eigenen Prompt, Modell-Konfiguration und kann automatisch in die Delegationslogik des Orchestrators integriert werden.

### Konfiguration

Füge Custom Agents zu deiner `~/.config/opencode/oh-my-opencode-slim.json` oder projektspezifischen `.opencode/oh-my-opencode-slim.json` hinzu:

```jsonc
{
  "custom_agents": [
    {
      "name": "coder",
      "description": "Haupt-Agent für Code-Schreib-Aufgaben",
      "prompt": "Du bist ein Code-Schreib-Spezialist. Fokussiere dich auf saubere, effiziente Implementierungen...",
      "model": "google/gemini-3-flash",
      "temperature": 0.1,
      "skills": ["playwright"],
      "orchestrator_hint": "- Role: Code-Schreib-Spezialist\n- Capabilities: Schreibt sauberen, effizienten Code nach Best Practices\n- Triggers: \"schreibe code\", \"implementiere\", \"erstelle funktion\"\n- Delegiere an @coder wenn du brauchst:\n  * Neue Code-Implementierungen\n  * Datei-Erstellungs-Aufgaben\n  * Boilerplate-Generierung"
    }
  ],
  
  "orchestrator": {
    "prompt_append": "## Eigene Delegationsregeln\n\nBevorzuge @coder gegenüber @fixer für alle neuen Code-Schreib-Aufgaben."
  }
}
```

### Feld-Referenz

| Feld | Erforderlich | Beschreibung |
|------|--------------|--------------|
| `name` | Ja | Eindeutiger Agent-Name (ohne `@`-Präfix, keine Konflikte mit Built-ins) |
| `description` | Nein | Wird in der Agent-Auswahl-UI angezeigt |
| `prompt` | Ja | Der System-Prompt des Agents |
| `model` | Nein | Zu verwendendes Modell (Standard: Fixer's Modell) |
| `temperature` | Nein | LLM-Temperatur (0-2, Standard: 0.1) |
| `skills` | Nein | Array von Skills, die der Agent nutzen kann |
| `orchestrator_hint` | Nein | Wird in die `<Agents>`-Sektion des Orchestrators eingefügt |

### Orchestrator-Integration

Es gibt zwei Wege, den Orchestrator über Custom Agents zu informieren:

1. **Agent-spezifische Hints** (`orchestrator_hint`): Werden zur `<Agents>`-Sektion hinzugefügt und beschreiben, wann an diesen spezifischen Agent delegiert werden soll.

2. **Globale Regeln** (`orchestrator.prompt_append`): Werden ans Ende des Orchestrator-Prompts angehängt für übergreifende Delegationsrichtlinien.

### Reservierte Namen

Folgende Namen können nicht für Custom Agents verwendet werden:
- `orchestrator`, `explorer`, `librarian`, `oracle`, `designer`, `fixer`
- Aliase: `explore`, `frontend-ui-ux-engineer`

### Beispiel: Dokumentations-Schreiber-Agent

```jsonc
{
  "custom_agents": [
    {
      "name": "docwriter",
      "description": "Technischer Dokumentations-Spezialist",
      "prompt": "Du bist ein technischer Dokumentations-Spezialist. Schreibe klare, präzise Dokumentation mit Beispielen. Folge dem bestehenden Dokumentationsstil des Projekts.",
      "orchestrator_hint": "- Role: Dokumentations-Schreiber\n- Capabilities: Erstellt README-Dateien, API-Docs, Inline-Kommentare\n- Triggers: \"dokumentiere\", \"schreibe doku\", \"füge kommentare hinzu\"\n- Delegiere an @docwriter für Dokumentationsaufgaben"
    }
  ]
}
```

### Tipps

- **Model-Wahl**: Für einfache Aufgaben reicht oft ein schnelles/günstiges Modell. Für komplexe Reasoning-Aufgaben ein leistungsstärkeres.
- **Orchestrator-Hint Format**: Orientiere dich am Format der Built-in Agents (Role, Capabilities, Triggers, Delegate-Beispiele).
- **Naming**: Wähle kurze, beschreibende Namen ohne Sonderzeichen.
