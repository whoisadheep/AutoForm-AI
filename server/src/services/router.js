/**
 * @file server/src/services/router.js
 * @description Intelligent Multi-Provider Router with auto-failover, health metrics, and latency measurement.
 */

const config = require('../config');
const GroqProvider = require('../providers/groq');
const GeminiProvider = require('../providers/gemini');
const NvidiaProvider = require('../providers/nvidia');
const OpenRouterProvider = require('../providers/openrouter');
const LayaProvider = require('../providers/laya');
const CustomModelProvider = require('../providers/custom');
const { CircuitBreaker } = require('./circuitBreaker');

class ProviderRouter {
    constructor() {
        this.providers = new Map();
        this.metrics = new Map();
        this.circuitBreaker = new CircuitBreaker({
            failureThreshold: 3,
            resetTimeoutMs: 30000 // 30 seconds cooldown before testing recovery
        });

        // Initialize enabled providers
        if (config.providers.custom && config.providers.custom.enabled) {
            this.providers.set('custom', new CustomModelProvider(config.providers.custom));
            this.metrics.set('custom', { success: 0, failures: 0, avgLatencyMs: 0 });
        }
        if (config.providers.laya && config.providers.laya.enabled) {
            this.providers.set('laya', new LayaProvider(config.providers.laya));
            this.metrics.set('laya', { success: 0, failures: 0, avgLatencyMs: 0 });
        }
        if (config.providers.groq.enabled) {
            this.providers.set('groq', new GroqProvider(config.providers.groq));
            this.metrics.set('groq', { success: 0, failures: 0, avgLatencyMs: 0 });
        }
        if (config.providers.gemini.enabled) {
            this.providers.set('gemini', new GeminiProvider(config.providers.gemini));
            this.metrics.set('gemini', { success: 0, failures: 0, avgLatencyMs: 0 });
        }
        if (config.providers.openrouter && config.providers.openrouter.enabled) {
            this.providers.set('openrouter', new OpenRouterProvider(config.providers.openrouter));
            this.metrics.set('openrouter', { success: 0, failures: 0, avgLatencyMs: 0 });
        }
        if (config.providers.nvidia.enabled) {
            this.providers.set('nvidia', new NvidiaProvider(config.providers.nvidia));
            this.metrics.set('nvidia', { success: 0, failures: 0, avgLatencyMs: 0 });
        }

        // Priority order: Custom Fine-Tuned Model (local/dedicated) -> Laya (System-1 local reflex) -> Groq (ultra fast) -> Gemini (ultra reliable) -> OpenRouter (free backup) -> NVIDIA (backup)
        this.priority = ['custom', 'laya', 'groq', 'gemini', 'openrouter', 'nvidia'];
    }

    /**
     * Solves a question using the best available provider with automatic fallback and circuit breaking.
     * Enforces data-sensitivity routing: requests containing personal profile context (PII)
     * are strictly routed through zero-retention / no-training allow-listed providers.
     * @param {Object} questionData 
     * @returns {Promise<{ answer?: string, answers?: string[], provider: string, latencyMs: number }>}
     */
    async solve(questionData) {
        const availableProviders = this.priority.filter(p => this.providers.has(p));

        if (availableProviders.length === 0) {
            throw new Error('No AI providers configured on the server. Please check environment variables.');
        }

        // Data-Sensitivity Classification:
        // Any request containing custom user profile context / memory snippets is classified as PII
        const hasPersonalContext = Boolean(
            questionData.hasPii === true ||
            (typeof questionData.customContext === 'string' && questionData.customContext.trim().length > 0)
        );

        const piiAllowed = this.piiAllowedProviders || config.piiAllowedProviders || ['custom', 'groq', 'gemini'];

        let candidateProviders;
        if (hasPersonalContext) {
            // Strictly restrict to allow-listed zero-retention / no-training routes (e.g. Groq with ZDR)
            candidateProviders = availableProviders.filter(p => piiAllowed.includes(p));

            if (candidateProviders.length === 0) {
                const err = new Error(
                    `No zero-retention AI providers are configured or available to process personal profile data. Allowed routes: [${piiAllowed.join(', ')}]. Please try again shortly.`
                );
                err.code = 'PII_PROVIDER_UNAVAILABLE';
                err.statusCode = 503;
                err.retryable = true;
                throw err;
            }
        } else {
            // Non-PII request (general question): full multi-provider failover chain allowed
            candidateProviders = availableProviders;
        }

        // Task-Specific Routing (Specialized Form Model vs Academic Quiz/Knowledge):
        // Our custom fine-tuned model is specialized for form fields, applicant identity,
        // and registration dropdowns. If a question is an academic quiz, trivia, or general
        // knowledge assessment, bypass 'custom' and route directly to general reasoning models (Groq 70B / Gemini).
        if (this.isQuizOrAcademicQuestion(questionData)) {
            candidateProviders = candidateProviders.filter(p => p !== 'custom');
        }

        const errors = [];

        for (const providerName of candidateProviders) {
            const provider = this.providers.get(providerName);

            // Check Circuit Breaker: fail fast (0ms) if provider is currently tripped
            if (!this.circuitBreaker.canExecute(providerName)) {
                const cbState = this.circuitBreaker.getState(providerName);
                const retryInSec = Math.ceil(cbState.timeUntilNextProbeMs / 1000);
                console.warn(`[Router] Provider '${providerName}' circuit is OPEN (bypassing immediately, retry in ${retryInSec}s).`);
                errors.push({ provider: providerName, error: `Circuit OPEN (bypassed, canary probe in ${retryInSec}s)` });
                continue;
            }

            // Check Key Availability: fail fast (0ms) if all keys are currently on 429 cooldown
            if (provider.rotator && !provider.rotator.hasAvailableKey()) {
                console.warn(`[Router] Provider '${providerName}' all keys in 429 cooldown. Bypassing immediately...`);
                errors.push({ provider: providerName, error: 'All API keys on cooldown (429 rate limit)' });
                continue;
            }

            const startTime = Date.now();

            try {
                const result = await provider.solve(questionData);
                const latencyMs = Date.now() - startTime;

                this.recordMetric(providerName, true, latencyMs);
                this.circuitBreaker.recordSuccess(providerName);

                return {
                    ...result,
                    provider: providerName,
                    tier: questionData.isPro ? 'pro' : 'free',
                    modelTier: questionData.isPro ? '70b-flagship-reasoning' : 'standard',
                    latencyMs
                };

            } catch (err) {
                const latencyMs = Date.now() - startTime;
                this.recordMetric(providerName, false, latencyMs);

                // Graceful handoffs (e.g., Laya delegating an essay or low-confidence question) should not trip the circuit breaker
                if (!err.isHandoff) {
                    this.circuitBreaker.recordFailure(providerName, err);
                    console.warn(`[Router] Provider '${providerName}' failed (${err.message}). Attempting failover...`);
                } else {
                    console.log(`[Router] Provider '${providerName}' delegated (${err.message}). Proceeding down priority chain...`);
                }

                errors.push({ provider: providerName, error: err.message });
            }
        }

        const summary = errors.map(e => `${e.provider}: ${e.error}`).join(' | ');

        if (hasPersonalContext) {
            const err = new Error(
                `All zero-retention AI providers failed for personal profile data: ${summary}. Request was not routed to secondary non-zero-retention providers.`
            );
            err.code = 'PII_PROVIDER_UNAVAILABLE';
            err.statusCode = 503;
            err.retryable = true;
            throw err;
        }

        throw new Error(`All providers failed: ${summary}`);
    }

    recordMetric(providerName, isSuccess, latencyMs) {
        let m = this.metrics.get(providerName);
        if (!m) {
            m = { success: 0, failures: 0, avgLatencyMs: 0 };
            this.metrics.set(providerName, m);
        }

        if (isSuccess) {
            m.success++;
            m.avgLatencyMs = m.avgLatencyMs === 0 ? latencyMs : Math.round((m.avgLatencyMs * 0.8) + (latencyMs * 0.2));
        } else {
            m.failures++;
        }
    }

    /**
     * Determines whether a question is an academic quiz, trivia, or general knowledge question
     * rather than a personal form or candidate registration field.
     * @param {Object} questionData 
     * @returns {boolean}
     */
    isQuizOrAcademicQuestion(questionData) {
        if (!questionData || !questionData.question) return false;

        // 1. Explicit form macro intent
        if (questionData.formIntent === 'Quiz & Evaluation' || questionData.formIntent === 'QUIZ_EVALUATION') {
            return true;
        }

        const q = String(questionData.question).toLowerCase().trim();

        // 2. Personal profile fields are never quiz questions
        const isProfileField = /(?:name|email|phone|mobile|address|gender|birth|dob|father|mother|degree|college|university|gpa|cgpa|roll\s*no|aadhaar|pan|photo|signature|resume|linkedin|github|portfolio|salary|experience|location|pincode|railway\s*station|guardian|caste|category|marital)/i.test(q);
        if (isProfileField) return false;

        // 3. Quiz / Knowledge question patterns (What is, Which of the following, Solve for x, True or False)
        const isKnowledgeQuery = /^(?:what|which|who|where|when|why|how|calculate|solve|simplify|evaluate|define|identify)\b/i.test(q) ||
                                 /\b(?:true or false|correct statement|incorrect statement|following is|time complexity|formula of|capital of|president of|invented by|binary tree|derivative of|integral of|atomic number)\b/i.test(q) ||
                                 /\b\d+\s*(?:points?|marks?)\b/i.test(q);

        // If it looks like a knowledge query and lacks personal applicant memory
        const hasPersonalMemory = Boolean(
            questionData.customContext &&
            (questionData.customContext.includes('[DIRECT MATCH FACT]') ||
             questionData.customContext.includes('[APPLICANT MEMORY PROFILE]') ||
             questionData.customContext.includes('identity.') ||
             questionData.customContext.includes('Applicant:'))
        );

        return isKnowledgeQuery && !hasPersonalMemory;
    }

    getStatus() {
        const status = {};
        for (const [name, m] of this.metrics.entries()) {
            const provider = this.providers.get(name);
            status[name] = {
                configured: true,
                success: m.success,
                failures: m.failures,
                avgLatencyMs: m.avgLatencyMs,
                circuit: this.circuitBreaker.getState(name),
                keys: provider?.rotator ? provider.rotator.getStatus() : []
            };
        }

        // Ensure all active providers are reflected in status even before first call
        for (const name of this.providers.keys()) {
            if (!status[name]) {
                const provider = this.providers.get(name);
                status[name] = {
                    configured: true,
                    success: 0,
                    failures: 0,
                    avgLatencyMs: 0,
                    circuit: this.circuitBreaker.getState(name),
                    keys: provider?.rotator ? provider.rotator.getStatus() : []
                };
            }
        }

        return {
            activeProviders: Array.from(this.providers.keys()),
            metrics: status
        };
    }
}

module.exports = new ProviderRouter();
