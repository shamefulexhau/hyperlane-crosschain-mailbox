import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * HyperlaneCrosschainMailbox
 * Permissionless Interchain Messaging & Gas Quoting Protocol Suite
 *
 * Coordinates the lifecycle of interchain operations for a single agent:
 * it records each submitted payload, computes a SHA-256 digest for
 * integrity/auditing, and tracks whether the operation was backed by a
 * verified x402 payment receipt.
 *
 * Records are held in memory in submission order and keyed by a random
 * operation id (`op_<hex>`).
 */
export class HyperlaneCrosschainMailbox {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  /**
   * @param config Agent configuration (agentId, accountAddress, and other
   *   network settings) used to identify this mailbox instance.
   * @param privateKey Private key forwarded to the {@link X402PaymentHandler}
   *   for signing payment-related requests.
   */
  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  /**
   * Emits a one-time startup banner identifying the agent and target chain.
   * Safe to call multiple times; it has no side effects beyond logging.
   */
  public initialize(): void {
    console.log(`[HyperlaneCrosschainMailbox] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  /**
   * Registers a new operation and returns its execution record.
   *
   * The payload is serialized and hashed with SHA-256 to produce a stable
   * `payloadDigest` that can be used to verify the operation later. When a
   * {@link X402Receipt} is supplied the record is marked `"VERIFIED"`;
   * otherwise it is stored as `"PENDING"`.
   *
   * @param payload Arbitrary JSON-serializable operation payload.
   * @param receipt Optional x402 payment receipt proving settlement.
   * @returns The newly created {@link ExecutionRecord}, also retained
   *   internally for later lookup via {@link getRecord}.
   */
  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  /**
   * Looks up a previously submitted operation by its id.
   *
   * @param id Operation id as returned by {@link processOperation}.
   * @returns The matching {@link ExecutionRecord}, or `undefined` when no
   *   record exists for the given id.
   */
  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  /**
   * Aggregates counts across all records currently held in memory.
   *
   * @returns An object with `totalRecords` (all stored operations) and
   *   `verifiedCount` (operations whose status is `"VERIFIED"`).
   */
  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
