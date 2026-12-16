import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CORE_NOTIFICATION_TEMPLATE_METADATA, SYSTEM_SETTINGS_BOUNDS } from '../../constants/system-settings.constants';
import {
  NotificationTemplateCatalogEntryInput,
  NotificationTemplateRecord,
} from '../../interfaces/system-settings.types';
import { NotificationTemplateCatalogVO } from '../notification-template-catalog.vo';

describe('NotificationTemplateCatalogVO', () => {
  const initialTimestamp = '2026-12-01T00:00:00.000Z';
  const nextNow = new Date('2026-12-16T12:00:00.000Z');

  const buildCoreCatalog = (): NotificationTemplateRecord[] =>
    CORE_NOTIFICATION_TEMPLATE_METADATA.map((meta) => ({
      id: meta.id,
      key: meta.key,
      name: meta.name,
      description: meta.description,
      subject: `${meta.name} subject`,
      body: `${meta.name} body`,
      isCore: true,
      isEnabled: true,
      createdAt: initialTimestamp,
      updatedAt: initialTimestamp,
    }));

  const toEditableCatalog = (records: readonly NotificationTemplateRecord[]): NotificationTemplateCatalogEntryInput[] =>
    records.map(({ id, key, name, description, subject, body, isCore, isEnabled }) => ({
      id,
      key,
      name,
      description,
      subject,
      body,
      isCore,
      isEnabled,
    }));

  it('creates a custom template with server-assigned id/timestamps and classifies as minor bump', () => {
    const prior = buildCoreCatalog();
    const submitted: NotificationTemplateCatalogEntryInput[] = [
      ...toEditableCatalog(prior),
      {
        key: 'Welcome_Alert',
        name: 'Welcome Alert',
        description: 'Sent on signup.',
        subject: 'Welcome!',
        body: 'Glad you are here.',
        isEnabled: true,
      },
    ];

    const result = NotificationTemplateCatalogVO.reconcile(prior, submitted, nextNow);

    expect(result.bumpType).toBe('minor');
    expect(result.templates).toHaveLength(prior.length + 1);
    const created = result.templates[result.templates.length - 1];
    expect(created.id).toBeTruthy();
    expect(created.key).toBe('welcome_alert');
    expect(created.isCore).toBe(false);
    expect(created.createdAt).toBe(nextNow.toISOString());
    expect(created.updatedAt).toBe(nextNow.toISOString());
    expect(result.templates[0].updatedAt).toBe(initialTimestamp);
  });

  it('updates updatedAt only for edited or toggled records and classifies as patch bump', () => {
    const prior = buildCoreCatalog();
    const submitted = toEditableCatalog(prior);
    submitted[0] = { ...submitted[0], subject: 'Updated Match Subject' };
    submitted[1] = { ...submitted[1], isEnabled: false };

    const result = NotificationTemplateCatalogVO.reconcile(prior, submitted, nextNow);

    expect(result.bumpType).toBe('patch');
    expect(result.templates[0].createdAt).toBe(initialTimestamp);
    expect(result.templates[0].updatedAt).toBe(nextNow.toISOString());
    expect(result.templates[1].updatedAt).toBe(nextNow.toISOString());
    expect(result.templates[2].updatedAt).toBe(initialTimestamp);
  });

  it('classifies custom deletion and mixed structural/copy edits as a single minor bump', () => {
    const custom: NotificationTemplateRecord = {
      id: 'custom-1',
      key: 'promo_notice',
      name: 'Promo',
      description: '',
      subject: 'Promo Subject',
      body: 'Promo Body',
      isCore: false,
      isEnabled: true,
      createdAt: initialTimestamp,
      updatedAt: initialTimestamp,
    };
    const prior = [...buildCoreCatalog(), custom];
    const submitted = toEditableCatalog(prior.slice(0, CORE_NOTIFICATION_TEMPLATE_METADATA.length));
    submitted[0] = { ...submitted[0], body: 'Edited core body in same save' };

    const result = NotificationTemplateCatalogVO.reconcile(prior, submitted, nextNow);

    expect(result.bumpType).toBe('minor');
    expect(result.templates).toHaveLength(CORE_NOTIFICATION_TEMPLATE_METADATA.length);
    expect(result.templates[0].updatedAt).toBe(nextNow.toISOString());
  });

  it('rejects core omission, core key mutation, and isCore flag tampering', () => {
    const prior = buildCoreCatalog();

    const omitted = toEditableCatalog(prior).slice(1);
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, omitted, nextNow)).toThrow(DomainException);

    const renamedCore = toEditableCatalog(prior);
    renamedCore[0] = { ...renamedCore[0], key: 'renamed_core' };
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, renamedCore, nextNow)).toThrow(DomainException);

    const tamperedCoreFlag = toEditableCatalog(prior);
    tamperedCoreFlag[0] = { ...tamperedCoreFlag[0], isCore: false };
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, tamperedCoreFlag, nextNow)).toThrow(DomainException);

    const createWithCoreFlag: NotificationTemplateCatalogEntryInput[] = [
      ...toEditableCatalog(prior),
      {
        key: 'sneaky_core',
        name: 'Sneaky',
        description: '',
        subject: 'Sub',
        body: 'Body',
        isEnabled: true,
        isCore: true,
      },
    ];
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, createWithCoreFlag, nextNow)).toThrow(DomainException);
  });

  it('rejects unknown IDs, duplicate IDs, and case-insensitive duplicate keys', () => {
    const prior = buildCoreCatalog();

    const unknownId: NotificationTemplateCatalogEntryInput[] = [
      ...toEditableCatalog(prior),
      {
        id: 'non-existent-id',
        key: 'custom_x',
        name: 'Custom X',
        description: '',
        subject: 'Sub',
        body: 'Body',
        isEnabled: true,
      },
    ];
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, unknownId, nextNow)).toThrow(DomainException);

    const duplicateId = [...toEditableCatalog(prior), toEditableCatalog(prior)[0]];
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, duplicateId, nextNow)).toThrow(DomainException);

    const coreKeyCollision: NotificationTemplateCatalogEntryInput[] = [
      ...toEditableCatalog(prior),
      {
        key: 'LUMENMATCHALERT',
        name: 'Collision',
        description: '',
        subject: 'Sub',
        body: 'Body',
        isEnabled: true,
      },
    ];
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, coreKeyCollision, nextNow)).toThrow(DomainException);
  });

  it('enforces the custom template cap of 25', () => {
    const prior = buildCoreCatalog();
    const buildCustom = (index: number): NotificationTemplateCatalogEntryInput => ({
      key: `custom_key_${index}`,
      name: `Custom ${index}`,
      description: '',
      subject: `Sub ${index}`,
      body: `Body ${index}`,
      isEnabled: true,
    });

    const atCap = [
      ...toEditableCatalog(prior),
      ...Array.from({ length: SYSTEM_SETTINGS_BOUNDS.MAX_CUSTOM_TEMPLATES }, (_, idx) => buildCustom(idx)),
    ];
    expect(NotificationTemplateCatalogVO.reconcile(prior, atCap, nextNow).templates).toHaveLength(
      prior.length + SYSTEM_SETTINGS_BOUNDS.MAX_CUSTOM_TEMPLATES,
    );

    const overCap = [...atCap, buildCustom(SYSTEM_SETTINGS_BOUNDS.MAX_CUSTOM_TEMPLATES)];
    expect(() => NotificationTemplateCatalogVO.reconcile(prior, overCap, nextNow)).toThrow(DomainException);
  });
});
