import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SystemSettingsModule } from '../system-settings/system-settings.module';

import {
  BillingTransactionSchema,
  BillingTransactionSchemaClass,
} from './infrastructure/persistence/schemas/billing-transaction.schema';
import {
  CreditAccountSchema,
  CreditAccountSchemaClass,
} from './infrastructure/persistence/schemas/credit-account.schema';
import { CreditPackSchema, CreditPackSchemaClass } from './infrastructure/persistence/schemas/credit-pack.schema';
import {
  SubscriptionPlanSchema,
  SubscriptionPlanSchemaClass,
} from './infrastructure/persistence/schemas/subscription-plan.schema';
import {
  UserSubscriptionSchema,
  UserSubscriptionSchemaClass,
} from './infrastructure/persistence/schemas/user-subscription.schema';

import { SUBSCRIPTION_PLAN_REPOSITORY } from './domain/interfaces/subscription-plan-repository.interface';
import { SubscriptionPlanRepository } from './infrastructure/persistence/repositories/mongo-subscription-plan.repository';
import { CREDIT_PACK_REPOSITORY } from './domain/interfaces/credit-pack-repository.interface';
import { CreditPackRepository } from './infrastructure/persistence/repositories/mongo-credit-pack.repository';
import { USER_SUBSCRIPTION_REPOSITORY } from './domain/interfaces/user-subscription-repository.interface';
import { UserSubscriptionRepository } from './infrastructure/persistence/repositories/mongo-user-subscription.repository';
import { CREDIT_ACCOUNT_REPOSITORY } from './domain/interfaces/credit-account-repository.interface';
import { CreditAccountRepository } from './infrastructure/persistence/repositories/mongo-credit-account.repository';
import { BILLING_TRANSACTION_REPOSITORY } from './domain/interfaces/billing-transaction-repository.interface';
import { BillingTransactionRepository } from './infrastructure/persistence/repositories/mongo-billing-transaction.repository';

import { PAYMENT_GATEWAY } from './application/interfaces/payment-gateway.interface';
import { RazorpayPaymentService } from './infrastructure/services/razorpay-payment.service';
import { BillingSeederService } from './infrastructure/services/billing-seeder.service';

import {
  CREATE_SUBSCRIPTION_PLAN_USE_CASE,
  GET_SUBSCRIPTION_PLAN_BY_ID_USE_CASE,
  GET_SUBSCRIPTION_PLANS_USE_CASE,
  UPDATE_SUBSCRIPTION_PLAN_USE_CASE,
} from './application/interfaces/subscription-plan.use-cases.interface';
import { CreateSubscriptionPlanUseCase } from './application/use-cases/create-subscription-plan.use-case';
import { GetSubscriptionPlanByIdUseCase } from './application/use-cases/get-subscription-plan-by-id.use-case';
import { GetSubscriptionPlansUseCase } from './application/use-cases/get-subscription-plans.use-case';
import { UpdateSubscriptionPlanUseCase } from './application/use-cases/update-subscription-plan.use-case';

import {
  CANCEL_SUBSCRIPTION_USE_CASE,
  GET_ACTIVE_USER_ENTITLEMENTS_USE_CASE,
  GET_USER_SUBSCRIPTION_USE_CASE,
  PREVIEW_SUBSCRIPTION_UPGRADE_USE_CASE,
  PROCESS_SUBSCRIPTION_RENEWALS_USE_CASE,
  SUBSCRIBE_USER_USE_CASE,
  TOGGLE_AUTO_RENEWAL_USE_CASE,
} from './application/interfaces/subscription-lifecycle.use-cases.interface';
import { CancelSubscriptionUseCase } from './application/use-cases/cancel-subscription.use-case';
import { GetActiveUserEntitlementsUseCase } from './application/use-cases/get-active-user-entitlements.use-case';
import { GetUserSubscriptionUseCase } from './application/use-cases/get-user-subscription.use-case';
import { PreviewSubscriptionUpgradeUseCase } from './application/use-cases/preview-subscription-upgrade.use-case';
import { ProcessSubscriptionRenewalsUseCase } from './application/use-cases/process-subscription-renewals.use-case';
import { SubscribeUserUseCase } from './application/use-cases/subscribe-user.use-case';
import { ToggleAutoRenewalUseCase } from './application/use-cases/toggle-auto-renewal.use-case';

import {
  CREATE_PAYMENT_ORDER_USE_CASE,
  VERIFY_PAYMENT_USE_CASE,
} from './application/interfaces/payment.use-cases.interface';
import { CreatePaymentOrderUseCase } from './application/use-cases/create-payment-order.use-case';
import { VerifyPaymentUseCase } from './application/use-cases/verify-payment.use-case';

import {
  CREATE_CREDIT_PACK_USE_CASE,
  DEDUCT_PRIORITY_CREDIT_USE_CASE,
  GET_CREDIT_PACKS_USE_CASE,
  GET_USER_CREDIT_BALANCE_USE_CASE,
  HAS_ENOUGH_PRIORITY_CREDITS_USE_CASE,
  UPDATE_CREDIT_PACK_USE_CASE,
} from './application/interfaces/credit.use-cases.interface';
import { CreateCreditPackUseCase } from './application/use-cases/create-credit-pack.use-case';
import { DeductPriorityCreditUseCase } from './application/use-cases/deduct-priority-credit.use-case';
import { GetCreditPacksUseCase } from './application/use-cases/get-credit-packs.use-case';
import { GetUserCreditBalanceUseCase } from './application/use-cases/get-user-credit-balance.use-case';
import { HasEnoughPriorityCreditsUseCase } from './application/use-cases/has-enough-priority-credits.use-case';
import { UpdateCreditPackUseCase } from './application/use-cases/update-credit-pack.use-case';

import {
  GET_ADMIN_BILLING_HISTORY_USE_CASE,
  GET_USER_BILLING_HISTORY_USE_CASE,
} from './application/interfaces/billing-history.use-cases.interface';
import { GET_BILLING_DASHBOARD_METRICS_USE_CASE } from './application/interfaces/billing-dashboard-metrics.use-case.interface';
import { GET_USER_BILLING_ACTIVITY_USE_CASE } from './application/interfaces/get-user-billing-activity.use-case.interface';
import { GetAdminBillingHistoryUseCase } from './application/use-cases/get-admin-billing-history.use-case';
import { GetBillingDashboardMetricsUseCase } from './application/use-cases/get-billing-dashboard-metrics.use-case';
import { GetUserBillingActivityUseCase } from './application/use-cases/get-user-billing-activity.use-case';
import { GetUserBillingHistoryUseCase } from './application/use-cases/get-user-billing-history.use-case';

import {
  BILLING_ADMIN_FACADE,
  BILLING_PRIORITY_CREDIT_FACADE,
  BILLING_SUBSCRIPTION_FACADE,
} from './application/interfaces/billing-facades.interface';
import { BILLING_METRICS_FACADE } from './application/interfaces/billing-metrics-facade.interface';
import { BILLING_USER_ACTIVITY_FACADE } from './application/interfaces/billing-user-activity-facade.interface';
import { BillingAdminFacade } from './application/services/billing-admin.facade';
import { BillingMetricsFacade } from './application/services/billing-metrics.facade';
import { BillingPriorityCreditFacade } from './application/services/billing-priority-credit.facade';
import { BillingSubscriptionFacade } from './application/services/billing-subscription.facade';
import { BillingUserActivityFacade } from './application/services/billing-user-activity.facade';

import { AdminBillingController } from './presentation/controllers/admin-billing.controller';
import { CreditController } from './presentation/controllers/credit.controller';
import { PaymentController } from './presentation/controllers/payment.controller';
import { SubscriptionController } from './presentation/controllers/subscription.controller';

@Module({
  imports: [
    SystemSettingsModule,
    MongooseModule.forFeature([
      { name: SubscriptionPlanSchemaClass.name, schema: SubscriptionPlanSchema },
      { name: CreditPackSchemaClass.name, schema: CreditPackSchema },
      { name: UserSubscriptionSchemaClass.name, schema: UserSubscriptionSchema },
      { name: CreditAccountSchemaClass.name, schema: CreditAccountSchema },
      { name: BillingTransactionSchemaClass.name, schema: BillingTransactionSchema },
    ]),
  ],
  controllers: [PaymentController, SubscriptionController, CreditController, AdminBillingController],
  providers: [
    // Repositories
    { provide: SUBSCRIPTION_PLAN_REPOSITORY, useClass: SubscriptionPlanRepository },
    { provide: CREDIT_PACK_REPOSITORY, useClass: CreditPackRepository },
    { provide: USER_SUBSCRIPTION_REPOSITORY, useClass: UserSubscriptionRepository },
    { provide: CREDIT_ACCOUNT_REPOSITORY, useClass: CreditAccountRepository },
    { provide: BILLING_TRANSACTION_REPOSITORY, useClass: BillingTransactionRepository },

    // Payment Gateway
    { provide: PAYMENT_GATEWAY, useClass: RazorpayPaymentService },

    // Startup Seeder
    BillingSeederService,

    // UseCases
    { provide: GET_SUBSCRIPTION_PLANS_USE_CASE, useClass: GetSubscriptionPlansUseCase },
    { provide: GET_SUBSCRIPTION_PLAN_BY_ID_USE_CASE, useClass: GetSubscriptionPlanByIdUseCase },
    { provide: CREATE_SUBSCRIPTION_PLAN_USE_CASE, useClass: CreateSubscriptionPlanUseCase },
    { provide: UPDATE_SUBSCRIPTION_PLAN_USE_CASE, useClass: UpdateSubscriptionPlanUseCase },

    { provide: SUBSCRIBE_USER_USE_CASE, useClass: SubscribeUserUseCase },
    { provide: GET_USER_SUBSCRIPTION_USE_CASE, useClass: GetUserSubscriptionUseCase },
    { provide: GET_ACTIVE_USER_ENTITLEMENTS_USE_CASE, useClass: GetActiveUserEntitlementsUseCase },
    { provide: CANCEL_SUBSCRIPTION_USE_CASE, useClass: CancelSubscriptionUseCase },
    { provide: TOGGLE_AUTO_RENEWAL_USE_CASE, useClass: ToggleAutoRenewalUseCase },
    { provide: PROCESS_SUBSCRIPTION_RENEWALS_USE_CASE, useClass: ProcessSubscriptionRenewalsUseCase },
    { provide: PREVIEW_SUBSCRIPTION_UPGRADE_USE_CASE, useClass: PreviewSubscriptionUpgradeUseCase },

    { provide: CREATE_PAYMENT_ORDER_USE_CASE, useClass: CreatePaymentOrderUseCase },
    { provide: VERIFY_PAYMENT_USE_CASE, useClass: VerifyPaymentUseCase },

    { provide: GET_CREDIT_PACKS_USE_CASE, useClass: GetCreditPacksUseCase },
    { provide: GET_USER_CREDIT_BALANCE_USE_CASE, useClass: GetUserCreditBalanceUseCase },
    { provide: HAS_ENOUGH_PRIORITY_CREDITS_USE_CASE, useClass: HasEnoughPriorityCreditsUseCase },
    { provide: DEDUCT_PRIORITY_CREDIT_USE_CASE, useClass: DeductPriorityCreditUseCase },
    { provide: CREATE_CREDIT_PACK_USE_CASE, useClass: CreateCreditPackUseCase },
    { provide: UPDATE_CREDIT_PACK_USE_CASE, useClass: UpdateCreditPackUseCase },

    { provide: GET_USER_BILLING_HISTORY_USE_CASE, useClass: GetUserBillingHistoryUseCase },
    { provide: GET_ADMIN_BILLING_HISTORY_USE_CASE, useClass: GetAdminBillingHistoryUseCase },
    { provide: GET_USER_BILLING_ACTIVITY_USE_CASE, useClass: GetUserBillingActivityUseCase },
    { provide: GET_BILLING_DASHBOARD_METRICS_USE_CASE, useClass: GetBillingDashboardMetricsUseCase },

    // Facades
    BillingSubscriptionFacade,
    BillingPriorityCreditFacade,
    BillingAdminFacade,
    BillingMetricsFacade,
    BillingUserActivityFacade,
    { provide: BILLING_SUBSCRIPTION_FACADE, useExisting: BillingSubscriptionFacade },
    { provide: BILLING_PRIORITY_CREDIT_FACADE, useExisting: BillingPriorityCreditFacade },
    { provide: BILLING_ADMIN_FACADE, useExisting: BillingAdminFacade },
    { provide: BILLING_METRICS_FACADE, useExisting: BillingMetricsFacade },
    { provide: BILLING_USER_ACTIVITY_FACADE, useExisting: BillingUserActivityFacade },
  ],
  exports: [
    BILLING_SUBSCRIPTION_FACADE,
    BILLING_PRIORITY_CREDIT_FACADE,
    BILLING_ADMIN_FACADE,
    BILLING_METRICS_FACADE,
    BILLING_USER_ACTIVITY_FACADE,
  ],
})
export class BillingModule {}
