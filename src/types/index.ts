/**
 * Core Type Definitions for hyperlane-crosschain-mailbox
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement advertised by a payee for an x402-protected resource.
 *
 * A payer must satisfy every field before the resource is served: the payment
 * must target `payee` on the given `network`/`chainId`, transfer at least
 * `amount` of `tokenAddress`, and be bound to `nonce` before `expiry`.
 */
export interface X402PaymentRequirement {
  /** Payment scheme identifier; currently always `"x402"`. */
  scheme: "x402";
  /** Target Kite network the payment must settle on. */
  network: "kite-testnet" | "kite-mainnet";
  /** EVM chain ID of the target network (2368 for Kite Testnet). */
  chainId: number; // 2368 for Kite Testnet
  /** Address that receives the payment. */
  payee: string;
  /** Amount to transfer, in the smallest unit of `tokenAddress`. */
  amount: bigint;
  /** ERC-20 token contract used for settlement. */
  tokenAddress: string;
  /** Unique per-requirement nonce preventing payment replay. */
  nonce: string;
  /** Unix timestamp (seconds) after which the requirement is no longer valid. */
  expiry: number;
}

/**
 * Proof of a settled x402 payment, produced by the payer and verified by the
 * mailbox before an execution is considered paid.
 */
export interface X402Receipt {
  /** Unique identifier for this receipt. */
  receiptId: string;
  /** Address that sent the payment. */
  payer: string;
  /** Address that received the payment. */
  payee: string;
  /** Amount transferred, in the smallest unit of the settlement token. */
  amount: bigint;
  /** Payer signature over the receipt payload. */
  signature: string;
  /** Unix timestamp (seconds) at which the receipt was created. */
  timestamp: number;
  /** Block in which the payment settled, when known. */
  blockNumber?: number;
}

/**
 * Runtime configuration for an agent participating in the x402 flow.
 */
export interface AgentConfig {
  /** Stable identifier for the agent. */
  agentId: string;
  /** Address the agent uses to sign and settle payments. */
  accountAddress: string;
  /** JSON-RPC endpoint used to submit and observe transactions. */
  rpcEndpoint: string;
  /** Minimum accumulated amount (smallest unit) before settling on-chain. */
  settlementThreshold: bigint;
  /** Maximum time (milliseconds) to wait for an operation before timing out. */
  timeoutMs: number;
}

/**
 * Record of a single agent execution and its verification outcome.
 *
 * `status` moves from `PENDING` to either `VERIFIED` or `FAILED`; a `receipt`
 * is only attached once payment has been observed.
 */
export interface ExecutionRecord {
  /** Unique identifier for the execution. */
  id: string;
  /** Current lifecycle state of the execution. */
  status: "PENDING" | "VERIFIED" | "FAILED";
  /** Unix timestamp (seconds) at which the execution was recorded. */
  timestamp: number;
  /** Digest of the execution payload, used to bind it to its receipt. */
  payloadDigest: string;
  /** Settled payment receipt, present once payment has been verified. */
  receipt?: X402Receipt;
}

/** Compile-time assertion helpers for edge-case type checks. */
type Assert<T extends true> = T;
type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

// Edge case: expiry must remain a plain number (not a widened string).
type _ExpiryIsNumber = Assert<
  IsExact<X402PaymentRequirement["expiry"], number>
>;

// Edge case: ExecutionRecord.status must stay a closed union, never widened to string.
type _StatusIsClosedUnion = Assert<
  IsExact<ExecutionRecord["status"], "PENDING" | "VERIFIED" | "FAILED">
>;

// Edge case: receipt is optional on ExecutionRecord and must not become required.
type _ReceiptIsOptional = Assert<
  IsExact<ExecutionRecord["receipt"], X402Receipt | undefined>
>;
