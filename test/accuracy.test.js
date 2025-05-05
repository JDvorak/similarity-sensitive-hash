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

// Helper function to generate similar vectors for cosine similarity
function generateSimilarVectorsCosine(baseVector, similarity, noiseLevel = 0.1) {
    const d = baseVector.length;
    
    // Normalize the base vector
    const baseNorm = Math.sqrt(baseVector.reduce((sum, val) => sum + val * val, 0));
    const normalizedBase = baseVector.map(val => val / baseNorm);
    
    // Create a random orthogonal vector
    const orthogonal = Array.from({ length: d }, () => Math.random() * 2 - 1);
    
    // Make it orthogonal to normalizedBase using Gram-Schmidt
    let dotProduct = 0;
    for (let i = 0; i < d; i++) {
        dotProduct += normalizedBase[i] * orthogonal[i];
    }
    for (let i = 0; i < d; i++) {
        orthogonal[i] -= dotProduct * normalizedBase[i];
    }
    
    // Normalize orthogonal vector
    const orthoNorm = Math.sqrt(orthogonal.reduce((sum, val) => sum + val * val, 0));
    for (let i = 0; i < d; i++) {
        orthogonal[i] /= orthoNorm;
    }
    
    // Create the similar vector with target similarity
    const targetAngle = Math.acos(Math.max(-1, Math.min(1, similarity)));
    const similarVector = Array.from({ length: d }, (_, i) => {
        const baseComponent = Math.cos(targetAngle) * normalizedBase[i];
        const orthoComponent = Math.sin(targetAngle) * orthogonal[i];
        const noise = (Math.random() - 0.5) * noiseLevel;
        return baseComponent + orthoComponent + noise;
    });
    
    return similarVector;
}

test('LSH-SRP Accuracy Tests', (t) => {
    t.test('CS-SRP should provide reasonable accuracy for high similarity', (t) => {
        const d = 1000;
        const m = 256;
        
        const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
        const similarVector = generateSimilarVectorsCosine(baseVector, 0.9, 0.05);
        
        const trueSimilarity = cosineSimilarity(baseVector, similarVector);
        const sig1 = encodeCSSRP(baseVector, m, 42);
        const sig2 = encodeCSSRP(similarVector, m, 42);
        const estimatedSimilarity = estimateCosineSimilarity(sig1, sig2);
        
        const error = Math.abs(estimatedSimilarity - trueSimilarity);
        
        t.ok(error < 0.3, `High similarity error should be reasonable: ${error.toFixed(3)}`);
        t.ok(estimatedSimilarity > 0.5, 'High similarity should be detected');
        t.end();
    });

    t.test('CS-SRP should provide reasonable accuracy for low similarity', (t) => {
        const d = 1000;
        const m = 256;
        
        const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
        const similarVector = generateSimilarVectorsCosine(baseVector, 0.1, 0.25);
        
        const trueSimilarity = cosineSimilarity(baseVector, similarVector);
        const sig1 = encodeCSSRP(baseVector, m, 42);
        const sig2 = encodeCSSRP(similarVector, m, 42);
        const estimatedSimilarity = estimateCosineSimilarity(sig1, sig2);
        
        const error = Math.abs(estimatedSimilarity - trueSimilarity);
        
        t.ok(error < 0.3, `Low similarity error should be reasonable: ${error.toFixed(3)}`);
        t.end();
    });

    t.test('CS-SRP should handle negative similarities', (t) => {
        const d = 1000;
        const m = 256;
        
        const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
        const similarVector = generateSimilarVectorsCosine(baseVector, -0.3, 0.25);
        
        const trueSimilarity = cosineSimilarity(baseVector, similarVector);
        const sig1 = encodeCSSRP(baseVector, m, 42);
        const sig2 = encodeCSSRP(similarVector, m, 42);
        const estimatedSimilarity = estimateCosineSimilarity(sig1, sig2);
        
        t.ok(estimatedSimilarity >= -1 && estimatedSimilarity <= 1, 'Should return valid similarity range');
        t.ok(Math.abs(estimatedSimilarity - trueSimilarity) < 0.5, 'Negative similarity should be reasonable');
        t.end();
    });

    t.test('HCS-SRP should provide reasonable accuracy', (t) => {
        const d = 1000;
        const m = 256;
        
        const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
        const similarVector = generateSimilarVectorsCosine(baseVector, 0.8, 0.1);
        
        const trueSimilarity = cosineSimilarity(baseVector, similarVector);
        const sig1 = encodeHCSSRP(baseVector, m, 42);
        const sig2 = encodeHCSSRP(similarVector, m, 42);
        const estimatedSimilarity = estimateCosineSimilarity(sig1, sig2);
        
        const error = Math.abs(estimatedSimilarity - trueSimilarity);
        
        t.ok(error < 0.3, `HCS-SRP error should be reasonable: ${error.toFixed(3)}`);
        t.end();
    });

    t.test('Fast approximation should provide reasonable results', (t) => {
        const d = 1000;
        const m = 256;
        
        const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
        const similarVector = generateSimilarVectorsCosine(baseVector, 0.7, 0.15);
        
        const sig1 = encodeCSSRP(baseVector, m, 42);
        const sig2 = encodeCSSRP(similarVector, m, 42);
        
        const fullSimilarity = estimateCosineSimilarity(sig1, sig2);
        const fastSimilarity = estimateCosineSimilarity(sig1, sig2, { maxGroups: 4 });
        
        const error = Math.abs(fullSimilarity - fastSimilarity);
        
        t.ok(error < 0.3, `Fast approximation error should be reasonable: ${error.toFixed(3)}`);
        t.end();
    });

    t.test('should handle orthogonal vectors reasonably', (t) => {
        const d = 1000;
        const m = 256;
        
        const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
        const similarVector = generateSimilarVectorsCosine(baseVector, 0.0, 0.3);
        
        const trueSimilarity = cosineSimilarity(baseVector, similarVector);
        const sig1 = encodeCSSRP(baseVector, m, 42);
        const sig2 = encodeCSSRP(similarVector, m, 42);
        const estimatedSimilarity = estimateCosineSimilarity(sig1, sig2);
        
        const error = Math.abs(estimatedSimilarity - trueSimilarity);
        
        t.ok(error < 0.5, `Orthogonal vectors error should be reasonable: ${error.toFixed(3)}`);
        t.end();
    });

    t.end();
}); 