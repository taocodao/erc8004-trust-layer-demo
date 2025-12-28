# ERC-8004 Trust Layer POC

This is a Proof of Concept (POC) implementation of the ERC-8004 Trust Layer for a Micro-Betting application, as described in the research document.

It effectively mocks the interaction between:
- **Identity Registry**: For registering Operators and Validators.
- **Proof of Latency Service**: For real-time hashing of video frames, odds, and bets, and aggregating them into Merkle Trees.
- **Validation Registry**: For handling dispute resolution requests.
- **TEE Validator**: A mock service (running in Node.js) that simulates a Trusted Execution Environment validation of a bet dispute.
- **Reputation Registry**: For recording feedback based on validation results.

## Project Structure

- `index.js`: The main simulation script that runs the full end-to-end workflow.
- `services/`
  - `registries.js`: In-memory mock implementations of the ERC-8004 smart contract registries.
  - `proof-of-latency.js`: Logic for hashing (using keccak256), Merkle Tree construction, and blockchain commitment.
  - `tee-validator.js`: Mock validator that re-executes business logic ("was the bet late?") and issues an attestation.
- `utils/`
  - `crypto.js`: Hashing utilities.

## How to Run

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the demo:
   ```bash
   npm start
   ```

## Demo Workflow

The `index.js` script simulates the following scenario:
1. **Registration**: An Operator and a Validator register with the Identity Registry.
2. **Streaming**: "Live" video frames and odds updates are hashed and logged.
   - Market opens at T+10ms.
   - Market closes at T+160ms (Goal!).
3. **Betting**: A user places a bet at T+200ms (Late!).
4. **Rejection**: The Operator rejects the bet and logs the decision.
5. **Commitment**: Operator builds a Merkle Tree of all events and "commits" it to the blockchain.
6. **Dispute**: User disputes the rejection.
7. **Validation**: The TEE Validator downloads the proof, re-calculates the timing (Bet Time vs Market Close), and confirms the Operator was correct.
8. **Reputation**: The system updates the Operator's reputation with a positive score based on the verified proof.

## Output

Check the console output to see the step-by-step logs of the registry interactions, hashing, and validation logic.
