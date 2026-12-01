/**
 * @file server/tests/imageResizer.test.js
 * @description Test suite for AutoFormImageResizer constraints parser & document type detection.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const { parseUploadConstraints, detectDocumentType } = require('../../src/services/imageResizer');

describe('ImageResizer — Upload Constraints Parser', () => {
    it('accurately parses standard KB ranges (between 20 KB and 50 KB)', () => {
        const text = 'Upload your passport photo. File size must be between 20 KB and 50 KB in JPG format.';
        const constraints = parseUploadConstraints(text);
        assert.strictEqual(constraints.minKb, 20);
        assert.strictEqual(constraints.maxKb, 50);
        assert.strictEqual(constraints.format, 'image/jpeg');
    });

    it('accurately parses hyphenated KB ranges (20-50 KB)', () => {
        const text = 'Photograph: 20-50 KB, 200 x 230 pixels';
        const constraints = parseUploadConstraints(text);
        assert.strictEqual(constraints.minKb, 20);
        assert.strictEqual(constraints.maxKb, 50);
        assert.strictEqual(constraints.width, 200);
        assert.strictEqual(constraints.height, 230);
    });

    it('accurately parses max limit phrases (Max document size should be 400KB)', () => {
        const text = 'Note*: Max document size should be 400KB';
        const constraints = parseUploadConstraints(text);
        assert.strictEqual(constraints.maxKb, 400);
    });

    it('accurately parses dimension constraints (140*60 px for signatures)', () => {
        const text = 'Signature must be 140*60 px, between 10 KB and 20 KB';
        const constraints = parseUploadConstraints(text);
        assert.strictEqual(constraints.width, 140);
        assert.strictEqual(constraints.height, 60);
        assert.strictEqual(constraints.minKb, 10);
        assert.strictEqual(constraints.maxKb, 20);
    });

    it('gracefully handles empty or non-string inputs', () => {
        assert.deepStrictEqual(parseUploadConstraints(null), {});
        assert.deepStrictEqual(parseUploadConstraints(''), {});
        assert.deepStrictEqual(parseUploadConstraints(123), {});
    });
});

describe('ImageResizer — Document Type Detection', () => {
    it('identifies photo inputs across diverse naming patterns', () => {
        assert.strictEqual(detectDocumentType('Upload Passport Size Photograph *'), 'photo');
        assert.strictEqual(detectDocumentType('Candidate Photo'), 'photo');
        assert.strictEqual(detectDocumentType('Live Photograph / Selfie'), 'photo');
        assert.strictEqual(detectDocumentType('पासपोर्ट फोटो (Photo)'), 'photo');
    });

    it('identifies signature inputs across diverse naming patterns', () => {
        assert.strictEqual(detectDocumentType('Upload Candidate Signature *'), 'signature');
        assert.strictEqual(detectDocumentType('Digital Sign'), 'signature');
        assert.strictEqual(detectDocumentType('हस्ताक्षर अपलोड करें'), 'signature');
    });

    it('identifies resume / CV inputs', () => {
        assert.strictEqual(detectDocumentType('Attach Resume / CV'), 'resume');
        assert.strictEqual(detectDocumentType('Curriculum Vitae'), 'resume');
        assert.strictEqual(detectDocumentType('Upload Biodata'), 'resume');
    });

    it('identifies general documents and certificates', () => {
        assert.strictEqual(detectDocumentType('Choose Document (Aadhaar / ID Proof)'), 'document');
        assert.strictEqual(detectDocumentType('10th Marksheet Certificate'), 'document');
    });

    it('returns unknown for ambiguous or un-labeled inputs', () => {
        assert.strictEqual(detectDocumentType(''), 'unknown');
        assert.strictEqual(detectDocumentType('Custom Attachment Field'), 'unknown');
    });
});
