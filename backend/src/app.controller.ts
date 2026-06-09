import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ClaimsService } from './claims.service';

@Controller()
export class AppController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Get('claims')
  getClaims() {
    return this.claimsService.getClaims();
  }

  @Get('claims/:claimId')
  getClaim(@Param('claimId') claimId: string) {
    const claim = this.claimsService.getClaim(claimId);
    if (!claim) {
      throw new NotFoundException(`Claim ${claimId} was not found`);
    }
    return claim;
  }

  @Get('fraud-index')
  getFraudIndex() {
    return this.claimsService.getFraudIndex();
  }

  @Get('fraud-index/:claimId')
  getClaimRisk(@Param('claimId') claimId: string) {
    const risk = this.claimsService.getClaimRisk(claimId);
    if (!risk) {
      throw new NotFoundException(`Fraud evidence for claim ${claimId} was not found`);
    }
    return risk;
  }

  @Get('summary')
  getSummary() {
    return this.claimsService.getSummary();
  }
}
