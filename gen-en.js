// Generate English audio - fixed version
const fs = require('fs');
const path = require('path');
const https = require('https');

const API_KEY = 'a934c8e4871a3f40ee4ca53dacc70928c4d1ad2ebe48a6b65133e5d389b1614c';
// Using Rachel voice - commonly available
const VOICE_ID = '21m00Tcm4TlvDq8ikWAM';

const SCRIPTS = {
    intro: `Welcome to the ERC 8004 Trust Layer demonstration. Before we begin, let me explain a key concept: a hash. A hash is a digital fingerprint. When you run any data through a hash function, you get a unique fixed-length string. If even one bit changes, the hash completely changes. This makes hashes perfect for proving data existed at a specific time. In this demo, we hash video frames, odds updates, and bet decisions to create undeniable proof of what happened when.`,
    phase1_intro: `Phase 1: Agent Registration. The ERC 8004 Identity Registry is where all participants register themselves as Agents with unique IDs, represented as NFTs on chain.`,
    phase1_operator: `We're registering a Sportsbook Operator called DraftKings Demo. This operator runs the betting platform, streams video, and makes decisions to accept or reject bets.`,
    phase1_validator: `Next, we register a TEE Validator. TEE stands for Trusted Execution Environment. This neutral party can verify disputed decisions with cryptographic proof.`,
    phase2_intro: `Phase 2: Live Event Simulation. As video frames stream and odds update, each event is hashed. This captures what was delivered and when.`,
    phase2_frame1: `Video Frame 1001 is now being hashed. This captures the exact video content delivered at this timestamp.`,
    phase2_odds_open: `The betting market is now open at odds of 1.5. Users can place bets on this market.`,
    phase2_frame2: `Video Frame 1002 is hashed. Continuous hashing creates a complete timeline.`,
    phase2_odds_close: `Goal scored! The market immediately closes. Any bet after this is late.`,
    phase3_intro: `Phase 3: User Betting. A user attempts to place a bet. Did it arrive before or after market close?`,
    phase3_bet: `User places bet at T plus 200 milliseconds. But the market closed at T plus 160. This bet is 40 milliseconds late!`,
    phase3_reject: `The operator correctly rejects the bet. The decision is logged with frame and odds hashes as evidence.`,
    phase4_intro: `Phase 4: Blockchain Commitment. All hashes are combined into a Merkle Tree and committed on chain.`,
    phase4_commit: `The Merkle Root is now committed to blockchain. This data is immutable. Anyone can verify proofs against this root.`,
    phase5_intro: `Phase 5: Dispute Resolution. The user claims they bet before the goal. We use cryptographic verification.`,
    phase5_dispute: `The user disputes: I bet before the goal! With ERC 8004, we have mathematical proof to resolve this.`,
    phase5_tee_start: `A validation request is sent to the TEE Validator running in AWS Nitro Enclave.`,
    phase5_tee_execute: `The TEE reruns the logic: Bet time versus Market close time. The bet arrived after market close.`,
    phase5_tee_verdict: `Verdict: Correct. The TEE confirms the operator was right. Hardware signed, mathematically proven.`,
    phase5_onchain: `The validation is permanently recorded on chain. Anyone can query this result.`,
    phase6_intro: `Phase 6: Reputation Update. Positive feedback is automatically recorded.`,
    phase6_update: `Operator receives plus 100 reputation. Users, regulators, and insurers can query this score.`,
    phase6_summary: `The operator now has public, on chain reputation for fairness.`,
    conclusion: `Demonstration complete. You have witnessed the full ERC 8004 Trust Layer: Identity, Proof of Latency, Blockchain, TEE Validation, and Reputation. Thank you for watching.`
};

const audioDir = path.join(__dirname, 'public', 'audio');
if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });

function generateAudio(text, filename) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            text: text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.5, similarity_boost: 0.75 }
        });

        const req = https.request({
            hostname: 'api.elevenlabs.io',
            path: `/v1/text-to-speech/${VOICE_ID}`,
            method: 'POST',
            headers: {
                'Accept': 'audio/mpeg',
                'Content-Type': 'application/json',
                'xi-api-key': API_KEY
            }
        }, (res) => {
            if (res.statusCode !== 200) {
                let err = '';
                res.on('data', c => err += c);
                res.on('end', () => {
                    console.log(`ERROR ${filename}: ${res.statusCode} - ${err.substring(0, 100)}`);
                    reject(new Error(`${res.statusCode}`));
                });
                return;
            }
            const filePath = path.join(audioDir, filename);
            const file = fs.createWriteStream(filePath);
            res.pipe(file);
            file.on('finish', () => {
                file.close();
                console.log(`OK: ${filename}`);
                resolve();
            });
            file.on('error', reject);
        });
        req.on('error', (e) => {
            console.log(`NET ERROR ${filename}: ${e.message}`);
            reject(e);
        });
        req.write(postData);
        req.end();
    });
}

async function main() {
    console.log('=== Generating English Audio ===');
    console.log('Voice ID:', VOICE_ID);
    console.log('Output:', audioDir);
    console.log('');

    const keys = Object.keys(SCRIPTS);
    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        try {
            await generateAudio(SCRIPTS[key], `en_${key}.mp3`);
            // Rate limit delay
            await new Promise(r => setTimeout(r, 800));
        } catch (e) {
            console.log(`FAILED: en_${key}`);
        }
    }
    console.log('\n=== Done! ===');
}

main().catch(e => console.log('FATAL:', e));
