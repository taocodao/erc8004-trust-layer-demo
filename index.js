const registries = require('./services/registries');
const poLService = require('./services/proof-of-latency');
const TEEValidator = require('./services/tee-validator');
const { hashData } = require('./utils/crypto');

async function runDemo() {
    console.log("=== Starting ERC-8004 Trust Layer POC Demo ===\n");

    // --- 1. Registration Phase ---
    console.log("--- Phase 1: Registration ---");
    const operatorId = registries.IdentityRegistry.registerAgent("DraftKings-Demo", "Sportsbook Operator", "operator");
    const validatorId = registries.IdentityRegistry.registerAgent("AWS-Nitro-Validator-1", "TEE Validator Service", "validator");
    const validatorService = new TEEValidator(validatorId);
    console.log("");

    // --- 2. Live Event Simulation (Streaming & Odds) ---
    console.log("--- Phase 2: Live Event Simulation ---");
    const startTime = Date.now();

    // Simulate Video Frames (every 100ms)
    // Frame 1: 10:00:00.000
    const frame1Key = poLService.hashFrame("stream-1", 1001, startTime, "pixel-data-1");

    // Odds Update: Market Open
    const odds1Key = poLService.logOddsState("market-goal-1", startTime + 10, {
        odds: 1.5,
        status: "open",
        lastUpdate: startTime + 10
    });

    // Frame 2: 10:00:00.100
    const frame2Key = poLService.hashFrame("stream-1", 1002, startTime + 100, "pixel-data-2");

    // Odds Update: Market Closed (Goal happened!) 
    // Let's say goal happened at T+150ms, market closes at T+160ms
    const marketCloseTime = startTime + 160;
    const odds2Key = poLService.logOddsState("market-goal-1", marketCloseTime, {
        odds: 1.5,
        status: "closed",
        lastUpdate: marketCloseTime,
        closedAt: marketCloseTime
    });
    console.log("");

    // --- 3. User Betting Phase ---
    console.log("--- Phase 3: User Betting ---");

    // User tries to bet at T+200ms (Late! After market close at T+160ms)
    const betTime = startTime + 200;
    const betId = "bet-User123-1";

    console.log(`User placing bet at ${betTime} (Market closed at ${marketCloseTime})...`);

    // Operator checks time... 200 > 160 -> REJECT
    const decision = {
        decision: "rejected",
        reason: "market_closed",
        timestamp: startTime + 210 // processing time
    };

    // Log the decision linked to the PREVIOUS frame (Frame 2) and CURRENT odds (Odds 2 - closed)
    poLService.logBetDecision(betId, "User123", decision, decision.timestamp, `frame:stream-1:${startTime + 100}`, `odds:market-goal-1:${marketCloseTime}`);
    console.log("Operator rejected the bet.");
    console.log("");

    // --- 4. Proof Generation & Commitment ---
    console.log("--- Phase 4: Proof Commitment ---");
    // Operator aggregates logs into Merkle Tree
    const batchResult = await poLService.buildProofBatch(startTime, startTime + 300);

    // Commit to "Blockchain"
    await poLService.commitToBlockchain(operatorId);
    console.log("");

    // --- 5. Dispute & Validation ---
    console.log("--- Phase 5: Dispute Resolution ---");
    console.log("User disputes the rejection, claiming they bet before the goal.");

    // Construct Dispute/Validation Request
    // In reality, User gets this data from the Proof API provided by Operator
    const requestHash = hashData("dispute-request-1");
    const validationRequest = {
        betId: betId,
        betTimestamp: betTime,
        operatorDecision: "rejected",
        // Evidence provided in proof
        frameDelivered: {
            hash: frame2Key, // using key as hash for simplicity in this mock flow
            timestamp: startTime + 100
        },
        oddsState: {
            hash: odds2Key,
            status: "closed",
            closedAt: marketCloseTime
        },
        requestHash: requestHash
    };

    // User submits request to Validation Registry
    registries.ValidationRegistry.validationRequest("0xAWSValidatorAddr", operatorId, "ipfs://dispute-req", requestHash);

    // TEE Validator picks it up and executes
    await validatorService.validateBetDecision(validationRequest);

    // Check Registry for result
    const result = registries.ValidationRegistry.getValidation(requestHash);
    console.log(`\nFinal Registry Verification for Request ${requestHash.substring(0, 10)}...:`);
    console.log(`Score: ${result.response} (100 = Valid/Verified)`);
    console.log(`Tag: ${result.tag}`);
    console.log("");

    // --- 6. Reputation Update ---
    console.log("--- Phase 6: Reputation Update ---");
    if (result.response === 100) {
        console.log("Dispute resolved in favor of Operator (Rejection was valid). System auto-generating positive reputation.");
        registries.ReputationRegistry.giveFeedback(
            operatorId,
            100, // Score
            "latency-proof",
            "esports",
            result.responseUri,
            result.responseHash,
            "auth-sig-123"
        );
    } else {
        console.log("Operator was wrong! Negative reputation.");
    }

    const summary = registries.ReputationRegistry.getSummary(operatorId, "latency-proof");
    console.log(`\nOperator ${operatorId} Reputation Summary: Count=${summary.count}, AvgScore=${summary.avgScore}`);

    console.log("\n=== Demo Complete ===");
}

runDemo().catch(console.error);
