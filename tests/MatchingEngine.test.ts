import { describe, it, expect, beforeEach } from "vitest";
import { uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_PREFERENCE = 101;
const ERR_INVALID_AID_TYPE = 102;
const ERR_INVALID_LOCATION = 103;
const ERR_INVALID_URGENCY = 104;
const ERR_INVALID_SCORE_THRESH = 105;
const ERR_MATCH_ALREADY_EXISTS = 106;
const ERR_MATCH_NOT_FOUND = 107;
const ERR_AUTHORITY_NOT_VERIFIED = 114;
const ERR_INVALID_MATCH_SCORE = 118;
const ERR_INVALID_EXPIRY = 119;
const ERR_INVALID_CATEGORY = 120;
const ERR_MAX_MATCHES_EXCEEDED = 112;
const ERR_INVALID_UPDATE_PARAM = 113;
const ERR_INVALID_MATCH_STATUS = 111;

interface Match {
  donorId: string;
  beneficiaryId: string;
  requestId: number;
  matchScore: number;
  timestamp: number;
  status: boolean;
  aidType: string;
  location: string;
  urgency: number;
  expiry: number;
  category: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class MatchingEngineMock {
  state: {
    nextMatchId: number;
    maxMatches: number;
    matchFee: number;
    authorityContract: string | null;
    scoreThreshold: number;
    defaultExpiry: number;
    matches: Map<number, Match>;
    matchesByDonor: Map<string, number[]>;
    matchesByBenef: Map<string, number[]>;
    matchesByRequest: Map<number, number[]>;
  } = {
    nextMatchId: 0,
    maxMatches: 10000,
    matchFee: 500,
    authorityContract: null,
    scoreThreshold: 50,
    defaultExpiry: 144,
    matches: new Map(),
    matchesByDonor: new Map(),
    matchesByBenef: new Map(),
    matchesByRequest: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1DONOR";
  authorities: Set<string> = new Set(["ST1DONOR"]);
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextMatchId: 0,
      maxMatches: 10000,
      matchFee: 500,
      authorityContract: null,
      scoreThreshold: 50,
      defaultExpiry: 144,
      matches: new Map(),
      matchesByDonor: new Map(),
      matchesByBenef: new Map(),
      matchesByRequest: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1DONOR";
    this.authorities = new Set(["ST1DONOR"]);
    this.stxTransfers = [];
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setScoreThreshold(newThresh: number): Result<boolean> {
    if (newThresh < 0 || newThresh > 100) return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.scoreThreshold = newThresh;
    return { ok: true, value: true };
  }

  setMatchFee(newFee: number): Result<boolean> {
    if (newFee < 0) return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.matchFee = newFee;
    return { ok: true, value: true };
  }

  setDefaultExpiry(newExp: number): Result<boolean> {
    if (newExp <= this.blockHeight) return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.defaultExpiry = newExp;
    return { ok: true, value: true };
  }

  createMatch(
    donor: string,
    benef: string,
    reqId: number,
    score: number,
    atype: string,
    loc: string,
    urg: number,
    cat: string
  ): Result<number> {
    if (this.state.nextMatchId >= this.state.maxMatches) return { ok: false, value: ERR_MAX_MATCHES_EXCEEDED };
    if (donor === "SP000000000000000000002Q6VF78" || benef === "SP000000000000000000002Q6VF78") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (reqId <= 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    if (score < 0 || score > 100) return { ok: false, value: ERR_INVALID_MATCH_SCORE };
    if (!["medical", "educational", "disaster"].includes(atype)) return { ok: false, value: ERR_INVALID_AID_TYPE };
    if (!loc || loc.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (urg < 1 || urg > 10) return { ok: false, value: ERR_INVALID_URGENCY };
    if (!["health", "education", "relief"].includes(cat)) return { ok: false, value: ERR_INVALID_CATEGORY };
    if (score < this.state.scoreThreshold) return { ok: false, value: ERR_INVALID_SCORE_THRESH };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    this.stxTransfers.push({ amount: this.state.matchFee, from: this.caller, to: this.state.authorityContract });

    const id = this.state.nextMatchId;
    const exp = this.blockHeight + this.state.defaultExpiry;
    const match: Match = {
      donorId: donor,
      beneficiaryId: benef,
      requestId: reqId,
      matchScore: score,
      timestamp: this.blockHeight,
      status: true,
      aidType: atype,
      location: loc,
      urgency: urg,
      expiry: exp,
      category: cat,
    };
    this.state.matches.set(id, match);
    const donorMatches = this.state.matchesByDonor.get(donor) || [];
    this.state.matchesByDonor.set(donor, [...donorMatches, id]);
    const benefMatches = this.state.matchesByBenef.get(benef) || [];
    this.state.matchesByBenef.set(benef, [...benefMatches, id]);
    const reqMatches = this.state.matchesByRequest.get(reqId) || [];
    this.state.matchesByRequest.set(reqId, [...reqMatches, id]);
    this.state.nextMatchId++;
    return { ok: true, value: id };
  }

  getMatch(id: number): Match | null {
    return this.state.matches.get(id) || null;
  }

  updateMatchStatus(id: number, newStatus: boolean): Result<boolean> {
    const match = this.state.matches.get(id);
    if (!match) return { ok: false, value: false };
    if (match.donorId !== this.caller && match.beneficiaryId !== this.caller) return { ok: false, value: false };
    if (match.status === newStatus) return { ok: false, value: false };
    const updated: Match = { ...match, status: newStatus, timestamp: this.blockHeight };
    this.state.matches.set(id, updated);
    return { ok: true, value: true };
  }

  expireMatch(id: number): Result<boolean> {
    const match = this.state.matches.get(id);
    if (!match) return { ok: false, value: false };
    if (this.blockHeight <= match.expiry) return { ok: false, value: false };
    const updated: Match = { ...match, status: false };
    this.state.matches.set(id, updated);
    return { ok: true, value: true };
  }

  getMatchCount(): Result<number> {
    return { ok: true, value: this.state.nextMatchId };
  }

  checkMatchExistence(donor: string, benef: string, reqId: number): Result<boolean> {
    const donorMatches = this.state.matchesByDonor.get(donor) || [];
    const exists = donorMatches.some(id => {
      const m = this.state.matches.get(id);
      return m?.beneficiaryId === benef && m?.requestId === reqId;
    });
    return { ok: true, value: exists };
  }
}

describe("MatchingEngine", () => {
  let contract: MatchingEngineMock;

  beforeEach(() => {
    contract = new MatchingEngineMock();
    contract.reset();
  });

  it("creates a match successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const match = contract.getMatch(0);
    expect(match?.donorId).toBe("ST1DONOR");
    expect(match?.beneficiaryId).toBe("ST1BENEF");
    expect(match?.requestId).toBe(1);
    expect(match?.matchScore).toBe(60);
    expect(match?.aidType).toBe("medical");
    expect(match?.location).toBe("CityA");
    expect(match?.urgency).toBe(5);
    expect(match?.category).toBe("health");
    expect(match?.status).toBe(true);
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1DONOR", to: "ST2AUTH" }]);
  });

  it("rejects match with low score", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      40,
      "medical",
      "CityA",
      5,
      "health"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SCORE_THRESH);
  });

  it("rejects match without authority", () => {
    const result = contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("updates match status successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    const result = contract.updateMatchStatus(0, false);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const match = contract.getMatch(0);
    expect(match?.status).toBe(false);
  });

  it("rejects update by unauthorized caller", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    contract.caller = "ST3FAKE";
    const result = contract.updateMatchStatus(0, false);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("expires match successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    contract.blockHeight = 200;
    const result = contract.expireMatch(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const match = contract.getMatch(0);
    expect(match?.status).toBe(false);
  });

  it("rejects early expiry", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    contract.blockHeight = 100;
    const result = contract.expireMatch(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct match count", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    contract.createMatch(
      "ST2DONOR",
      "ST2BENEF",
      2,
      70,
      "educational",
      "CityB",
      7,
      "education"
    );
    const result = contract.getMatchCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks match existence correctly", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    const result = contract.checkMatchExistence("ST1DONOR", "ST1BENEF", 1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const result2 = contract.checkMatchExistence("ST1DONOR", "ST2BENEF", 2);
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("sets match fee successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.setMatchFee(1000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.matchFee).toBe(1000);
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    expect(contract.stxTransfers).toEqual([{ amount: 1000, from: "ST1DONOR", to: "ST2AUTH" }]);
  });

  it("rejects invalid aid type", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "invalid",
      "CityA",
      5,
      "health"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_AID_TYPE);
  });

  it("rejects invalid category", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "invalid"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_CATEGORY);
  });

  it("rejects max matches exceeded", () => {
    contract.setAuthorityContract("ST2AUTH");
    contract.state.maxMatches = 1;
    contract.createMatch(
      "ST1DONOR",
      "ST1BENEF",
      1,
      60,
      "medical",
      "CityA",
      5,
      "health"
    );
    const result = contract.createMatch(
      "ST2DONOR",
      "ST2BENEF",
      2,
      70,
      "educational",
      "CityB",
      7,
      "education"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_MATCHES_EXCEEDED);
  });

  it("sets default expiry successfully", () => {
    contract.setAuthorityContract("ST2AUTH");
    const result = contract.setDefaultExpiry(288);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.defaultExpiry).toBe(288);
  });

  it("parses match parameters with Clarity types", () => {
    const score = uintCV(60);
    const urgency = uintCV(5);
    expect(score.value).toEqual(BigInt(60));
    expect(urgency.value).toEqual(BigInt(5));
  });
});