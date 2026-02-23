# Token Counter for OpenClaw

Deterministic token counting for instructions sent to OpenClaw.

## Files

- **`tokenize.js`** - Main token counter CLI
- **`analyze-session.js`** - Analyze past sessions for token usage

## Quick Usage

### Count tokens in text

```bash
# Basic usage
node ~/.openclaw/tools/token-counter/tokenize.js "Write a hello world program"

# From file
node ~/.openclaw/tools/token-counter/tokenize.js --file instruction.txt

# Pipe input
echo "Explain quantum physics" | node ~/.openclaw/tools/token-counter/tokenize.js

# JSON output
node ~/.openclaw/tools/token-counter/tokenize.js --json "Your instruction"

# Specify model
node ~/.openclaw/tools/token-counter/tokenize.js --model minimax "Your text"
```

### Analyze sessions

```bash
# Analyze specific session
node ~/.openclaw/tools/token-counter/analyze-session.js /path/to/session.jsonl

# Last 5 sessions
node ~/.openclaw/tools/token-counter/analyze-session.js --last 5

# JSON output
node ~/.openclaw/tools/token-counter/analyze-session.js --last 1 --json
```

## Deterministic Guarantee

Same input → Same token count, always.

The tokenizer uses a deterministic algorithm that approximates BPE-style tokenization without external dependencies. It's consistent across runs but provides estimates rather than exact counts (which require model-specific tokenizers).

## Integration

Add to your shell:

```bash
alias tokens='node ~/.openclaw/tools/token-counter/tokenize.js'
alias session-tokens='node ~/.openclaw/tools/token-counter/analyze-session.js'
```

Then use:

```bash
tokens "Write a REST API"
session-tokens --last 3
```
