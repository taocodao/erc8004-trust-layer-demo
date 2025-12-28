const express = require('express');
const registries = require('./services/registries');
const poLService = require('./services/proof-of-latency');
const TEEValidator = require('./services/tee-validator');
const { hashData } = require('./utils/crypto');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.static(path.join(__dirname, 'public')));

// Bilingual narration scripts (English and Chinese)
const NARRATION_SCRIPTS = {
    en: {
        intro: { text: `Welcome to the ERC 8004 Trust Layer demonstration. Before we begin, let me explain a key concept: a hash. A hash is a digital fingerprint. When you run any data through a hash function, you get a unique fixed-length string. If even one bit changes, the hash completely changes. This makes hashes perfect for proving data existed at a specific time and hasn't been tampered with. In this demo, we hash video frames, odds updates, and bet decisions to create undeniable proof of what happened when. Now let's walk through the complete trust layer workflow.`, delay: 35000 },
        phase1_intro: { text: `Phase 1: Agent Registration. The ERC 8004 Identity Registry is where all participants register themselves as Agents with unique IDs, represented as NFTs on chain.`, delay: 14000 },
        phase1_operator: { text: `We're registering a Sportsbook Operator called DraftKings Demo. This operator runs the betting platform, streams video, and makes decisions to accept or reject bets.`, delay: 12000 },
        phase1_validator: { text: `Next, we register a TEE Validator. TEE stands for Trusted Execution Environment. This neutral party can re-verify disputed decisions with cryptographic proof.`, delay: 12000 },
        phase2_intro: { text: `Phase 2: Live Event Simulation. As video frames are streamed and odds are updated, each event is hashed. This captures WHAT was delivered WHEN.`, delay: 12000 },
        phase2_frame1: { text: `Video Frame 1001 is now being hashed. This captures the exact video content delivered at this timestamp.`, delay: 8000 },
        phase2_odds_open: { text: `The betting market is now OPEN at odds of 1.5. Users can place bets on this market.`, delay: 8000 },
        phase2_frame2: { text: `Video Frame 1002 is hashed. Continuous hashing creates a complete timeline.`, delay: 7000 },
        phase2_odds_close: { text: `Goal scored! The market immediately closes at T plus 160 milliseconds. Any bet after this is late.`, delay: 9000 },
        phase3_intro: { text: `Phase 3: User Betting. A user attempts to place a bet. Did it arrive before or after market close?`, delay: 9000 },
        phase3_bet: { text: `User places bet at T plus 200 milliseconds. But the market closed at T plus 160. This bet is 40 milliseconds late!`, delay: 10000 },
        phase3_reject: { text: `The operator correctly rejects the bet. The decision is logged with links to frame and odds hashes as evidence.`, delay: 10000 },
        phase4_intro: { text: `Phase 4: Blockchain Commitment. All hashes are combined into a Merkle Tree and committed on-chain.`, delay: 9000 },
        phase4_commit: { text: `The Merkle Root is committed to blockchain. This data is now immutable. Anyone can verify proofs against this root.`, delay: 10000 },
        phase5_intro: { text: `Phase 5: Dispute Resolution. The user claims they bet before the goal. We use cryptographic verification.`, delay: 10000 },
        phase5_dispute: { text: `The user disputes: I bet before the goal! With ERC 8004, we have mathematical proof to resolve this.`, delay: 10000 },
        phase5_tee_start: { text: `A validation request is sent to the TEE Validator running in AWS Nitro Enclave.`, delay: 8000 },
        phase5_tee_execute: { text: `The TEE re-runs the logic: Bet time 942 versus Market close 902. The bet arrived AFTER market close.`, delay: 10000 },
        phase5_tee_verdict: { text: `Verdict: Correct. The TEE confirms the operator was right. Hardware-signed, mathematically proven.`, delay: 10000 },
        phase5_onchain: { text: `The validation is permanently recorded on-chain. Anyone can query this result.`, delay: 8000 },
        phase6_intro: { text: `Phase 6: Reputation Update. Positive feedback is automatically recorded.`, delay: 7000 },
        phase6_update: { text: `Operator receives plus 100 reputation. Users, regulators, and insurers can query this score.`, delay: 9000 },
        phase6_summary: { text: `The operator now has public, on-chain reputation for fairness.`, delay: 7000 },
        conclusion: { text: `Demonstration complete. You've witnessed the full ERC 8004 Trust Layer: Identity, Proof-of-Latency, Blockchain, TEE Validation, and Reputation. Thank you for watching.`, delay: 14000 }
    },
    zh: {
        intro: { text: `欢迎观看ERC 8004信任层演示。在开始之前，让我解释一个关键概念：哈希。哈希是一种数字指纹。当你将任何数据通过哈希函数运行时，会得到一个唯一的固定长度字符串。如果哪怕一个比特发生变化，哈希值就会完全改变。这使得哈希非常适合证明数据在特定时间存在且未被篡改。在这个演示中，我们对视频帧、赔率更新和投注决定进行哈希，以创建不可否认的证明。现在让我们演示完整的信任层工作流程。`, delay: 40000 },
        phase1_intro: { text: `第一阶段：代理注册。ERC 8004身份注册表让所有参与者注册为具有唯一ID的代理，以链上NFT形式表示。`, delay: 14000 },
        phase1_operator: { text: `我们正在注册一个名为DraftKings Demo的体育博彩运营商。该运营商运行投注平台，流式传输视频，并决定接受或拒绝投注。`, delay: 14000 },
        phase1_validator: { text: `接下来注册TEE验证器。TEE是可信执行环境。这个中立方可以通过密码学证明重新验证争议决定。`, delay: 14000 },
        phase2_intro: { text: `第二阶段：实时事件模拟。当视频帧和赔率更新时，每个事件都会被哈希。这记录了什么内容在什么时间被传递。`, delay: 14000 },
        phase2_frame1: { text: `视频帧1001正在被哈希。这捕获了此时间戳传递的确切视频内容。`, delay: 10000 },
        phase2_odds_open: { text: `投注市场现在以1.5的赔率开放。用户可以在此市场下注。`, delay: 10000 },
        phase2_frame2: { text: `视频帧1002被哈希。连续哈希创建完整的时间线。`, delay: 8000 },
        phase2_odds_close: { text: `进球了！市场在T加160毫秒时立即关闭。此后的任何投注都是迟到的。`, delay: 10000 },
        phase3_intro: { text: `第三阶段：用户投注。用户尝试下注。投注是在市场关闭前还是后到达？`, delay: 10000 },
        phase3_bet: { text: `用户在T加200毫秒时下注。但市场在T加160时关闭。这个投注迟到了40毫秒！`, delay: 12000 },
        phase3_reject: { text: `运营商正确拒绝了投注。决定与帧哈希和赔率哈希链接作为证据被记录。`, delay: 12000 },
        phase4_intro: { text: `第四阶段：区块链承诺。所有哈希被合并到默克尔树中并提交到链上。`, delay: 10000 },
        phase4_commit: { text: `默克尔根已提交到区块链。此数据现在不可变。任何人都可以验证此根的证明。`, delay: 12000 },
        phase5_intro: { text: `第五阶段：争议解决。用户声称在进球前下注。我们使用密码学验证。`, delay: 10000 },
        phase5_dispute: { text: `用户争议：我在进球前下注了！通过ERC 8004，我们有数学证明来解决这个问题。`, delay: 12000 },
        phase5_tee_start: { text: `验证请求被发送到运行在AWS Nitro安全区的TEE验证器。`, delay: 10000 },
        phase5_tee_execute: { text: `TEE重新运行逻辑：投注时间942对比市场关闭902。投注在市场关闭后到达。`, delay: 12000 },
        phase5_tee_verdict: { text: `判决：正确。TEE确认运营商是对的。硬件签名，数学证明。`, delay: 10000 },
        phase5_onchain: { text: `验证结果永久记录在链上。任何人都可以查询此结果。`, delay: 10000 },
        phase6_intro: { text: `第六阶段：声誉更新。正面反馈被自动记录。`, delay: 8000 },
        phase6_update: { text: `运营商获得加100声誉。用户、监管机构和保险公司都可以查询此分数。`, delay: 10000 },
        phase6_summary: { text: `运营商现在拥有公开的链上公平声誉。`, delay: 8000 },
        conclusion: { text: `演示完成。您刚刚见证了完整的ERC 8004信任层：身份、延迟证明、区块链、TEE验证和声誉。感谢观看。`, delay: 14000 }
    }
};

// Get script texts only (for View Script button)
function getScriptTexts(lang) {
    const texts = {};
    for (const [key, value] of Object.entries(NARRATION_SCRIPTS[lang])) {
        texts[key] = value.text;
    }
    return texts;
}

app.get('/events/:lang', async (req, res) => {
    const lang = req.params.lang === 'zh' ? 'zh' : 'en';
    const scripts = NARRATION_SCRIPTS[lang];

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (type, data) => {
        res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    };

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const narrate = async (key) => {
        const script = scripts[key];
        sendEvent('NARRATION', { key, text: script.text });
        await sleep(script.delay);
    };

    try {
        await narrate('intro');

        // Phase 1
        sendEvent('PHASE', { name: lang === 'zh' ? '第一阶段：代理注册' : 'Phase 1: Agent Registration', description: '' });
        await narrate('phase1_intro');

        const operatorId = registries.IdentityRegistry.registerAgent("DraftKings-Demo", "Sportsbook Operator", "operator");
        sendEvent('REGISTRATION', { id: operatorId, name: "DraftKings-Demo", role: lang === 'zh' ? '运营商' : 'Operator', description: lang === 'zh' ? '体育博彩运营商：运行投注平台' : 'Sportsbook Operator: Runs the betting platform' });
        await narrate('phase1_operator');

        const validatorId = registries.IdentityRegistry.registerAgent("AWS-Nitro-Validator-1", "TEE Validator", "validator");
        sendEvent('REGISTRATION', { id: validatorId, name: "AWS-Nitro-Validator-1", role: lang === 'zh' ? '验证器' : 'Validator', description: lang === 'zh' ? 'TEE验证器：安全硬件内验证' : 'TEE Validator: Verifies in secure hardware' });
        await narrate('phase1_validator');
        const validatorService = new TEEValidator(validatorId);

        // Phase 2
        sendEvent('PHASE', { name: lang === 'zh' ? '第二阶段：实时事件模拟' : 'Phase 2: Live Event Simulation', description: '' });
        await narrate('phase2_intro');

        const startTime = Date.now();
        const frame1Key = poLService.hashFrame("stream-1", 1001, startTime, "pixel-data-1");
        sendEvent('STREAM_FRAME', { frame: 1001, time: 'T+0ms', hash: frame1Key.substring(0, 12) + '...', description: '' });
        await narrate('phase2_frame1');

        const odds1Key = poLService.logOddsState("market-goal-1", startTime + 10, { odds: 1.5, status: "open", lastUpdate: startTime + 10 });
        sendEvent('ODDS_UPDATE', { status: lang === 'zh' ? '开放' : 'OPEN', odds: 1.5, time: 'T+10ms', hash: odds1Key.substring(0, 12) + '...' });
        await narrate('phase2_odds_open');

        const frame2Key = poLService.hashFrame("stream-1", 1002, startTime + 100, "pixel-data-2");
        sendEvent('STREAM_FRAME', { frame: 1002, time: 'T+100ms', hash: frame2Key.substring(0, 12) + '...' });
        await narrate('phase2_frame2');

        const marketCloseTime = startTime + 160;
        const odds2Key = poLService.logOddsState("market-goal-1", marketCloseTime, { odds: 1.5, status: "closed", lastUpdate: marketCloseTime, closedAt: marketCloseTime });
        sendEvent('ODDS_UPDATE', { status: lang === 'zh' ? '⚽ 已关闭（进球！）' : '⚽ CLOSED (GOAL!)', odds: 1.5, time: 'T+160ms', hash: odds2Key.substring(0, 12) + '...' });
        await narrate('phase2_odds_close');

        // Phase 3
        sendEvent('PHASE', { name: lang === 'zh' ? '第三阶段：用户投注' : 'Phase 3: User Betting', description: '' });
        await narrate('phase3_intro');

        const betTime = startTime + 200;
        const betId = "bet-User123-1";
        sendEvent('BET_PLACED', { betId, time: 'T+200ms', info: lang === 'zh' ? '用户下注"下一球"' : 'User bets on "Next Goal"' });
        await narrate('phase3_bet');

        const decision = { decision: "rejected", reason: "market_closed", timestamp: startTime + 210 };
        poLService.logBetDecision(betId, "User123", decision, decision.timestamp, `frame:${startTime + 100}`, `odds:${marketCloseTime}`);
        sendEvent('BET_DECISION', { decision: lang === 'zh' ? '已拒绝' : 'REJECTED', reason: lang === 'zh' ? '迟到投注' : 'Late Bet', time: 'T+210ms' });
        await narrate('phase3_reject');

        // Phase 4
        sendEvent('PHASE', { name: lang === 'zh' ? '第四阶段：区块链承诺' : 'Phase 4: Blockchain Commitment', description: '' });
        await narrate('phase4_intro');

        const batchResult = await poLService.buildProofBatch(startTime, startTime + 300);
        const rootHash = typeof batchResult.root === 'object' ? batchResult.root.toString('hex') : batchResult.root;
        await poLService.commitToBlockchain(operatorId);
        sendEvent('PROOF_COMMIT', { root: rootHash, leaves: batchResult.tree.getLeaves().length });
        await narrate('phase4_commit');

        // Phase 5
        sendEvent('PHASE', { name: lang === 'zh' ? '第五阶段：争议解决' : 'Phase 5: Dispute Resolution', description: '' });
        await narrate('phase5_intro');

        sendEvent('DISPUTE', { msg: lang === 'zh' ? '用户争议：我在进球前下注了！' : "User disputes: 'I bet before the goal!'" });
        await narrate('phase5_dispute');

        const requestHash = hashData("dispute-request-1");
        const validationRequest = { betId, betTimestamp: betTime, operatorDecision: "rejected", frameDelivered: { hash: frame2Key, timestamp: startTime + 100 }, oddsState: { hash: odds2Key, status: "closed", closedAt: marketCloseTime }, requestHash };
        registries.ValidationRegistry.validationRequest("0xAWSValidatorAddr", operatorId, "ipfs://dispute-req", requestHash);
        sendEvent('VALIDATION_REQ', { validator: "AWS-Nitro-Validator-1", requestHash: requestHash.substring(0, 12) + '...' });
        await narrate('phase5_tee_start');

        sendEvent('TEE_EXECUTION', { status: 'RUNNING', info: lang === 'zh' ? '在安全区内重新执行...' : 'Re-executing in secure enclave...' });
        await narrate('phase5_tee_execute');

        const attestation = await validatorService.validateBetDecision(validationRequest);
        sendEvent('TEE_RESULT', { verdict: attestation.verdict, details: `${betTime} > ${marketCloseTime}` });
        await narrate('phase5_tee_verdict');

        const result = registries.ValidationRegistry.getValidation(requestHash);
        sendEvent('VALIDATION_ONCHAIN', { score: result.response, tag: result.tag });
        await narrate('phase5_onchain');

        // Phase 6
        sendEvent('PHASE', { name: lang === 'zh' ? '第六阶段：声誉更新' : 'Phase 6: Reputation Update', description: '' });
        await narrate('phase6_intro');

        if (result.response === 100) {
            registries.ReputationRegistry.giveFeedback(operatorId, 100, "latency-proof", "esports", result.responseUri, result.responseHash, "auth-sig-123");
            sendEvent('REPUTATION', { agentId: operatorId, change: '+100', reason: lang === 'zh' ? 'TEE验证通过' : 'TEE Verified' });
            await narrate('phase6_update');
        }

        const summary = registries.ReputationRegistry.getSummary(operatorId, "latency-proof");
        sendEvent('FINAL_SUMMARY', { count: summary.count, avgScore: summary.avgScore });
        await narrate('phase6_summary');

        await narrate('conclusion');

        sendEvent('COMPLETE', { summary: lang === 'zh' ? '完整的ERC-8004信任层工作流程已演示。' : 'Full ERC-8004 Trust Layer workflow demonstrated.', scripts: getScriptTexts(lang) });
        res.end();

    } catch (error) {
        console.error(error);
        sendEvent('ERROR', error.message);
        res.end();
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    const totalEn = Object.values(NARRATION_SCRIPTS.en).reduce((sum, s) => sum + s.delay, 0);
    console.log(`English demo: ~${Math.round(totalEn / 1000 / 60)} minutes`);
});
