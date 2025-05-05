import { encodeHCSSRP, estimateCosineSimilarity } from '../hashing.js';

// Benchmark parameters
const d = 512; // Vector dimension
const numTests = 100000; // Number of tests for each size

console.log('HCS-SRP Fingerprint Size Benchmarks');
console.log('=====================================');
console.log(`Parameters: d=${d}, tests=${numTests}\n`);

// Generate test vectors with controlled similarity
const vectorA = Array.from({ length: d }, () => Math.random() * 2 - 1);
const vectorB = generateSimilarVectorsCosine(vectorA, 0.5, 0.15); // Medium similarity

// Test different fingerprint sizes
const fingerprintSizes = [16, 32, 64, 128, 256];

console.log('Performance Comparison by Fingerprint Size');
console.log('==========================================');

const performanceResults = {};

for (const size of fingerprintSizes) {
    // Benchmark generation
    console.time(`HCS-SRP ${size}-bit Generation`);
    const startGen = performance.now();
    for (let i = 0; i < numTests; i++) {
        encodeHCSSRP(vectorA, size);
    }
    const endGen = performance.now();
    console.timeEnd(`HCS-SRP ${size}-bit Generation`);
    
    const genTime = endGen - startGen;
    const genRate = numTests / (genTime / 1000);

    // Calculate time per generation (ms)
    const genTimePer = genTime / numTests;

    // Generate signatures for comparison benchmark
    const sigA = encodeHCSSRP(vectorA, size);
    const sigB = encodeHCSSRP(vectorB, size);
    
    // Benchmark comparison (reuse same signatures)
    console.time(`HCS-SRP ${size}-bit Comparison`);
    const startComp = performance.now();
    for (let i = 0; i < numTests; i++) {
        estimateCosineSimilarity(sigA, sigB);
    }
    const endComp = performance.now();
    console.timeEnd(`HCS-SRP ${size}-bit Comparison`);
    
    const compTime = endComp - startComp;
    const compRate = numTests / (compTime / 1000); // ops per second

    // Calculate time per comparison (ms)
    const compTimePer = compTime / numTests;
    
    // Calculate memory usage
    const memoryBytes = Math.ceil(size / 8);
    
    performanceResults[size] = {
        genTime,
        genRate,
        genTimePer,
        compTime,
        compRate,
        compTimePer,
        memoryBytes
    };
}

// Display performance results in a table
console.log('\nPerformance Summary');
console.log('===================');
console.log('| Size | Gen Time | Gen Rate | Gen/Op | Comp Time | Comp Rate | Comp/Op | Memory |');
console.log('|      |  (ms)    |  (k/s)   |  (ms)  |   (ms)    |  (M/s)    |  (ms)   | (bytes)|');
console.log('|------|----------|----------|--------|-----------|-----------|---------|--------|');

for (const size of fingerprintSizes) {
    const result = performanceResults[size];
    console.log(
        `| ${size.toString().padStart(4)} ` +
        `| ${result.genTime.toFixed(1).padStart(8)} ` +
        `| ${result.genRate.toFixed(0).padStart(8)} ` +
        `| ${result.genTimePer.toFixed(4).padStart(6)} ` +
        `| ${result.compTime.toFixed(1).padStart(9)} ` +
        `| ${(result.compRate/1000).toFixed(2).padStart(9)} ` +
        `| ${result.compTimePer.toFixed(4).padStart(7)} ` +
        `| ${result.memoryBytes.toString().padStart(6)} |`
    );
}

console.log('\nDetailed Performance Analysis');
console.log('=============================');

// Test accuracy across different sizes
console.log('\nAccuracy Test (1000 samples per size)');
console.log('======================================');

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

// Helper function to generate similar vectors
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

// Test scenarios with controlled similarities (same as index.js)
const benchmarkTestScenarios = [
    { targetSimilarity: 0.9, noiseLevel: 0.05, label: 'High Similarity' },
    { targetSimilarity: 0.7, noiseLevel: 0.1, label: 'Medium-High Similarity' },
    { targetSimilarity: 0.5, noiseLevel: 0.15, label: 'Medium Similarity' },
    { targetSimilarity: 0.3, noiseLevel: 0.2, label: 'Medium-Low Similarity' },
    { targetSimilarity: 0.1, noiseLevel: 0.25, label: 'Low Similarity' },
    { targetSimilarity: 0.0, noiseLevel: 0.3, label: 'Orthogonal' },
    { targetSimilarity: -0.3, noiseLevel: 0.25, label: 'Negative Similarity' }
];

console.log('Accuracy Test (1000 samples per size)');
console.log('======================================');

// Test accuracy across different sizes
const numAccuracyTests = 1000;
const accuracyResults = {};

for (const size of fingerprintSizes) {
    accuracyResults[size] = {};
    
    for (const scenario of benchmarkTestScenarios) {
        const errors = [];
        
        for (let i = 0; i < numAccuracyTests; i++) {
            const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
            const similarVector = generateSimilarVectorsCosine(baseVector, scenario.targetSimilarity, scenario.noiseLevel);
            
            const trueSimilarity = cosineSimilarity(baseVector, similarVector);
            const sig1 = encodeHCSSRP(baseVector, size);
            const sig2 = encodeHCSSRP(similarVector, size);
            const estimatedSimilarity = estimateCosineSimilarity(sig1, sig2);
            
            const error = Math.abs(estimatedSimilarity - trueSimilarity);
            errors.push(error);
        }
        
        const avgError = errors.reduce((sum, err) => sum + err, 0) / errors.length;
        const maxError = Math.max(...errors);
        const minError = Math.min(...errors);
        
        accuracyResults[size][scenario.label] = {
            avgError,
            maxError,
            minError
        };
    }
}

// Display results in a more readable format
console.log('\nAverage Error by Fingerprint Size and Similarity Level');
console.log('=======================================================');

// Header
let header = '| Size |';
for (const scenario of benchmarkTestScenarios) {
    header += ` ${scenario.label} |`;
}
console.log(header);
console.log('|------|' + '---------|'.repeat(benchmarkTestScenarios.length));

// Results for each size
for (const size of fingerprintSizes) {
    let row = `| ${size.toString().padStart(4)} |`;
    for (const scenario of benchmarkTestScenarios) {
        const result = accuracyResults[size][scenario.label];
        row += ` ${result.avgError.toFixed(4).padStart(7)} |`;
    }
    console.log(row);
}

console.log('\nSummary');
console.log('=======');

for (const size of fingerprintSizes) {
    const memoryBytes = Math.ceil(size / 8);
    console.log(`${size}-bit fingerprints: ${memoryBytes} bytes each`);
}

