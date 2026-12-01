/**
 * @file server/src/providers/custom.js
 * @description Provider adapter for custom fine-tuned models (Ollama, vLLM, llama.cpp, Local/Remote endpoints).
 * Connects directly to OpenAI-compatible /v1/chat/completions endpoints.
 */

const { buildPrompt, parseAiResponse } = require('./base');

class CustomModelProvider {
    constructor(config) {
        this.config = config;
        this.endpoint = config.endpoint || 'http://localhost:11434/v1/chat/completions';
        this.model = config.model || 'autoform-qwen1.5b';
        this.apiKey = config.apiKey || 'local';
        this.timeoutMs = config.timeoutMs || 12000;
    }

    async solve(questionData) {
        const { systemPrompt, userPrompt } = buildPrompt(questionData);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

        try {
            const res = await fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: 0.1,
                    max_tokens: 512
                }),
                signal: controller.signal
            });

            if (!res.ok) {
                const errText = await res.text().catch(() => '');
                throw new Error(`Custom model endpoint returned HTTP ${res.status}: ${errText.slice(0, 200)}`);
            }

            const data = await res.json();
            const rawContent = data.choices && data.choices[0] && data.choices[0].message
                ? data.choices[0].message.content
                : '';

            return parseAiResponse(rawContent, questionData);
        } finally {
            clearTimeout(timeout);
        }
    }
}

module.exports = CustomModelProvider;
