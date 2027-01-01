import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * Validates that a payload is a non-null object and returns its JSON
 * serialization, throwing the same `TypeError`s as the original inline checks.
 */
function serializePayload(payload: Record<string, unknown>): string {
  if (payload === null || typeof payload !== "object") {
    throw new TypeError("processOperation requires a non-null payload object");
  }

  const payloadStr = JSON.stringify(payload);
  if (typeof payloadStr !== "string") {
    throw new TypeError("processOperation payload must be JSON-serializable");
  }

  return payloadStr;
}

/**
 * Computes the stable SHA-256 hex digest used as an operation's
 * `payloadDigest`.
 */
function computePayloadDigest(payloadStr: string): string {
  return crypto.createHash("sha256").update(payloadStr).digest("hex");
}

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
   * @throws {TypeError} When `payload` is not a non-null object or cannot be
   *   serialized to a JSON string.
   */
  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    const payloadStr = serializePayload(payload);

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const digest = computePayloadDigest(payloadStr);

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

/**
 * Edge-case assertions for the in-memory record store.
 *
 * These checks are intentionally lightweight and side-effect free so they can
 * be invoked from the project's test harness without requiring network access.
 * They guard the contract that unknown ids resolve to `undefined`, that stats
 * start at zero, and that payload digests are stable SHA-256 hex strings.
 */
export function assertMailboxEdgeCases(): void {
  const mailbox = new HyperlaneCrosschainMailbox(
    { agentId: "edge-case-agent", accountAddress: "0x0000000000000000000000000000000000000000" } as AgentConfig,
    "0x" + "00".repeat(32),
  );

  const emptyStats = mailbox.getStats();
  if (emptyStats.totalRecords !== 0 || emptyStats.verifiedCount !== 0) {
    throw new Error("Expected fresh mailbox stats to be zero");
  }

  if (mailbox.getRecord("op_missing") !== undefined) {
    throw new Error("Expected unknown operation id to resolve to undefined");
  }

  const payload = { action: "ping", value: 1 };
  const record = mailbox.processOperation(payload);
  if (record.status !== "PENDING") {
    throw new Error("Expected operation without receipt to be PENDING");
  }

  const expectedDigest = computePayloadDigest(JSON.stringify(payload));
  if (record.payloadDigest !== expectedDigest) {
    throw new Error("Expected payload digest to match SHA-256 of serialized payload");
  }

  if (mailbox.getRecord(record.id) !== record) {
    throw new Error("Expected stored record to be retrievable by id");
  }
}
