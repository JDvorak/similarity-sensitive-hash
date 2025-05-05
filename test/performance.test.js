import { test } from 'tap';
import { encodeCSSRP, encodeHCSSRP, estimateCosineSimilarity } from '../index.js';

test('LSH-SRP Performance and Edge Case Tests', (t) => {
    t.test('should handle large vectors efficiently', (t) => {
        const d = 10000;
        const m = 512;
        const vector = Array.from({ length: d }, () => Math.random() * 2 - 1);
        
        const startTime = Date.now();
        const signature = encodeCSSRP(vector, m, 42);
        const endTime = Date.now();
        
        t.ok(signature instanceof Uint8Array, 'Should return Uint8Array');
        t.equal(signature.length, m, 'Should have correct length');
        t.ok((endTime - startTime) < 1000, 'Should process large vectors in reasonable time');
        t.end();
    });

    t.test('should handle different maxGroups values correctly', (t) => {
        const vectorA = [1, 2, 3, 4, 5];
        const vectorB = [1, 2, 3, 4, 6];
        
        const sig1 = encodeCSSRP(vectorA, 256, 42);
        const sig2 = encodeCSSRP(vectorB, 256, 42);
        
        const results = [];
        for (const maxGroups of [1, 2, 4, 8, 16]) {
            const similarity = estimateCosineSimilarity(sig1, sig2, { maxGroups });
            results.push(similarity);
            t.ok(typeof similarity === 'number', `maxGroups=${maxGroups} should return number`);
            t.ok(similarity >= -1 && similarity <= 1, `maxGroups=${maxGroups} should be in valid range`);
        }
        
        // All results should be reasonable (not wildly different)
        const maxDiff = Math.max(...results) - Math.min(...results);
        t.ok(maxDiff < 0.5, 'Different maxGroups should give reasonable results');
        t.end();
    });

    t.test('should handle zero vectors', (t) => {
        const zeroVector = Array.from({ length: 100 }, () => 0);
        const normalVector = Array.from({ length: 100 }, () => Math.random() * 2 - 1);
        
        const sig1 = encodeCSSRP(zeroVector, 256, 42);
        const sig2 = encodeCSSRP(normalVector, 256, 42);
        
        const similarity = estimateCosineSimilarity(sig1, sig2);
        t.ok(typeof similarity === 'number', 'Should handle zero vectors');
        t.ok(similarity >= -1 && similarity <= 1, 'Should return valid similarity range');
        t.end();
    });

    t.test('should handle very small vectors', (t) => {
        const smallVector = [1, 2];
        const signature = encodeCSSRP(smallVector, 256, 42);
        
        t.ok(signature instanceof Uint8Array, 'Should handle small vectors');
        t.equal(signature.length, 256, 'Should have correct length');
        t.end();
    });

    t.test('should handle repeated values', (t) => {
        const repeatedVector = Array.from({ length: 100 }, () => 1);
        const variedVector = Array.from({ length: 100 }, () => Math.random() * 2 - 1);
        
        const sig1 = encodeCSSRP(repeatedVector, 256, 42);
        const sig2 = encodeCSSRP(variedVector, 256, 42);
        
        const similarity = estimateCosineSimilarity(sig1, sig2);
        t.ok(typeof similarity === 'number', 'Should handle repeated values');
        t.ok(similarity >= -1 && similarity <= 1, 'Should return valid similarity range');
        t.end();
    });

    t.test('should handle extreme values', (t) => {
        const extremeVector = Array.from({ length: 100 }, () => 1e6);
        const normalVector = Array.from({ length: 100 }, () => Math.random() * 2 - 1);
        
        const sig1 = encodeCSSRP(extremeVector, 256, 42);
        const sig2 = encodeCSSRP(normalVector, 256, 42);
        
        const similarity = estimateCosineSimilarity(sig1, sig2);
        t.ok(typeof similarity === 'number', 'Should handle extreme values');
        t.ok(similarity >= -1 && similarity <= 1, 'Should return valid similarity range');
        t.end();
    });

    t.test('HCS-SRP should handle different fingerprint sizes', (t) => {
        const vector = Array.from({ length: 1000 }, () => Math.random() * 2 - 1);
        
        // Test different fingerprint sizes
        const sizes = [64, 128, 256, 512, 1024];
        
        for (const size of sizes) {
            const signature = encodeHCSSRP(vector, size, 42);
            t.ok(signature instanceof Uint8Array, `Should work with size=${size}`);
            t.equal(signature.length, size, `Should have correct length for size=${size}`);
        }
        t.end();
    });

    t.test('should handle edge case maxGroups values', (t) => {
        const vectorA = [1, 2, 3, 4, 5];
        const vectorB = [1, 2, 3, 4, 6];
        
        const sig1 = encodeCSSRP(vectorA, 256, 42);
        const sig2 = encodeCSSRP(vectorB, 256, 42);
        
        // Test edge cases
        const edgeCases = [0, 1, 256, 1000];
        
        for (const maxGroups of edgeCases) {
            if (maxGroups === 0) {
                // Should work without maxGroups
                const similarity = estimateCosineSimilarity(sig1, sig2);
                t.ok(typeof similarity === 'number', 'Should work without maxGroups');
            } else {
                const similarity = estimateCosineSimilarity(sig1, sig2, { maxGroups });
                t.ok(typeof similarity === 'number', `Should work with maxGroups=${maxGroups}`);
            }
        }
        t.end();
    });

    t.test('should maintain consistency with same seeds', (t) => {
        const vector = [1, 2, 3, 4, 5];
        
        const sig1 = encodeCSSRP(vector, 256, 42);
        const sig2 = encodeCSSRP(vector, 256, 42);
        
        // Signatures should be identical with same seed
        t.same(sig1, sig2, 'Same seed should produce identical signatures');
        
        const similarity = estimateCosineSimilarity(sig1, sig2);
        t.ok(similarity > 0.5, 'Identical signatures should have high similarity');
        t.end();
    });

    t.end();
}); 