const { keccak256 } = require('ethers/lib/utils');

class IdentityRegistry {
    constructor() {
        this.agents = new Map(); // agentId -> agentData
        this.nextId = 1;
    }

    registerAgent(name, description, type) {
        const id = this.nextId++;
        const agent = {
            id,
            name,
            description,
            type, // 'operator', 'validator', 'timeline-service', etc.
            reputation: 0,
            registrationTime: Date.now()
        };
        this.agents.set(id, agent);
        console.log(`[IdentityRegistry] Registered Agent ${id}: ${name} (${type})`);
        return id;
    }

    getAgent(id) {
        return this.agents.get(id);
    }
}

class ReputationRegistry {
    constructor() {
        this.feedbacks = []; // Array of feedback objects
    }

    giveFeedback(agentId, score, tag1, tag2, fileuri, filehash, feedbackAuth) {
        const feedback = {
            agentId,
            score,
            tag1,
            tag2,
            fileuri,
            filehash,
            feedbackAuth,
            timestamp: Date.now()
        };
        this.feedbacks.push(feedback);
        console.log(`[ReputationRegistry] Feedback received for Agent ${agentId}: Score ${score} (Tags: ${tag1}, ${tag2})`);
        return true;
    }

    getSummary(agentId, tag1) {
        const relevantFeedback = this.feedbacks.filter(f => f.agentId === agentId && (tag1 ? f.tag1 === tag1 : true));
        if (relevantFeedback.length === 0) return { count: 0, avgScore: 0 };

        const totalScore = relevantFeedback.reduce((sum, f) => sum + f.score, 0);
        return {
            count: relevantFeedback.length,
            avgScore: totalScore / relevantFeedback.length
        };
    }
}

class ValidationRegistry {
    constructor() {
        this.validations = new Map(); // requestHash -> validationResponse
    }

    validationRequest(validatorAddress, agentId, requestUri, requestHash) {
        console.log(`[ValidationRegistry] Request submitted to ${validatorAddress} by Agent ${agentId}. Hash: ${requestHash.substring(0, 10)}...`);
        // In a real contract, this would emit an event that validators listen to.
        // For POC, we'll assume the validator picks it up.
    }

    validationResponse(requestHash, response, responseUri, responseHash, tag) {
        this.validations.set(requestHash, {
            response, // 0-100
            responseUri,
            responseHash,
            tag,
            timestamp: Date.now()
        });
        console.log(`[ValidationRegistry] Validation recorded for Hash ${requestHash.substring(0, 10)}...: Score ${response}`);
    }

    getValidation(requestHash) {
        return this.validations.get(requestHash);
    }
}

module.exports = {
    IdentityRegistry: new IdentityRegistry(),
    ReputationRegistry: new ReputationRegistry(),
    ValidationRegistry: new ValidationRegistry()
};
