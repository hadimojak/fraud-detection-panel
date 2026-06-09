import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Claim = {
  claimid: string;
  [key: string]: unknown;
};

type FraudIndex = {
  summary?: Record<string, unknown>;
  claims?: Record<string, unknown>;
  [key: string]: unknown;
};

@Injectable()
export class ClaimsService {
  private readonly claims: Claim[];
  private readonly fraudIndex: FraudIndex;
  private readonly claimsById: Map<string, Claim>;

  constructor() {
    this.claims = this.readJson<Claim[]>('data.json');
    this.fraudIndex = this.readJson<FraudIndex>('fraud_index.json');
    this.claimsById = new Map(this.claims.map((claim) => [String(claim.claimid), claim]));
  }

  getClaims() {
    return this.claims;
  }

  getClaim(claimId: string) {
    return this.claimsById.get(claimId);
  }

  getFraudIndex() {
    return this.fraudIndex;
  }

  getClaimRisk(claimId: string) {
    return this.fraudIndex.claims?.[claimId];
  }

  getSummary() {
    return {
      ...(this.fraudIndex.summary || {}),
      totalClaimCount: this.claims.length,
    };
  }

  private readJson<T>(fileName: string): T {
    const filePath = join(process.cwd(), 'data', fileName);
    return JSON.parse(readFileSync(filePath, 'utf8')) as T;
  }
}
