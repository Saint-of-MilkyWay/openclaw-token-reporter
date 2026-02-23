# Model Context Window Sizes

This file maps LLM models to their context window sizes for the token reporter.

## Supported Models

| Model | Context Window | Provider |
|-------|---------------|----------|
| **Z.AI GLM Series** | | |
| `zai/glm-5` | 204,800 | Z.AI |
| `zai/glm-4.7` | 204,800 | Z.AI |
| `zai/glm-4.7-flash` | 204,800 | Z.AI |
| `zai/glm-4.7-flashx` | 204,800 | Z.AI |
| **MiniMax** | | |
| `minimax/MiniMax-M2.5` | 200,000 | MiniMax |
| **Anthropic Claude** | | |
| `anthropic/claude-sonnet-4-5` | 200,000 | Anthropic |
| `anthropic/claude-opus-4-5` | 200,000 | Anthropic |
| `anthropic/claude-3-5-sonnet` | 200,000 | Anthropic |
| `anthropic/claude-3-opus` | 200,000 | Anthropic |
| **Google Gemini** | | |
| `google/gemini-3-pro-preview` | 1,000,000 | Google |
| `google/gemini-3-flash-preview` | 1,000,000 | Google |
| `google/gemini-2.5-pro` | 1,000,000 | Google |
| `google/gemini-2.5-flash` | 1,000,000 | Google |
| **OpenAI** | | |
| `openai/gpt-4o` | 128,000 | OpenAI |
| `openai/gpt-4-turbo` | 128,000 | OpenAI |
| `openai/gpt-4` | 8,192 | OpenAI |
| `openai/gpt-3.5-turbo` | 16,385 | OpenAI |
| **OpenRouter Free Tier** | | |
| `openrouter/stepfun/step-3.5-flash:free` | 65,536 | OpenRouter |
| `openrouter/arcee-ai/trinity-large-preview:free` | 32,768 | OpenRouter |

## Adding New Models

To add a new model, edit the `MODEL_CONTEXT_WINDOWS` object in `report.js`:

```javascript
const MODEL_CONTEXT_WINDOWS = {
  // Add your model:
  'provider/model-name': 128000,
  // ...
};
```

## Context Window Degradation

When the context window fills up:

1. **< 50%**: Normal operation
2. **50-75%**: Minor performance impact on long-context tasks
3. **75-90%**: Increased risk of context truncation, compaction triggered
4. **> 90%**: Critical - compaction may drop important context, start fresh session

## Why This Matters

LLMs have a maximum context window size. When your conversation + system prompt + files exceed this limit:

- **Compaction** automatically summarizes old context
- **Truncation** may drop older messages
- **Quality degradation** can occur if important context is lost

The context window meter helps you stay aware of utilization before degradation occurs.
