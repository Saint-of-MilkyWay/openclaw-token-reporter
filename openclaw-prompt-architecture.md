# OpenClaw Prompt Architecture & Context Injection

## Overview

This document explains how OpenClaw assembles the system prompt and injects context for different session types (main DM, threads, subagents).

---

## 1. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           OPENCLAW RUNTIME                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐        │
│  │   Discord DM    │     │  Discord Thread │     │   Subagent      │        │
│  │ agent:main:main │     │ discord:thread:X│     │ subagent:run:Y  │        │
│  └────────┬────────┘     └────────┬────────┘     └────────┬────────┘        │
│           │                       │                       │                  │
│           └───────────────────────┼───────────────────────┘                  │
│                                   │                                          │
│                                   ▼                                          │
│                    ┌──────────────────────────────┐                          │
│                    │  filterBootstrapFilesForSession                         │
│                    │  (checks isSubagentSessionKey)│                          │
│                    └──────────────┬───────────────┘                          │
│                                   │                                          │
│           ┌───────────────────────┼───────────────────────┐                  │
│           │                       │                       │                  │
│           ▼                       ▼                       ▼                  │
│    ┌────────────┐          ┌────────────┐          ┌────────────┐            │
│    │ ALL FILES  │          │ ALL FILES  │          │ LIMITED    │            │
│    │ (7 files)  │          │ (7 files)  │          │ (2 files)  │            │
│    └─────┬──────┘          └─────┬──────┘          └─────┬──────┘            │
│          │                       │                       │                    │
│          └───────────────────────┼───────────────────────┘                    │
│                                  │                                            │
│                                  ▼                                            │
│                    ┌──────────────────────────────┐                           │
│                    │   buildBootstrapContextFiles  │                          │
│                    │   (truncate to maxChars)      │                          │
│                    └──────────────┬───────────────┘                           │
│                                   │                                          │
│                                   ▼                                          │
│                    ┌──────────────────────────────┐                           │
│                    │      buildSystemPrompt        │                          │
│                    │  (assemble final prompt)      │                          │
│                    └──────────────┬───────────────┘                           │
│                                   │                                          │
│                                   ▼                                          │
│                    ┌──────────────────────────────┐                           │
│                    │      LLM API Request          │                          │
│                    │  (system prompt + messages)   │                          │
│                    └──────────────────────────────┘                           │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. System Prompt Assembly Flow

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        SYSTEM PROMPT STRUCTURE                                │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 1. CORE IDENTITY (HARDCODED)                                         │     │
│  │    "You are a personal assistant running inside OpenClaw."           │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 2. TOOLING SECTION (HARDCODED)                                       │     │
│  │    - Tool availability & descriptions                                │     │
│  │    - Tool call style guidelines                                      │     │
│  │    - Subagent spawning hints                                         │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 3. SAFETY SECTION (HARDCODED)                                        │     │
│  │    - No independent goals                                            │     │
│  │    - Human oversight priority                                        │     │
│  │    - No manipulation/safeguard bypass                                │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 4. SKILLS SECTION (DYNAMIC)                                          │     │
│  │    - Available skills list                                           │     │
│  │    - Skill loading instructions                                      │     │
│  │    - Location: ~/.openclaw/skills/*/SKILL.md                         │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 5. MEMORY SECTION (DYNAMIC)                                          │     │
│  │    - Memory search instructions                                      │     │
│  │    - MEMORY.md and memory/*.md references                            │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 6. WORKSPACE INFO (DYNAMIC)                                          │     │
│  │    - Working directory path                                          │     │
│  │    - Repo root (if git detected)                                     │     │
│  │    - Model aliases                                                   │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 7. RUNTIME INFO (DYNAMIC)                                            │     │
│  │    Runtime: agent=X | host=X | repo=X | os=X | node=X | model=X      │     │
│  │    Reasoning: on/off (hidden unless on/stream)                       │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 8. PROJECT CONTEXT ← WORKSPACE BOOTSTRAP FILES                       │     │
│  │    (INJECTED, filtered by session type)                              │     │
│  │                                                                       │     │
│  │    ┌─────────────────────────────────────────────────────────────┐   │     │
│  │    │  AGENTS.md   ← Always loaded                                │   │     │
│  │    │  SOUL.md     ← Filtered for subagents                       │   │     │
│  │    │  TOOLS.md    ← Always loaded                                │   │     │
│  │    │  IDENTITY.md ← Filtered for subagents                       │   │     │
│  │    │  USER.md     ← Filtered for subagents                       │   │     │
│  │    │  HEARTBEAT.md ← Filtered for subagents                      │   │     │
│  │    │  BOOTSTRAP.md ← Filtered for subagents                      │   │     │
│  │    └─────────────────────────────────────────────────────────────┘   │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                    │                                          │
│                                    ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │ 9. OPTIONAL SECTIONS                                                 │     │
│  │    - Extra system prompt (if provided)                               │     │
│  │    - Group chat context                                              │     │
│  │    - Sandbox info                                                    │     │
│  │    - TTS hints                                                       │     │
│  └─────────────────────────────────────────────────────────────────────┘     │
│                                                                               │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Bootstrap File Loading by Session Type

### Session Types

| Session Type | Session Key Pattern | Example | isSubagent? |
|--------------|---------------------|---------|-------------|
| Main DM | `agent:main:main` | `agent:main:main` | NO |
| Discord Thread | `agent:main:discord:thread:12345` | Thread in DM | NO |
| Group Chat | `agent:main:discord:group:67890` | Server channel | NO |
| Subagent | `subagent:run:abc123` | Spawned via sessions_spawn | YES |
| Cron | `cron:job-id` | Scheduled task | NO |

### File Filtering Logic

```javascript
// From: agent-scope-DRERpO5H.js

const SUBAGENT_BOOTSTRAP_ALLOWLIST = new Set([
  DEFAULT_AGENTS_FILENAME,  // AGENTS.md
  DEFAULT_TOOLS_FILENAME    // TOOLS.md
]);

function filterBootstrapFilesForSession(files, sessionKey) {
  // If NOT a subagent session key → return ALL files
  if (!sessionKey || !isSubagentSessionKey(sessionKey)) {
    return files;
  }
  
  // If IS a subagent → filter to allowlist only
  return files.filter((file) => SUBAGENT_BOOTSTRAP_ALLOWLIST.has(file.name));
}

function isSubagentSessionKey(sessionKey) {
  const raw = (sessionKey ?? "").trim();
  if (!raw) return false;
  if (raw.toLowerCase().startsWith("subagent:")) return true;
  const parsed = parseAgentSessionKey(raw);
  return Boolean((parsed?.rest ?? "").toLowerCase().startsWith("subagent:"));
}
```

### Result Matrix

| File | Main DM | Discord Thread | Subagent |
|------|---------|----------------|----------|
| AGENTS.md | ✅ Loaded | ✅ Loaded | ✅ Loaded |
| SOUL.md | ✅ Loaded | ✅ Loaded | ❌ Filtered |
| TOOLS.md | ✅ Loaded | ✅ Loaded | ✅ Loaded |
| IDENTITY.md | ✅ Loaded | ✅ Loaded | ❌ Filtered |
| USER.md | ✅ Loaded | ✅ Loaded | ❌ Filtered |
| HEARTBEAT.md | ✅ Loaded | ✅ Loaded | ❌ Filtered |
| BOOTSTRAP.md | ✅ Loaded | ✅ Loaded | ❌ Filtered |

---

## 4. Key Source Files

| File | Purpose |
|------|---------|
| `dist/agent-scope-DRERpO5H.js` | Session key parsing, bootstrap file loading/filtering |
| `dist/pi-embedded-8DITBEle.js` | System prompt building, runtime assembly |
| `dist/pi-embedded-helpers-CMPLJuLB.js` | `buildBootstrapContextFiles`, truncation logic |

---

## 5. Where to Add Global System Prompt

### Current Options

| Location | Applies To | Config Field |
|----------|------------|--------------|
| `agents.defaults.systemPrompt` | All sessions | **DOES NOT EXIST** (needs feature) |
| `channels.discord.guilds.X.channels.Y.systemPrompt` | Specific Discord channel | Exists |
| `agents.defaults.compaction.memoryFlush.systemPrompt` | Memory flush only | Exists (limited use) |

### Proposed Addition

To add a global `systemPrompt` that applies to ALL session types (including threads), the code would need to be modified in:

1. **Config Schema** (`openclaw` source):
   ```json
   {
     "agents": {
       "defaults": {
         "systemPrompt": "string (optional)"
       }
     }
   }
   ```

2. **System Prompt Builder** (`pi-embedded-8DITBEle.js`):
   ```javascript
   function buildAgentSystemPrompt(params) {
     // ... existing code ...
     
     // Add after line ~where extraSystemPrompt is handled:
     const globalSystemPrompt = params.config?.agents?.defaults?.systemPrompt?.trim();
     if (globalSystemPrompt) {
       lines.push("## Global Instructions", globalSystemPrompt, "");
     }
     
     // ... rest of function ...
   }
   ```

3. **Config Pass-through** (`pi-embedded-8DITBEle.js`):
   Ensure `config` is passed to `buildAgentSystemPrompt` so it can read the new field.

---

## 6. Caching Behavior

OpenClaw uses **prompt caching** via the LLM provider's cache API:

| Component | Cached? | Notes |
|-----------|---------|-------|
| Core system prompt | ✅ Yes | Static content, high cache hit |
| Tool descriptions | ✅ Yes | Static per-session |
| Skills section | ✅ Yes | Changes infrequently |
| Bootstrap files | ✅ Yes | Cached on first read |
| Conversation history | ✅ Yes | Grows with session |

The cache is managed by the LLM provider (e.g., Anthropic, Gemini). OpenClaw marks certain parts of the prompt as "cacheable" and the provider returns `cacheRead` tokens in the usage response.

---

## 7. Quick Reference: Token Reporting Location

The token reporting instruction is currently in:
- `SOUL.md` (works for main DM, threads, groups)
- NOT loaded for subagents

To make it work everywhere, either:
1. Add `agents.defaults.systemPrompt` config field (requires code change)
2. Add instruction to `AGENTS.md` (would work for subagents too)
