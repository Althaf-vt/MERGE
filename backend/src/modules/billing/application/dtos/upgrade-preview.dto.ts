import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';
import { BillingPeriod, Currency } from '../../domain/enums/billing.enums';

export class UpgradePreviewQueryDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : ''))
  targetPlanId!: string;
}

export interface UpgradePreviewPlanSummaryDto {
  id: string;
  name: string;
  code: string;
  billingPeriod: BillingPeriod;
}

export interface UpgradePreviewResponseDto {
  isEligible: boolean;
  ineligibleReason: string | null;
  currentPlan: UpgradePreviewPlanSummaryDto | null;
  targetPlan: UpgradePreviewPlanSummaryDto;
  currency: Currency;
  currentEffectiveValue: number;
  unusedCreditAmount: number;
  targetPlanPrice: number;
  payableAmount: number;
  remainingDaysApprox: number;
  newPeriodStart: Date;
  newPeriodEnd: Date;
}
