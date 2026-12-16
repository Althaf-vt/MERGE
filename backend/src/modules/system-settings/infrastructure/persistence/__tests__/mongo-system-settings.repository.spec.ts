import { Model } from 'mongoose';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import {
  DEFAULT_NOTIFICATION_TEMPLATE_COPY,
  DEFAULT_SYSTEM_SETTINGS,
  SYSTEM_SETTINGS_KEY,
} from '../../../domain/constants/system-settings.constants';
import { SettingsSection } from '../../../domain/enums/system-settings.enums';
import { MongoSystemSettingsRepository } from '../mongo-system-settings.repository';
import { SystemSettingsDocument, SystemSettingsPersistenceRecord } from '../system-settings.schema';

describe('MongoSystemSettingsRepository', () => {
  const createLegacyDoc = (): SystemSettingsPersistenceRecord => ({
    _id: '507f1f77bcf86cd799439011',
    settingsKey: SYSTEM_SETTINGS_KEY,
    version: 5,
    general: { ...DEFAULT_SYSTEM_SETTINGS.general },
    notifications: {
      ...DEFAULT_SYSTEM_SETTINGS.notifications,
      templates: { ...DEFAULT_NOTIFICATION_TEMPLATE_COPY },
    },
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-05T00:00:00.000Z'),
  });

  const buildModelMock = (initialDoc: SystemSettingsPersistenceRecord) => {
    let store: SystemSettingsPersistenceRecord | null = { ...initialDoc };

    const wrapLeanExec = <T>(resolver: () => T) => ({
      lean: () => ({
        exec: () => Promise.resolve(resolver()),
      }),
    });

    const matchesFilter = (doc: SystemSettingsPersistenceRecord | null, filter: Record<string, unknown>): boolean => {
      if (!doc || doc.settingsKey !== filter.settingsKey) {
        return false;
      }
      if (filter.revision && typeof filter.revision === 'object' && '$exists' in filter.revision) {
        const exists = (filter.revision as { $exists: boolean }).$exists;
        if (exists !== (doc.revision !== undefined)) {
          return false;
        }
      } else if (filter.revision !== undefined && doc.revision !== filter.revision) {
        return false;
      }
      if (filter.version !== undefined && doc.version !== filter.version) {
        return false;
      }
      return true;
    };

    const applyUpdate = (update: Record<string, unknown>): SystemSettingsPersistenceRecord => {
      const setObj = (update.$set as Record<string, unknown> | undefined) ?? {};
      const incObj = (update.$inc as Record<string, number> | undefined) ?? {};
      const current = store as SystemSettingsPersistenceRecord;
      store = {
        ...current,
        ...setObj,
        ...(incObj.revision !== undefined ? { revision: (current.revision ?? 0) + incObj.revision } : {}),
      };
      return { ...store };
    };

    const model = {
      findOne: jest.fn((filter: Record<string, unknown>) =>
        wrapLeanExec(() => (matchesFilter(store, filter) ? { ...(store as SystemSettingsPersistenceRecord) } : null)),
      ),
      findOneAndUpdate: jest.fn((filter: Record<string, unknown>, update: Record<string, unknown>) =>
        wrapLeanExec(() => (matchesFilter(store, filter) ? applyUpdate(update) : null)),
      ),
      collection: {
        findOneAndUpdate: jest.fn((filter: Record<string, unknown>, update: Record<string, unknown>) =>
          Promise.resolve(matchesFilter(store, filter) ? applyUpdate(update) : null),
        ),
      },
    };

    return {
      model: model as unknown as Model<SystemSettingsDocument>,
      getStore: () => store,
    };
  };

  it('migrates a legacy document atomically on first write including non-notifications sections', async () => {
    const { model, getStore } = buildModelMock(createLegacyDoc());
    const repository = new MongoSystemSettingsRepository(model);

    const updated = await repository.updateSectionWithRevisionCheck(
      5,
      '1.0.5',
      {
        section: SettingsSection.GENERAL,
        data: { ...DEFAULT_SYSTEM_SETTINGS.general, platformName: 'MERGE Migrated' },
      },
      'admin-1',
    );

    expect(updated.revision).toBe(6);
    expect(updated.version).toBe('1.0.5');
    expect(updated.general.platformName).toBe('MERGE Migrated');
    expect(Array.isArray(getStore()?.notifications?.templates)).toBe(true);
    expect(getStore()?.revision).toBe(6);
  });

  it('allows only one winner when two competing updates race on the same revision', async () => {
    const { model } = buildModelMock({
      ...createLegacyDoc(),
      revision: 5,
      version: '1.0.4',
      notifications: { ...DEFAULT_SYSTEM_SETTINGS.notifications },
    });
    const repository = new MongoSystemSettingsRepository(model);

    const results = await Promise.allSettled([
      repository.updateSectionWithRevisionCheck(
        5,
        '1.0.5',
        { section: SettingsSection.GENERAL, data: { ...DEFAULT_SYSTEM_SETTINGS.general, platformName: 'Winner' } },
        'admin-a',
      ),
      repository.updateSectionWithRevisionCheck(
        5,
        '1.0.5',
        { section: SettingsSection.GENERAL, data: { ...DEFAULT_SYSTEM_SETTINGS.general, platformName: 'Loser' } },
        'admin-b',
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(DomainException);
    expect((rejected[0].reason as DomainException).code).toBe(ErrorCode.CONFLICT);
  });

  it('rejects stale expectedRevision against an unmigrated legacy document', async () => {
    const { model } = buildModelMock(createLegacyDoc());
    const repository = new MongoSystemSettingsRepository(model);

    await expect(
      repository.updateSectionWithRevisionCheck(
        1,
        '1.0.1',
        { section: SettingsSection.GENERAL, data: { ...DEFAULT_SYSTEM_SETTINGS.general, platformName: 'Stale' } },
        'admin-stale',
      ),
    ).rejects.toThrow(DomainException);
  });
});
