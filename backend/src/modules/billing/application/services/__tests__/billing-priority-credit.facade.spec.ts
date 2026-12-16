import type {
  IMonetizationSettingsFacade,
  MonetizationPolicyDto,
} from '../../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import { BILLING_ERROR_MESSAGES } from '../../../domain/constants/billing-error-messages.constants';
import { CreditAccount } from '../../../domain/entities/credit-account.entity';
import { CreditPack } from '../../../domain/entities/credit-pack.entity';
import { BillingTransaction } from '../../../domain/entities/billing-transaction.entity';
import { Currency } from '../../../domain/enums/billing.enums';
import type { IBillingTransactionRepository } from '../../../domain/interfaces/billing-transaction-repository.interface';
import type { ICreditAccountRepository } from '../../../domain/interfaces/credit-account-repository.interface';
import type { ICreditPackRepository } from '../../../domain/interfaces/credit-pack-repository.interface';
import type { IGetUserCreditBalanceUseCase } from '../../interfaces/credit.use-cases.interface';
import { DeductPriorityCreditUseCase } from '../../use-cases/deduct-priority-credit.use-case';
import { GetCreditPacksUseCase } from '../../use-cases/get-credit-packs.use-case';
import { HasEnoughPriorityCreditsUseCase } from '../../use-cases/has-enough-priority-credits.use-case';
import { BillingPriorityCreditFacade } from '../billing-priority-credit.facade';

const PACK_CREDITS = 10;
const PACK_PRICE_INR = 299;
const INITIAL_BALANCE = 5;
const DEFAULT_INTRO_COST = 1;
const DYNAMIC_INTRO_COST = 3;
const EXPLICIT_OVERRIDE_AMOUNT = 4;
const LOW_BALANCE = 2;
const ZERO_USAGE = 0;
const FIRST_CALL_INDEX = 0;
const PRIORITY_INTRO_REASON = 'Priority intro';

const createMonetizationPolicy = (
  overrides: Partial<MonetizationPolicyDto> = {},
): MonetizationPolicyDto => ({
  subscriptionsEnabled: true,
  priorityCreditsEnabled: true,
  priorityIntroCreditCost: DEFAULT_INTRO_COST,
  allowSubscriptionPurchases: true,
  allowCreditPurchases: true,
  ...overrides,
});

const createPackFixture = (isListed = true): CreditPack =>
  CreditPack.create({
    id: isListed ? 'pack-listed' : 'pack-unlisted',
    name: isListed ? 'Starter Pack' : 'Hidden Pack',
    code: isListed ? 'STARTER_10' : 'HIDDEN_10',
    creditsCount: PACK_CREDITS,
    price: { amount: PACK_PRICE_INR, currency: Currency.INR },
    isListed,
  });

const createAccountFixture = (balance = INITIAL_BALANCE): CreditAccount =>
  CreditAccount.create({
    id: 'acc-1',
    userId: 'user-1',
    balance,
  });

describe('Batch 14: Credit catalog and dynamic deduction', () => {
  const createDeps = (policyOverrides: Partial<MonetizationPolicyDto> = {}, balance = INITIAL_BALANCE) => {
    const monetizationFacade: jest.Mocked<IMonetizationSettingsFacade> = {
      getMonetizationPolicy: jest.fn().mockResolvedValue(createMonetizationPolicy(policyOverrides)),
    };
    const packRepo = {
      findListed: jest.fn().mockResolvedValue([createPackFixture(true)]),
      findAll: jest.fn().mockResolvedValue([createPackFixture(true), createPackFixture(false)]),
    } as unknown as jest.Mocked<ICreditPackRepository>;
    const account = createAccountFixture(balance);
    const accountRepo = {
      findByUserId: jest.fn().mockResolvedValue(account),
      getOrCreate: jest.fn().mockResolvedValue(account),
      update: jest.fn().mockImplementation(async (acc: CreditAccount) => acc),
    } as unknown as jest.Mocked<ICreditAccountRepository>;
    const txRepo = {
      create: jest.fn().mockImplementation(async (tx: BillingTransaction) => tx),
    } as unknown as jest.Mocked<IBillingTransactionRepository>;
    const getBalanceUseCase: jest.Mocked<IGetUserCreditBalanceUseCase> = {
      execute: jest.fn().mockResolvedValue({
        accountId: account.id,
        userId: account.userId,
        balance,
        lifetimePurchased: balance,
        lifetimeUsed: ZERO_USAGE,
      }),
    };

    const deductUseCase = new DeductPriorityCreditUseCase(accountRepo, txRepo, monetizationFacade);
    const hasEnoughCreditsUseCase = new HasEnoughPriorityCreditsUseCase(accountRepo, monetizationFacade);

    return {
      monetizationFacade,
      packRepo,
      accountRepo,
      txRepo,
      getBalanceUseCase,
      getCreditPacks: new GetCreditPacksUseCase(packRepo, monetizationFacade),
      deductUseCase,
      hasEnoughCreditsUseCase,
      creditFacade: new BillingPriorityCreditFacade(deductUseCase, hasEnoughCreditsUseCase, getBalanceUseCase),
    };
  };

  it('hides user credit catalog when priorityCreditsEnabled is false while retaining admin catalog', async () => {
    const deps = createDeps({ priorityCreditsEnabled: false });

    await expect(deps.getCreditPacks.execute(false)).resolves.toEqual([]);
    expect(deps.packRepo.findListed).not.toHaveBeenCalled();

    const adminCatalog = await deps.getCreditPacks.execute(true);
    expect(adminCatalog).toHaveLength(2);
    expect(deps.packRepo.findAll).toHaveBeenCalledTimes(1);
  });

  it('deducts dynamic priorityIntroCreditCost and records debit history even when purchasing is disabled', async () => {
    const deps = createDeps({
      priorityCreditsEnabled: true,
      allowCreditPurchases: false,
      priorityIntroCreditCost: DYNAMIC_INTRO_COST,
    });

    await expect(deps.creditFacade.hasEnoughCredits('user-1')).resolves.toBe(true);
    await expect(deps.creditFacade.hasEnoughCredits('user-1', EXPLICIT_OVERRIDE_AMOUNT)).resolves.toBe(true);

    await deps.creditFacade.deductPriorityCredit('user-1', PRIORITY_INTRO_REASON, 'intro-1');

    expect(deps.accountRepo.update).toHaveBeenCalledTimes(1);
    const updatedAccount = deps.accountRepo.update.mock.calls[FIRST_CALL_INDEX][FIRST_CALL_INDEX];
    expect(updatedAccount.balance).toBe(INITIAL_BALANCE - DYNAMIC_INTRO_COST);

    expect(deps.txRepo.create).toHaveBeenCalledTimes(1);
    const createdTx = deps.txRepo.create.mock.calls[FIRST_CALL_INDEX][FIRST_CALL_INDEX];
    expect(createdTx.creditsDelta).toBe(-DYNAMIC_INTRO_COST);
  });

  it('blocks credit deduction and default affordability when priorityCreditsEnabled is false or balance is insufficient', async () => {
    const disabledDeps = createDeps({ priorityCreditsEnabled: false, priorityIntroCreditCost: DYNAMIC_INTRO_COST });
    await expect(disabledDeps.creditFacade.hasEnoughCredits('user-1')).resolves.toBe(false);
    await expect(disabledDeps.creditFacade.deductPriorityCredit('user-1')).rejects.toThrow(
      BILLING_ERROR_MESSAGES.KILL_SWITCH_CREDIT_CONSUMPTION_DISABLED,
    );
    expect(disabledDeps.txRepo.create).not.toHaveBeenCalled();

    const lowBalanceDeps = createDeps({ priorityIntroCreditCost: DYNAMIC_INTRO_COST }, LOW_BALANCE);
    await expect(lowBalanceDeps.creditFacade.hasEnoughCredits('user-1')).resolves.toBe(false);
    await expect(lowBalanceDeps.creditFacade.deductPriorityCredit('user-1')).rejects.toThrow(
      BILLING_ERROR_MESSAGES.INSUFFICIENT_CREDITS,
    );
    expect(lowBalanceDeps.txRepo.create).not.toHaveBeenCalled();
  });
});
