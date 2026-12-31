# hyperlane-crosschain-mailbox

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Permissionless Interchain Messaging & Gas Quoting Protocol Suite

---

## 🌟 Overview

**`hyperlane-crosschain-mailbox`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ HyperlaneCrosschainMailbox Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ HyperlaneCrosschainMailbox Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/shamefulexhau/hyperlane-crosschain-mailbox.git
cd hyperlane-crosschain-mailbox

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { HyperlaneCrosschainMailbox, X402PaymentHandler } from "@shamefulexhau/hyperlane-crosschain-mailbox";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
};

// 2. Initialize the Engine
const engine = new HyperlaneCrosschainMailbox(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

---

## 🛡️ Input Validation & Boundary Checks

All public entry points validate their inputs defensively before any cryptographic work or state mutation occurs. Public API signatures are unchanged — invalid inputs simply fail fast with a descriptive `Error` instead of propagating `undefined` values or corrupting state.

* **Configuration bounds**: `agentId`, `accountAddress`, and `rpcEndpoint` must be non-empty strings; a blank or whitespace-only value is rejected at `initialize()` time.
* **Numeric boundaries**: `settlementThreshold` must be a non-negative `bigint` (`>= 0n`), and `timeoutMs` must be a finite positive integer. Out-of-range values are rejected rather than silently coerced.
* **Payment receipt guards**: An empty or whitespace-only `X-Payment-Receipt` header is treated as "no payment supplied" and answered with a fresh HTTP 402 challenge, rather than being passed to the signature verifier.
* **Operation payloads**: `processOperation()` requires a non-empty `action` string; missing or malformed parameters are rejected before a digest is computed.

These checks are covered by the unit test suite below and are intended to make failure modes explicit for unattended agent callers.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

### Edge-case assertions

In addition to the happy paths, the suite pins the defensive boundaries described above so regressions surface immediately:

* `initialize()` throws for a whitespace-only `agentId`, `accountAddress`, or `rpcEndpoint`.
* `settlementThreshold` of `-1n` and a non-finite `timeoutMs` (`NaN`, `Infinity`) are rejected.
* A whitespace-only `X-Payment-Receipt` header yields a fresh 402 challenge instead of reaching the verifier.
* `processOperation()` with an empty `action` throws before any digest is computed.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
