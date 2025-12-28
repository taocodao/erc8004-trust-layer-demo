const { keccak256 } = require('ethers/lib/utils');
const { MerkleTree } = require('merkletreejs');
const crypto = require('crypto'); // For SHA256 if needed, but we use keccak
const registries = require('./registries');

// In-memory mock storage (replacing Redis)
const storage = {
    frames: new Map(),
    odds: new Map(),
    bets: new Map(),
    merkleRoots: []
};

function hashString(str) {
    return keccak256(Buffer.from(str));
}

// 1. Frame Hasher
function hashFrame(streamId, frameNumber, timestamp, pixelData) {
    // Simulate hashing the first 1KB of pixel data
    const pixelHash = keccak256(Buffer.from(pixelData.slice(0, 1024)));
    const frameHash = hashString(streamId + frameNumber + timestamp + pixelHash);

    const key = `frame:${streamId}:${timestamp}`;
    storage.frames.set(key, {
        frameHash,
        frameNumber,
        timestamp
    });
    console.log(`[PoL Service] Hashed Frame #${frameNumber} at ${timestamp}: ${frameHash.substring(0, 10)}...`);
    return frameHash;
}

// 2. Odds State Logger
function logOddsState(marketId, timestamp, oddsSnapshot) {
    const oddsHash = hashString(JSON.stringify({
        marketId,
        timestamp,
        odds: oddsSnapshot.odds,
        status: oddsSnapshot.status,
        lastUpdate: oddsSnapshot.lastUpdate
    }));

    const key = `odds:${marketId}:${timestamp}`;
    storage.odds.set(key, {
        oddsHash,
        snapshot: oddsSnapshot,
        timestamp
    });
    console.log(`[PoL Service] Logged Odds for Market ${marketId} at ${timestamp}: ${oddsHash.substring(0, 10)}...`);
    return oddsHash;
}

// 3. Bet Decision Logger
function logBetDecision(betId, userId, decision, timestamp, frameKey, oddsKey) {
    // In a real app, frameKey and oddsKey would be derived or passed in. 
    // Here we assume the betting engine knows which frame/odds were active.

    // Retrieve linked hashes (simplified)
    const frameData = storage.frames.get(frameKey);
    const oddsData = storage.odds.get(oddsKey);

    if (!frameData || !oddsData) {
        console.warn("[PoL Service] Warning: Missing frame/odds data for bet decision");
    }

    const decisionHash = hashString(JSON.stringify({
        betId,
        userId,
        decision,
        timestamp,
        frameHash: frameData ? frameData.frameHash : 'null',
        oddsHash: oddsData ? oddsData.oddsHash : 'null'
    }));

    const key = `bet:${betId}:${timestamp}`;
    storage.bets.set(key, {
        decisionHash,
        decision,
        timestamp
    });
    console.log(`[PoL Service] Logged Bet ${betId} Decision: ${decision.decision}`);
    return decisionHash;
}

// 4. Merkle Tree Aggregation (Simulated Batch)
async function buildProofBatch(startTime, endTime) {
    // Collect all hashes from this time window
    const leaves = [];

    // Filter our in-memory storage (inefficient but works for POC)
    for (const [key, val] of storage.frames) {
        if (val.timestamp >= startTime && val.timestamp <= endTime) leaves.push(val.frameHash);
    }
    for (const [key, val] of storage.odds) {
        if (val.timestamp >= startTime && val.timestamp <= endTime) leaves.push(val.oddsHash);
    }
    for (const [key, val] of storage.bets) {
        if (val.timestamp >= startTime && val.timestamp <= endTime) leaves.push(val.decisionHash);
    }

    if (leaves.length === 0) {
        console.log(`[PoL Service] No events in batch ${startTime}-${endTime}`);
        return null;
    }

    const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const root = tree.getHexRoot();

    storage.merkleRoots.push({
        root,
        startTime,
        endTime,
        leaves: leaves.length,
        tree // Store full tree for proof generation
    });

    console.log(`[PoL Service] Built Merkle Tree for batch. Root: ${root}. Leaves: ${leaves.length}`);
    return { root, tree };
}

// 5. Commit to Blockchain Mock
async function commitToBlockchain(agentId) {
    const lastRoot = storage.merkleRoots[storage.merkleRoots.length - 1];
    if (!lastRoot) return;

    // Simulate IPFS upload logic
    const metadataUri = `ipfs://QmMockHash/${lastRoot.startTime}`;

    // Call Validation Registry to "commit" (using validationResponse pattern or custom contract calls)
    // The markdown calls this "commitProof" on a specific contract, which we'll simulate logging here.
    console.log(`[Blockchain] Committing Root ${lastRoot.root} to ProofOfLatency Contract...`);

    // Also "validate" it as self-attestation or similar for this POC
    registries.ValidationRegistry.validationResponse(
        lastRoot.root, // Treat root as requestHash for simplicity here, or hash of root
        100,
        metadataUri,
        hashString(metadataUri),
        'proof-of-latency-batch'
    );
}

module.exports = {
    hashFrame,
    logOddsState,
    logBetDecision,
    buildProofBatch,
    commitToBlockchain,
    storage
};
