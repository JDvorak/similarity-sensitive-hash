import { test } from 'tap';
import { encodeCSSRP, encodeHCSSRP, estimateCosineSimilarity } from '../index.js';

test('LSH-SRP Basic Tests', (t) => {
    t.test('encodeCSSRP should work correctly', (t) => {
        const vector = [1, 2, 3, 4, 5];
        const signature = encodeCSSRP(vector, 64, 42);
        
        t.ok(signature instanceof Uint8Array, 'Should return Uint8Array');
        t.equal(signature.length, 64, 'Should have correct length');
        t.ok(signature.every(bit => bit === 0 || bit === 1), 'Should contain only 0s and 1s');
        t.end();
    });

    t.test('encodeHCSSRP should work correctly', (t) => {
        const vector = [1, 2, 3, 4, 5];
        const signature = encodeHCSSRP(vector, 64, 42);
        
        t.ok(signature instanceof Uint8Array, 'Should return Uint8Array');
        t.equal(signature.length, 64, 'Should have correct length');
        t.ok(signature.every(bit => bit === 0 || bit === 1), 'Should contain only 0s and 1s');
        t.end();
    });

    t.test('estimateCosineSimilarity should work with simple case', (t) => {
        const vectorA = [1, 2, 3, 4, 5];
        const vectorB = [1, 2, 3, 4, 6];
        
        const signatureA = encodeCSSRP(vectorA, 64, 42);
        const signatureB = encodeCSSRP(vectorB, 64, 42);
        
        const similarity = estimateCosineSimilarity(signatureA, signatureB);
        
        t.ok(typeof similarity === 'number', 'Should return a number');
        t.ok(similarity >= -1 && similarity <= 1, 'Should be in valid range');
        t.end();
    });

    t.test('should handle different signature lengths', (t) => {
        const vector = [1, 2, 3, 4, 5];
        
        const sig16 = encodeHCSSRP(vector, 16, 42);
        const sig32 = encodeHCSSRP(vector, 32, 42);
        const sig64 = encodeHCSSRP(vector, 64, 42);
        const sig128 = encodeHCSSRP(vector, 128, 42);
        const sig256 = encodeHCSSRP(vector, 256, 42);
        
        t.equal(sig16.length, 16, '16-bit signature should have correct length');
        t.equal(sig32.length, 32, '32-bit signature should have correct length');
        t.equal(sig64.length, 64, '64-bit signature should have correct length');
        t.equal(sig128.length, 128, '128-bit signature should have correct length');
        t.equal(sig256.length, 256, '256-bit signature should have correct length');
        t.end();
    });

    t.test('should handle different signature lengths', (t) => {
        const vector = [1, 2, 3, 4, 5];
        
        const sig32 = encodeCSSRP(vector, 32, 42);
        const sig64 = encodeCSSRP(vector, 64, 42);
        const sig128 = encodeCSSRP(vector, 128, 42);
        
        t.equal(sig32.length, 32, '32-bit signature should have correct length');
        t.equal(sig64.length, 64, '64-bit signature should have correct length');
        t.equal(sig128.length, 128, '128-bit signature should have correct length');
        t.end();
    });

    t.end();
}); 