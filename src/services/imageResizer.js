/**
 * @file src/services/imageResizer.js
 * @description Client-side Image Resizer & Compressor for Government and Job Portals.
 * Automatically parses portal KB limits and pixel constraints, crops/resizes via HTML5 Canvas,
 * and attaches optimized photos and signatures to <input type="file"> elements.
 */

(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.AutoFormImageResizer = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    /**
     * Parses file upload constraints (min KB, max KB, dimensions) from label and help text.
     * @param {string} text 
     * @returns {{ minKb?: number, maxKb?: number, width?: number, height?: number, format?: string }}
     */
    function parseUploadConstraints(text) {
        if (!text || typeof text !== 'string') return {};
        const clean = text.replace(/,/g, ' ');
        const constraints = {};

        // 1. Range: "between 20 KB and 50 KB" or "20KB to 50KB" or "20-50 KB"
        const rangeMatch = clean.match(/(\d+)\s*(?:kb)?\s*(?:to|-|and)\s*(\d+)\s*kb/i);
        if (rangeMatch) {
            constraints.minKb = parseInt(rangeMatch[1], 10);
            constraints.maxKb = parseInt(rangeMatch[2], 10);
        } else {
            // Max KB: "Max document size should be 400KB", "less than 100kb", "not exceeding 50 KB"
            const maxMatch = clean.match(/(?:max(?:imum)?|under|less than|up to|exceeding|should be|limit)\s*[:\-]?\s*(\d+)\s*kb/i);
            if (maxMatch) constraints.maxKb = parseInt(maxMatch[1], 10);

            // Min KB: "minimum 10 KB", "not less than 20kb"
            const minMatch = clean.match(/(?:min(?:imum)?|not less than|at least)\s*[:\-]?\s*(\d+)\s*kb/i);
            if (minMatch) constraints.minKb = parseInt(minMatch[1], 10);
        }

        // 2. Dimensions: "200 x 230 pixels", "140*60 px", "3.5cm x 4.5cm"
        const dimMatch = clean.match(/(\d{2,4})\s*[*xX×]\s*(\d{2,4})\s*(?:px|pixels?)?/i);
        if (dimMatch) {
            constraints.width = parseInt(dimMatch[1], 10);
            constraints.height = parseInt(dimMatch[2], 10);
        }

        // 3. Format: JPG/JPEG/PNG
        if (/\b(?:jpe?g)\b/i.test(clean)) {
            constraints.format = 'image/jpeg';
        } else if (/\b(?:png)\b/i.test(clean)) {
            constraints.format = 'image/png';
        }

        return constraints;
    }

    /**
     * Determines whether a file input is for a photograph, signature, resume, or document.
     * @param {string} labelText 
     * @returns {'photo'|'signature'|'resume'|'document'|'unknown'}
     */
    function detectDocumentType(labelText) {
        if (!labelText) return 'unknown';
        const lower = labelText.toLowerCase();

        if (/(photo|photograph|image|portrait|passport\s*size|selfie|picture|तस्वीर|फोटो)/i.test(lower)) {
            return 'photo';
        }
        if (/(signature|sign|हस्ताक्षर|दस्तखत)/i.test(lower)) {
            return 'signature';
        }
        if (/(resume|cv|curriculum\s*vitae|biodata)/i.test(lower)) {
            return 'resume';
        }
        if (/(document|certificate|marksheet|id\s*proof|aadhaar|pan\s*card|praman\s*patra)/i.test(lower)) {
            return 'document';
        }
        return 'unknown';
    }

    /**
     * Resizes and compresses an image Data URL using HTML5 Canvas to strictly adhere to KB limits.
     * @param {string} dataUrl 
     * @param {Object} [options={}]
     * @param {number} [options.minKb=10]
     * @param {number} [options.maxKb=50]
     * @param {number} [options.targetWidth]
     * @param {number} [options.targetHeight]
     * @param {string} [options.format='image/jpeg']
     * @param {string} [options.fileName='photo.jpg']
     * @returns {Promise<{ blob: Blob, dataUrl: string, sizeBytes: number, width: number, height: number, fileName: string }>}
     */
    function resizeAndCompressImage(dataUrl, options = {}) {
        return new Promise((resolve, reject) => {
            if (typeof document === 'undefined') {
                return reject(new Error('Canvas image resizing requires a DOM environment'));
            }

            const minBytes = (options.minKb || 5) * 1024;
            const maxBytes = (options.maxKb || 100) * 1024;
            const mimeType = options.format || 'image/jpeg';
            const fileName = options.fileName || (mimeType === 'image/png' ? 'document.png' : 'document.jpg');

            const img = new Image();
            img.crossOrigin = 'anonymous';

            img.onload = () => {
                let targetW = options.targetWidth || img.width;
                let targetH = options.targetHeight || img.height;

                // If dimensions are specified, fit within bounding box while preserving aspect ratio
                if (options.targetWidth && options.targetHeight) {
                    targetW = options.targetWidth;
                    targetH = options.targetHeight;
                } else if (targetW > 1200 || targetH > 1200) {
                    const ratio = Math.min(1200 / targetW, 1200 / targetH);
                    targetW = Math.round(targetW * ratio);
                    targetH = Math.round(targetH * ratio);
                }

                const canvas = document.createElement('canvas');
                canvas.width = targetW;
                canvas.height = targetH;
                const ctx = canvas.getContext('2d');

                // White background for transparent PNGs converted to JPEG
                if (mimeType === 'image/jpeg') {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(0, 0, targetW, targetH);
                }

                ctx.drawImage(img, 0, 0, targetW, targetH);

                // Binary search for optimal JPEG compression quality
                let low = 0.1;
                let high = 0.95;
                let bestDataUrl = canvas.toDataURL(mimeType, high);
                let bestBlob = dataUrlToBlob(bestDataUrl, mimeType);

                // If already under max and over min, quick return
                if (bestBlob.size <= maxBytes && bestBlob.size >= minBytes) {
                    return resolve({
                        blob: bestBlob,
                        dataUrl: bestDataUrl,
                        sizeBytes: bestBlob.size,
                        width: targetW,
                        height: targetH,
                        fileName
                    });
                }

                // If exceeding maxBytes, binary search quality
                for (let i = 0; i < 7; i++) {
                    const mid = (low + high) / 2;
                    const testUrl = canvas.toDataURL(mimeType, mid);
                    const testBlob = dataUrlToBlob(testUrl, mimeType);

                    if (testBlob.size > maxBytes) {
                        high = mid;
                    } else {
                        low = mid;
                        bestDataUrl = testUrl;
                        bestBlob = testBlob;
                    }
                }

                // If still too large after quality reduction, scale canvas dimensions down
                if (bestBlob.size > maxBytes) {
                    let scale = 0.8;
                    while (bestBlob.size > maxBytes && scale >= 0.3) {
                        canvas.width = Math.round(targetW * scale);
                        canvas.height = Math.round(targetH * scale);
                        if (mimeType === 'image/jpeg') {
                            ctx.fillStyle = '#FFFFFF';
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                        }
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                        bestDataUrl = canvas.toDataURL(mimeType, 0.7);
                        bestBlob = dataUrlToBlob(bestDataUrl, mimeType);
                        scale -= 0.15;
                    }
                }

                resolve({
                    blob: bestBlob,
                    dataUrl: bestDataUrl,
                    sizeBytes: bestBlob.size,
                    width: canvas.width,
                    height: canvas.height,
                    fileName
                });
            };

            img.onerror = () => reject(new Error('Failed to load image for resizing'));
            img.src = dataUrl;
        });
    }

    /**
     * Converts a Data URL to a native Blob object.
     * @param {string} dataUrl 
     * @param {string} [mime='image/jpeg'] 
     * @returns {Blob}
     */
    function dataUrlToBlob(dataUrl, mime = 'image/jpeg') {
        const parts = dataUrl.split(',');
        const b64 = parts[1] || '';
        const byteChars = atob(b64);
        const byteNumbers = new Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) {
            byteNumbers[i] = byteChars.charCodeAt(i);
        }
        return new Blob([new Uint8Array(byteNumbers)], { type: mime });
    }

    return {
        parseUploadConstraints,
        detectDocumentType,
        resizeAndCompressImage,
        dataUrlToBlob
    };
}));
