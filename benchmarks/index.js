import { encodeCSSRP, encodeHCSSRP, estimateCosineSimilarity } from '../hashing.js';

// Benchmark parameters
const d = 512; // Vector dimension
const m = 64;  // Number of hash functions
const numGroups = 16; // Number of groups
const numTests = 100000; // Number of tests for similarity estimation

console.log('LSH-SRP Benchmarks');
console.log('===================');
console.log(`Parameters: d=${d}, m=${m}, numGroups=${numGroups}, tests=${numTests}\n`);

// Generate test vectors
const vectorA = Array.from({ length: d }, () => Math.random() * 2 - 1);
const vectorB = Array.from({ length: d }, () => Math.random() * 2 - 1);
const vectorC = Array.from({ length: d }, () => Math.random() * 2 - 1);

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
        return 0; // Handle zero vectors
    }

    return dotProduct / Math.sqrt(normA * normB);
}


// Benchmark signature generation
console.log('Signature Generation Benchmarks');
console.log('==============================');

// CS-SRP signature generation
console.time('CS-SRP Signature Generation');
for (let i = 0; i < numTests; i++) {
    encodeCSSRP(vectorA, m, numGroups);
}
console.timeEnd('CS-SRP Signature Generation');

// HCS-SRP signature generation
console.time('HCS-SRP Signature Generation');
for (let i = 0; i < numTests; i++) {
    encodeHCSSRP(vectorA, 64); // 64 bits
}
console.timeEnd('HCS-SRP Signature Generation');

// Generate signatures for similarity estimation benchmarks
const signatureA_cs = encodeCSSRP(vectorA, m, numGroups);
const signatureB_cs = encodeCSSRP(vectorB, m, numGroups);

const signatureA_hcs = encodeHCSSRP(vectorA, 64); // 64 bits
const signatureB_hcs = encodeHCSSRP(vectorB, 64);

console.time('CS-SRP Signature Comparison');
const start = performance.now();
for (let i = 0; i < numTests; i++) {
    estimateCosineSimilarity(signatureA_cs, signatureB_cs);
}
const end = performance.now();
console.timeEnd('CS-SRP Signature Comparison');
console.log('Time per CS-SRP Signature Comparison: ', (end - start) / numTests, 'ms');
console.log('CS-SRP Signature per second: ', numTests / ((end - start) / 1000));

console.time('HCS-SRP Signature Comparison');
const start2 = performance.now();
for (let i = 0; i < numTests; i++) {
    estimateCosineSimilarity(signatureA_hcs, signatureB_hcs);
}
const end2 = performance.now();
console.timeEnd('HCS-SRP Signature Comparison');

console.log('Time per HCS-SRP Signature Comparison: ', (end2 - start2) / numTests, 'ms');
console.log('HCS-SRP Signature per second: ', numTests / ((end2 - start2) / 1000));

// Vanilla cosine similarity benchmark
console.log('\nVanilla Cosine Similarity Benchmark');
console.log('===================================');

console.time('Vanilla Cosine Similarity');
const start3 = performance.now();
for (let i = 0; i < numTests; i++) {
    cosineSimilarity(vectorA, vectorB);
}
const end3 = performance.now();
console.timeEnd('Vanilla Cosine Similarity');
console.log('Time per Vanilla Cosine Similarity: ', (end3 - start3) / numTests, 'ms');
console.log('Vanilla cosine per second: ', numTests / ((end3 - start3) / 1000));

// Generate test pairs with controlled similarities for accuracy measurement
const testPairs = [];
const numTestPairs = 1000;

// Test scenarios for cosine similarity (SRP variants) - same as ground truth test
const cosineTestScenarios = [
    { name: "High Similarity", targetSimilarity: 0.9, noiseLevel: 0.05 },
    { name: "Medium Similarity", targetSimilarity: 0.6, noiseLevel: 0.2 },
    { name: "Low Similarity", targetSimilarity: 0.3, noiseLevel: 0.4 },
    { name: "Random Vectors", targetSimilarity: 0.01, noiseLevel: 1.0 }
];

for (let i = 0; i < numTestPairs; i++) {
    // Generate base vector
    const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
    
    // Choose a random scenario
    const scenario = cosineTestScenarios[Math.floor(Math.random() * cosineTestScenarios.length)];
    
    // Generate similar vector with controlled similarity
    const similarVector = generateSimilarVectorsCosine(baseVector, scenario.targetSimilarity, scenario.noiseLevel);
    
    // Calculate true cosine similarity
    const trueSimilarity = cosineSimilarity(baseVector, similarVector);
    
    const sig1 = encodeCSSRP(baseVector, m, numGroups);
    const sig2 = encodeCSSRP(similarVector, m, numGroups);
    
    testPairs.push({ sig1, sig2, trueSimilarity });
}


// Benchmark Vector Generation Tests
console.log('\nBenchmark Vector Generation Tests');
console.log('=================================');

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

// Test scenarios with controlled similarities for benchmark tests
const benchmarkTestScenarios = [
    { targetSimilarity: 0.9, noiseLevel: 0.05, label: 'High Similarity' },
    { targetSimilarity: 0.7, noiseLevel: 0.1, label: 'Medium-High Similarity' },
    { targetSimilarity: 0.5, noiseLevel: 0.15, label: 'Medium Similarity' },
    { targetSimilarity: 0.3, noiseLevel: 0.2, label: 'Medium-Low Similarity' },
    { targetSimilarity: 0.1, noiseLevel: 0.25, label: 'Low Similarity' },
    { targetSimilarity: 0.0, noiseLevel: 0.3, label: 'Orthogonal' },
    { targetSimilarity: -0.3, noiseLevel: 0.25, label: 'Negative Similarity' }
];

const numBenchmarkTests = 10;

console.log('Testing benchmark vector generation...\n');

for (let i = 0; i < numBenchmarkTests; i++) {
    const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
    const scenario = benchmarkTestScenarios[Math.floor(Math.random() * benchmarkTestScenarios.length)];
    const similarVector = generateSimilarVectorsCosine(baseVector, scenario.targetSimilarity, scenario.noiseLevel);
    
    const trueSimilarity = cosineSimilarity(baseVector, similarVector);
    
    const sig1Array = encodeCSSRP(baseVector, m, numGroups);
    const sig2Array = encodeCSSRP(similarVector, m, numGroups);
 
    const estimatedSimilarity = estimateCosineSimilarity(sig1Array, sig2Array);
    const error = Math.abs(estimatedSimilarity - trueSimilarity);
    
    console.log(`Test ${i + 1} (${scenario.label}):`);
    console.log(`  Target: ${scenario.targetSimilarity.toFixed(3)}, Actual: ${trueSimilarity.toFixed(3)}`);
    console.log(`  Estimated: ${estimatedSimilarity.toFixed(3)}, Error: ${error.toFixed(3)}`);
    console.log('');
} 

// Accuracy comparison summary
console.log('\nAccuracy Comparison Summary');
console.log('===========================');

let totalCSError = 0;
let totalHCSError = 0;
let totalVanillaError = 0;
let testCount = 0;

for (let i = 0; i < numBenchmarkTests; i++) {
    const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
    const scenario = benchmarkTestScenarios[Math.floor(Math.random() * benchmarkTestScenarios.length)];
    const similarVector = generateSimilarVectorsCosine(baseVector, scenario.targetSimilarity, scenario.noiseLevel);
    
    const trueSimilarity = cosineSimilarity(baseVector, similarVector);
    
    // CS-SRP
    const sig1_cs = encodeCSSRP(baseVector, m, numGroups);
    const sig2_cs = encodeCSSRP(similarVector, m, numGroups);
    const estimatedCS = estimateCosineSimilarity(sig1_cs, sig2_cs);
    const errorCS = Math.abs(estimatedCS - trueSimilarity);
    
    // HCS-SRP
            const sig1_hcs = encodeHCSSRP(baseVector, 64);
        const sig2_hcs = encodeHCSSRP(similarVector, 64);
    const estimatedHCS = estimateCosineSimilarity(sig1_hcs, sig2_hcs);
    const errorHCS = Math.abs(estimatedHCS - trueSimilarity);
    
    // Vanilla (perfect accuracy)
    const errorVanilla = 0; // Vanilla cosine similarity is exact
    
    totalCSError += errorCS;
    totalHCSError += errorHCS;
    totalVanillaError += errorVanilla;
    testCount++;
}

console.log(`Average CS-SRP Error: ${(totalCSError / testCount).toFixed(4)}`);
console.log(`Average HCS-SRP Error: ${(totalHCSError / testCount).toFixed(4)}`);
console.log(`Average Vanilla Error: ${(totalVanillaError / testCount).toFixed(4)}`);
console.log(`CS-SRP vs Vanilla: ${((totalCSError / testCount) / (totalVanillaError / testCount)).toFixed(1)}x error`);
console.log(`HCS-SRP vs Vanilla: ${((totalHCSError / testCount) / (totalVanillaError / testCount)).toFixed(1)}x error`);


console.log('Testing benchmark vector generation...\n');

for (let i = 0; i < numBenchmarkTests; i++) {
    const baseVector = Array.from({ length: d }, () => Math.random() * 2 - 1);
    const scenario = benchmarkTestScenarios[Math.floor(Math.random() * benchmarkTestScenarios.length)];
    const similarVector = generateSimilarVectorsCosine(baseVector, scenario.targetSimilarity, scenario.noiseLevel);
    
    const trueSimilarity = cosineSimilarity(baseVector, similarVector);
    
            const sig1Array = encodeHCSSRP(baseVector, 64);
        const sig2Array = encodeHCSSRP(similarVector, 64);
 
    const estimatedSimilarity = estimateCosineSimilarity(sig1Array, sig2Array);
    const error = Math.abs(estimatedSimilarity - trueSimilarity);
    
    console.log(`Test ${i + 1} (${scenario.label}):`);
    console.log(`  Target: ${scenario.targetSimilarity.toFixed(3)}, Actual: ${trueSimilarity.toFixed(3)}`);
    console.log(`  Estimated: ${estimatedSimilarity.toFixed(3)}, Error: ${error.toFixed(3)}`);
    console.log('');
} 