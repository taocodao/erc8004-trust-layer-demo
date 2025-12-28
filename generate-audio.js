// ElevenLabs Audio Generator for Trust Layer Demo
const fs = require('fs');
const path = require('path');
const https = require('https');

const API_KEY = 'a934c8e4871a3f40ee4ca53dacc70928c4d1ad2ebe48a6b65133e5d389b1614c';

// Voice IDs from ElevenLabs
const VOICES = {
    en: 'EXAVITQu4vr4xnSDxMaL', // Sarah - clear, professional
    zh: 'Xb7hH8MSUJpSbSDYk0k2'  // Charlotte - multilingual
};

// Narration scripts
const SCRIPTS = {
    en: {
        intro: `Welcome to the ERC 8004 Trust Layer demonstration. Before we begin, let me explain a key concept: a hash. A hash is a digital fingerprint. When you run any data through a hash function, you get a unique fixed-length string. If even one bit changes, the hash completely changes. This makes hashes perfect for proving data existed at a specific time and hasn't been tampered with. In this demo, we hash video frames, odds updates, and bet decisions to create undeniable proof of what happened when.`,
        phase1_intro: `Phase 1: Agent Registration. The ERC 8004 Identity Registry is where all participants register themselves as Agents with unique IDs, represented as NFTs on chain.`,
        phase1_operator: `We're registering a Sportsbook Operator called DraftKings Demo. This operator runs the betting platform, streams video, and makes decisions to accept or reject bets.`,
        phase1_validator: `Next, we register a TEE Validator. TEE stands for Trusted Execution Environment. This neutral party can re-verify disputed decisions with cryptographic proof.`,
        phase2_intro: `Phase 2: Live Event Simulation. As video frames are streamed and odds are updated, each event is hashed. This captures WHAT was delivered WHEN.`,
        phase2_frame1: `Video Frame 1001 is now being hashed. This captures the exact video content delivered at this timestamp.`,
        phase2_odds_open: `The betting market is now OPEN at odds of 1.5. Users can place bets on this market.`,
        phase2_frame2: `Video Frame 1002 is hashed. Continuous hashing creates a complete timeline.`,
        phase2_odds_close: `Goal scored! The market immediately closes at T plus 160 milliseconds. Any bet after this is late.`,
        phase3_intro: `Phase 3: User Betting. A user attempts to place a bet. Did it arrive before or after market close?`,
        phase3_bet: `User places bet at T plus 200 milliseconds. But the market closed at T plus 160. This bet is 40 milliseconds late!`,
        phase3_reject: `The operator correctly rejects the bet. The decision is logged with links to frame and odds hashes as evidence.`,
        phase4_intro: `Phase 4: Blockchain Commitment. All hashes are combined into a Merkle Tree and committed on-chain.`,
        phase4_commit: `The Merkle Root is committed to blockchain. This data is now immutable. Anyone can verify proofs against this root.`,
        phase5_intro: `Phase 5: Dispute Resolution. The user claims they bet before the goal. We use cryptographic verification.`,
        phase5_dispute: `The user disputes: I bet before the goal! With ERC 8004, we have mathematical proof to resolve this.`,
        phase5_tee_start: `A validation request is sent to the TEE Validator running in AWS Nitro Enclave.`,
        phase5_tee_execute: `The TEE re-runs the logic: Bet time versus Market close time. The bet arrived AFTER market close.`,
        phase5_tee_verdict: `Verdict: Correct. The TEE confirms the operator was right. Hardware-signed, mathematically proven.`,
        phase5_onchain: `The validation is permanently recorded on-chain. Anyone can query this result.`,
        phase6_intro: `Phase 6: Reputation Update. Positive feedback is automatically recorded.`,
        phase6_update: `Operator receives plus 100 reputation. Users, regulators, and insurers can query this score.`,
        phase6_summary: `The operator now has public, on-chain reputation for fairness.`,
        conclusion: `Demonstration complete. You've witnessed the full ERC 8004 Trust Layer: Identity, Proof-of-Latency, Blockchain, TEE Validation, and Reputation. Thank you for watching.`
    },
    zh: {
        intro: `欢迎观看ERC 8004信任层演示。在开始之前，让我解释一个关键概念：哈希。哈希是一种数字指纹。当你将任何数据通过哈希函数运行时，会得到一个唯一的固定长度字符串。如果哪怕一个比特发生变化，哈希值就会完全改变。这使得哈希非常适合证明数据在特定时间存在且未被篡改。在这个演示中，我们对视频帧、赔率更新和投注决定进行哈希，以创建不可否认的证明。`,
        phase1_intro: `第一阶段：代理注册。ERC 8004身份注册表让所有参与者注册为具有唯一ID的代理，以链上NFT形式表示。`,
        phase1_operator: `我们正在注册一个名为DraftKings Demo的体育博彩运营商。该运营商运行投注平台，流式传输视频，并决定接受或拒绝投注。`,
        phase1_validator: `接下来注册TEE验证器。TEE是可信执行环境。这个中立方可以通过密码学证明重新验证争议决定。`,
        phase2_intro: `第二阶段：实时事件模拟。当视频帧和赔率更新时，每个事件都会被哈希。这记录了什么内容在什么时间被传递。`,
        phase2_frame1: `视频帧1001正在被哈希。这捕获了此时间戳传递的确切视频内容。`,
        phase2_odds_open: `投注市场现在以1.5的赔率开放。用户可以在此市场下注。`,
        phase2_frame2: `视频帧1002被哈希。连续哈希创建完整的时间线。`,
        phase2_odds_close: `进球了！市场在T加160毫秒时立即关闭。此后的任何投注都是迟到的。`,
        phase3_intro: `第三阶段：用户投注。用户尝试下注。投注是在市场关闭前还是后到达？`,
        phase3_bet: `用户在T加200毫秒时下注。但市场在T加160时关闭。这个投注迟到了40毫秒！`,
        phase3_reject: `运营商正确拒绝了投注。决定与帧哈希和赔率哈希链接作为证据被记录。`,
        phase4_intro: `第四阶段：区块链承诺。所有哈希被合并到默克尔树中并提交到链上。`,
        phase4_commit: `默克尔根已提交到区块链。此数据现在不可变。任何人都可以验证此根的证明。`,
        phase5_intro: `第五阶段：争议解决。用户声称在进球前下注。我们使用密码学验证。`,
        phase5_dispute: `用户争议：我在进球前下注了！通过ERC 8004，我们有数学证明来解决这个问题。`,
        phase5_tee_start: `验证请求被发送到运行在AWS Nitro安全区的TEE验证器。`,
        phase5_tee_execute: `TEE重新运行逻辑：投注时间对比市场关闭时间。投注在市场关闭后到达。`,
        phase5_tee_verdict: `判决：正确。TEE确认运营商是对的。硬件签名，数学证明。`,
        phase5_onchain: `验证结果永久记录在链上。任何人都可以查询此结果。`,
        phase6_intro: `第六阶段：声誉更新。正面反馈被自动记录。`,
        phase6_update: `运营商获得加100声誉。用户、监管机构和保险公司都可以查询此分数。`,
        phase6_summary: `运营商现在拥有公开的链上公平声誉。`,
        conclusion: `演示完成。您刚刚见证了完整的ERC 8004信任层：身份、延迟证明、区块链、TEE验证和声誉。感谢观看。`
    }
};

const audioDir = path.join(__dirname, 'public', 'audio');

// Create audio directory
if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true });
}

async function generateAudio(text, lang, filename) {
    const voiceId = VOICES[lang];

    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            text: text,
            model_id: lang === 'zh' ? 'eleven_multilingual_v2' : 'eleven_monolingual_v1',
            voice_settings: {
                stability: 0.5,
                similarity_boost: 0.75
            }
        });

        const options = {
            hostname: 'api.elevenlabs.io',
            path: `/v1/text-to-speech/${voiceId}`,
            method: 'POST',
            headers: {
                'Accept': 'audio/mpeg',
                'Content-Type': 'application/json',
                'xi-api-key': API_KEY
            }
        };

        const req = https.request(options, (res) => {
            if (res.statusCode !== 200) {
                let errorData = '';
                res.on('data', chunk => errorData += chunk);
                res.on('end', () => {
                    console.error(`Error for ${filename}: ${res.statusCode} - ${errorData}`);
                    reject(new Error(`HTTP ${res.statusCode}`));
                });
                return;
            }

            const filePath = path.join(audioDir, filename);
            const fileStream = fs.createWriteStream(filePath);
            res.pipe(fileStream);

            fileStream.on('finish', () => {
                fileStream.close();
                console.log(`✓ Generated: ${filename}`);
                resolve(filePath);
            });
        });

        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

async function generateAll() {
    console.log('Starting audio generation with ElevenLabs...\n');

    const keys = Object.keys(SCRIPTS.en);

    // Generate English
    console.log('=== English Audio ===');
    for (const key of keys) {
        try {
            await generateAudio(SCRIPTS.en[key], 'en', `en_${key}.mp3`);
            await new Promise(r => setTimeout(r, 500)); // Rate limit
        } catch (e) {
            console.error(`Failed: en_${key}`, e.message);
        }
    }

    // Generate Chinese
    console.log('\n=== Chinese Audio ===');
    for (const key of keys) {
        try {
            await generateAudio(SCRIPTS.zh[key], 'zh', `zh_${key}.mp3`);
            await new Promise(r => setTimeout(r, 500)); // Rate limit
        } catch (e) {
            console.error(`Failed: zh_${key}`, e.message);
        }
    }

    console.log('\n✅ Audio generation complete!');
    console.log(`Files saved to: ${audioDir}`);
}

generateAll().catch(console.error);
