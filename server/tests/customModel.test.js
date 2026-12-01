/**
 * @file server/tests/customModel.test.js
 * @description Test suite for CustomModelProvider (Local / Ollama / Fine-Tuned Model Adapter).
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const CustomModelProvider = require('../src/providers/custom');

describe('CustomModelProvider — Adapter Integration', () => {
    it('initializes with default endpoint and model name', () => {
        const provider = new CustomModelProvider({
            endpoint: 'http://localhost:11434/v1/chat/completions',
            model: 'autoform-qwen1.5b'
        });
        assert.strictEqual(provider.endpoint, 'http://localhost:11434/v1/chat/completions');
        assert.strictEqual(provider.model, 'autoform-qwen1.5b');
    });

    it('successfully parses OpenAI-compatible chat completion JSON', async () => {
        const originalFetch = globalThis.fetch;
        globalThis.fetch = async () => {
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    choices: [
                        {
                            message: {
                                role: 'assistant',
                                content: JSON.stringify({
                                    answer: 'SEP',
                                    confidence: 'high',
                                    reasoning: 'Candidate was born in September.'
                                })
                            }
                        }
                    ]
                })
            };
        };

        try {
            const provider = new CustomModelProvider({
                endpoint: 'http://localhost:11434/v1/chat/completions',
                model: 'autoform-qwen1.5b'
            });

            const result = await provider.solve({
                question: 'Date of Birth — month',
                type: 'dropdown',
                choices: ['JAN', 'FEB', 'SEP', 'DEC'],
                customContext: 'Candidate DOB: 12/09/2003'
            });

            assert.strictEqual(result.answer, 'SEP');
            assert.strictEqual(result.confidence, 'high');
        } finally {
            globalThis.fetch = originalFetch;
        }
    });

    it('handles HTTP error responses from model endpoint gracefully', async () => {
        const originalFetch = globalThis.fetch;
        globalThis.fetch = async () => {
            return {
                ok: false,
                status: 500,
                text: async () => 'Internal Server Error: Model out of memory'
            };
        };

        try {
            const provider = new CustomModelProvider({
                endpoint: 'http://localhost:11434/v1/chat/completions',
                model: 'autoform-qwen1.5b'
            });

            await assert.rejects(
                () => provider.solve({ question: 'Full Name', type: 'short_answer' }),
                /Custom model endpoint returned HTTP 500/
            );
        } finally {
            globalThis.fetch = originalFetch;
        }
    });
});

describe('Router — Intent-Based Quiz Routing', () => {
    const router = require('../src/services/router');

    it('accurately classifies academic and trivia questions as quiz questions', () => {
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'What is the capital of Australia?' }), true);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Solve for x: 3x - 7 = 14' }), true);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Which of the following sorting algorithms has worst-case O(n log n)?' }), true);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'True or False: Mitochondria is the powerhouse of the cell.' }), true);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'General Knowledge Question (5 points)', formIntent: 'Quiz & Evaluation' }), true);
    });

    it('never misclassifies personal profile or candidate registration fields as quiz questions', () => {
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Full Name as per 10th Marksheet' }), false);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Date of Birth — month' }), false);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'What is your father\'s full name?' }), false);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Permanent visible mark of identification 1' }), false);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Aadhaar digits 5 to 8' }), false);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Highest Educational Qualification' }), false);
        assert.strictEqual(router.isQuizOrAcademicQuestion({ question: 'Which degree do you possess?', customContext: '[APPLICANT MEMORY PROFILE]\nDegree: B.Tech' }), false);
    });
});

