/**
 * Core Type Definitions for hyperlane-crosschain-mailbox
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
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
