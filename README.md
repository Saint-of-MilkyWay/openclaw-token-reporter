# OpenClaw Token Reporter

A token usage reporting tool for OpenClaw that provides real-time visibility into LLM token consumption.

## What This Does

This tool extracts **actual token usage** from OpenClaw session files and generates human-readable reports showing:

- **Per-turn metrics**: Input/output tokens, cached context size, tool calls
- **Session totals**: Cumulative token usage, cache re-reads

## Installation

### 1. Copy the `token-counter` folder

Place it in `~/.openclaw/tools/token-counter/`

```
~/.openclaw/tools/
└── token-counter/
    ├── report.js          # Main reporter script
    ├── api-usage.js       # Reads OpenClaw session files
    └── tool-count.json    # Tool call counter state
```

### 2. Add to AGENTS.md

Add this to your `~/.openclaw/workspace/AGENTS.md`:

```markdown
## Token Reporting (REQUIRED - Every Message)

After EVERY response, run the token reporter and append the output:

\`\`\`bash
node ~/.openclaw/tools/token-counter/report.js --tools N
\`\`\`

Where `N` = number of tool calls you made this turn.
```

## Usage

### Manual Run

```bash
# After each assistant response
node ~/.openclaw/tools/token-counter/report.js --tools 5
```

### Output Format

```
📊 **Turn #5**
   New: 1,234 in / 456 out
   Context: 23,456 cached (system prompt + files + history)
   Tools: 3 calls
📊 **Session**
   New tokens: 12,345 (10,000 in / 2,345 out)
   Total processed: 45,678 (includes 33,333 cache re-reads)
```

### Metrics Explained

| Metric | Meaning |
|--------|---------|
| **Turn New** | Fresh tokens generated this exchange (user input + assistant output) |
| **Turn Context** | Cached context being carried (system prompt + files + history) |
| **Context Window Input** | Total tokens sent to LLM this turn (new + cached) |
| **Context Window %** | How full the model's context window is (prevents degradation) |
| **Session New** | Total unique tokens created this session |
| **Session Total Processed** | Everything the LLM read, including re-reading context each turn |
| **Cache Re-reads** | Cumulative context re-reads (grows with conversation length) |

### Context Window Indicators

| Emoji | Status | Action |
|-------|--------|--------|
| 🟢 | < 50% used | Healthy - no action needed |
| 🟡 | 50-74% used | Caution - consider summarizing old context |
| 🟠 | 75-89% used | Warning - context degradation may occur |
| 🔴 | ≥ 90% used | Critical - start new session or reduce context |

The progress bar `[███████░░░]` visually shows context window utilization.

## How It Works

1. **Reads session files** from `~/.openclaw/agents/main/sessions/*.jsonl`
2. **Extracts `usage` data** from LLM API responses (Anthropic, Gemini, etc.)
3. **Calculates metrics** per-turn and cumulative
4. **Returns formatted output** for appending to messages

## Architecture

See [openclaw-prompt-architecture.md](./openclaw-prompt-architecture.md) for detailed diagrams of:

- How OpenClaw assembles the system prompt
- Which files are loaded for different session types
- Where bootstrap files are filtered
- How to add custom instructions globally

## Files

```
token-counter/
├── report.js           # Main entry point - generates formatted report
├── api-usage.js        # Parses OpenClaw session .jsonl files
├── track.js            # Optional: manual token tracking (not used by default)
├── tool-count.json     # State file for tool call counter
└── track-state.json    # State file for manual tracking
```

## Customization

### Change Output Format

Edit `report.js` to modify the output format. The current format:

```javascript
console.log(`📊 **Turn #${sessionTurns}**`);
console.log(`   New: ${format(turnInput)} in / ${format(turnOutput)} out`);
console.log(`   Context: ${format(turnCache)} cached (system prompt + files + history)`);
console.log(`   Tools: ${toolCount} calls`);
console.log(`📊 **Session**`);
console.log(`   New tokens: ${format(sessionNew)} (${format(sessionInput)} in / ${format(sessionOutput)} out)`);
console.log(`   Total processed: ${format(totalProcessed)} (includes ${format(sessionCacheRead)} cache re-reads)`);
```

### Add to Other Tools

The `api-usage.js` script can be used standalone:

```bash
# Full session report
node ~/.openclaw/tools/token-counter/api-usage.js

# Last turn only (compact)
node ~/.openclaw/tools/token-counter/api-usage.js --last

# Specific session file
node ~/.openclaw/tools/token-counter/api-usage.js --session /path/to/session.jsonl
```

## Requirements

- Node.js 18+
- OpenClaw (tested with 2026.2.x)
- LLM provider that returns token usage (Anthropic, Gemini, OpenRouter, etc.)

## License

MIT
