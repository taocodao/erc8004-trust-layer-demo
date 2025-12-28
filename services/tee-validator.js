const { hashData } = require('../utils/crypto');
const registries = require('./registries');

class TEEValidator {
    constructor(validatorId) {
        this.validatorId = validatorId;
    }

    // Simulate the TEE re-execution logic
    async validateBetDecision(validationRequest) {
        console.log(`[TEE Validator] Starting validation for Bet ${validationRequest.betId} inside Enclave...`);

        // 1. Verify Hashes
        const recalculatedFrameHash = hashData(JSON.stringify(validationRequest.frameDelivered)); // Mock hashing consistency
        // Note: In real world, we'd be hashing the raw data again. Here we trust the passed structure matches the "hashed" version logic in our mock utils.

        // 2. Re-execute Logic
        const betArrival = validationRequest.betTimestamp;
        const marketClose = validationRequest.oddsState.closedAt;

        console.log(`[TEE Validator] Logic Check: Bet Arrival ${betArrival} vs Market Close ${marketClose}`);

        const shouldAccept = betArrival < marketClose;

        // 3. Compare
        const operatorDecision = validationRequest.operatorDecision;
        const operatorWasCorrect = (
            (shouldAccept && operatorDecision === 'accepted') ||
            (!shouldAccept && operatorDecision === 'rejected')
        );

        const verdict = operatorWasCorrect ? 'CORRECT' : 'INCORRECT';
        console.log(`[TEE Validator] Verdict: ${verdict}. Operator decided '${operatorDecision}', TEE calculated should be '${shouldAccept ? 'accepted' : 'rejected'}'`);

        // 4. Generate "Attestation"
        const attestation = {
            verdict,
            timestamp: Date.now(),
            validatorId: this.validatorId,
            signature: `mock-signature-by-${this.validatorId}` // Mock signature
        };

        // 5. Submit to Validation Registry
        registries.ValidationRegistry.validationResponse(
            validationRequest.requestHash,
            operatorWasCorrect ? 100 : 0,
            `ipfs://attestation/${validationRequest.betId}`,
            hashData(JSON.stringify(attestation)),
            'tee-attestation-mock'
        );

        return attestation;
    }
}

module.exports = TEEValidator;
