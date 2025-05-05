import { test } from 'tap';
import { encodeCSSRP, encodeHCSSRP, estimateCosineSimilarity } from '../index.js';

// Helper function to calculate true cosine similarity
function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    const len = vecA.length;
    
    for (let i = 0; i < len; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) {
        return 0;
    }

    return dotProduct / Math.sqrt(normA * normB);
}

test('LSH-SRP Core Functionality Tests', (t) => {
    t.test('CS-SRP encoding should work correctly', (t) => {
        const vector = [1, 2, 3, 4, 5];
        const signature = encodeCSSRP(vector, 256, 42);
        
        t.ok(signature instanceof Uint8Array, 'Should return Uint8Array');
        t.equal(signature.length, 256, 'Should have correct length');
        t.ok(signature.every(bit => bit === 0 || bit === 1), 'Should contain only 0s and 1s');
        t.end();
    });

    t.test('HCS-SRP encoding should work correctly', (t) => {
        const vector = [1, 2, 3, 4, 5];
        const signature = encodeHCSSRP(vector, 256, 42);
        
        t.ok(signature instanceof Uint8Array, 'Should return Uint8Array');
        t.equal(signature.length, 256, 'Should have correct length');
        t.ok(signature.every(bit => bit === 0 || bit === 1), 'Should contain only 0s and 1s');
        t.end();
    });

    t.test('estimateCosineSimilarity should work with identical vectors', (t) => {
        const vector = [1, 2, 3, 4, 5];
        const sig1 = encodeCSSRP(vector, 256, 42);
        const sig2 = encodeCSSRP(vector, 256, 42);
        
        const similarity = estimateCosineSimilarity(sig1, sig2);
        
        t.ok(typeof similarity === 'number', 'Should return a number');
        t.ok(similarity > 0.5, 'Identical vectors should have high similarity');
        t.end();
    });

    t.test('estimateCosineSimilarity should work with different vectors', (t) => {
        const vectorA = [1, 2, 3, 4, 5];
        const vectorB = [5, 4, 3, 2, 1];
        
        const sig1 = encodeCSSRP(vectorA, 256, 42);
        const sig2 = encodeCSSRP(vectorB, 256, 42);
        
        const similarity = estimateCosineSimilarity(sig1, sig2);
        
        t.ok(typeof similarity === 'number', 'Should return a number');
        t.ok(similarity >= -1 && similarity <= 1, 'Should be in valid range');
        t.end();
    });

    t.test('should handle different fingerprint sizes', (t) => {
        const vector = [1, 2, 3, 4, 5];
        
        // Test different fingerprint sizes
        const sizes = [16, 32, 64, 128, 256];
        for (const size of sizes) {
            const sig = encodeHCSSRP(vector, size, 42);
            t.equal(sig.length, size, `${size}-bit signature should have correct length`);
            t.ok(sig.every(bit => bit === 0 || bit === 1), `${size}-bit signature should contain only 0s and 1s`);
        }
        t.end();
    });

    t.test('should handle edge cases', (t) => {
        // Zero vector
        const zeroVector = [0, 0, 0, 0, 0];
        const sig1 = encodeCSSRP(zeroVector, 256, 42);
        const sig2 = encodeCSSRP([1, 2, 3, 4, 5], 256, 42);
        
        const similarity = estimateCosineSimilarity(sig1, sig2);
        t.ok(typeof similarity === 'number', 'Should handle zero vectors');
        
        // Different signature lengths should throw error
        const shortSig = encodeCSSRP([1, 2, 3], 128, 42);
        t.throws(() => estimateCosineSimilarity(sig1, shortSig), 'Should throw on length mismatch');
        
        t.end();
    });

    t.end();
}); 