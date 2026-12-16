import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CORE_NOTIFICATION_TEMPLATE_METADATA, SYSTEM_SETTINGS_BOUNDS } from '../../constants/system-settings.constants';
import { NotificationTemplateRecord } from '../../interfaces/system-settings.types';
import { NotificationTemplateVO } from '../notification-template.vo';

describe('NotificationTemplateVO', () => {
  const baseRecord: NotificationTemplateRecord = {
    id: 'tmpl-custom-1',
    key: 'Welcome_Bonus_2026',
    name: '  Welcome Bonus  ',
    description: '  Sent after onboarding completion.  ',
    subject: '  Welcome to MERGE!  ',
    body: '  Explore your curated matches today.  ',
    isCore: false,
    isEnabled: true,
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
  };

  describe('legacy copy validation', () => {
    it('trims subject and body and compares copy equality', () => {
      const a = new NotificationTemplateVO({ subject: ' Hello ', body: ' World ' }, 'lumenMatchAlert');
      const b = new NotificationTemplateVO({ subject: 'Hello', body: 'World' }, 'lumenMatchAlert');

      expect(a.toJSON()).toEqual({ subject: 'Hello', body: 'World' });
      expect(a.toRecord()).toBeNull();
      expect(a.equals(b)).toBe(true);
    });
  });

  describe('normalizeKey', () => {
    it('lowercases custom keys and trims whitespace', () => {
      expect(NotificationTemplateVO.normalizeKey('  Welcome_Bonus_2026  ')).toBe('welcome_bonus_2026');
    });

    it('preserves exact case for core keys when isCore is true', () => {
      for (const core of CORE_NOTIFICATION_TEMPLATE_METADATA) {
        expect(NotificationTemplateVO.normalizeKey(` ${core.key} `, true)).toBe(core.key);
      }
    });

    it.each([
      '',
      '   ',
      '_leading',
      'trailing_',
      'double__underscore',
      'has-hyphen',
      'has space',
      'a'.repeat(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_KEY_MAX_LENGTH + 1),
    ])('rejects invalid key %p', (invalidKey) => {
      expect(() => NotificationTemplateVO.normalizeKey(invalidKey)).toThrow(DomainException);
    });
  });

  describe('fromRecord and bounds', () => {
    it('normalizes and serializes a valid custom template record', () => {
      const vo = NotificationTemplateVO.fromRecord(baseRecord);

      expect(vo.toRecord()).toEqual({
        id: 'tmpl-custom-1',
        key: 'welcome_bonus_2026',
        name: 'Welcome Bonus',
        description: 'Sent after onboarding completion.',
        subject: 'Welcome to MERGE!',
        body: 'Explore your curated matches today.',
        isCore: false,
        isEnabled: true,
        createdAt: '2026-12-16T00:00:00.000Z',
        updatedAt: '2026-12-16T00:00:00.000Z',
      });
    });

    it('allows empty description and rejects out-of-bounds text fields', () => {
      const emptyDesc = NotificationTemplateVO.fromRecord({ ...baseRecord, description: '   ' });
      expect(emptyDesc.toRecord()?.description).toBe('');

      expect(() => NotificationTemplateVO.fromRecord({ ...baseRecord, name: '   ' })).toThrow(DomainException);
      expect(() =>
        NotificationTemplateVO.fromRecord({
          ...baseRecord,
          name: 'a'.repeat(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_NAME_MAX_LENGTH + 1),
        }),
      ).toThrow(DomainException);
      expect(() =>
        NotificationTemplateVO.fromRecord({
          ...baseRecord,
          description: 'a'.repeat(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_DESC_MAX_LENGTH + 1),
        }),
      ).toThrow(DomainException);
      expect(() =>
        NotificationTemplateVO.fromRecord({
          ...baseRecord,
          subject: 'a'.repeat(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH + 1),
        }),
      ).toThrow(DomainException);
      expect(() =>
        NotificationTemplateVO.fromRecord({
          ...baseRecord,
          body: 'a'.repeat(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH + 1),
        }),
      ).toThrow(DomainException);
    });

    it('validates flag types, id, and timestamps', () => {
      expect(() =>
        NotificationTemplateVO.fromRecord({ ...baseRecord, isEnabled: 'true' as unknown as boolean }),
      ).toThrow(DomainException);
      expect(() => NotificationTemplateVO.fromRecord({ ...baseRecord, isCore: 1 as unknown as boolean })).toThrow(
        DomainException,
      );
      expect(() => NotificationTemplateVO.fromRecord({ ...baseRecord, id: '   ' })).toThrow(DomainException);
      expect(() => NotificationTemplateVO.fromRecord({ ...baseRecord, createdAt: 'not-a-date' })).toThrow(
        DomainException,
      );
    });

    it('compares record VOs by all record fields', () => {
      const a = NotificationTemplateVO.fromRecord(baseRecord);
      const b = NotificationTemplateVO.fromRecord({ ...baseRecord });
      const c = NotificationTemplateVO.fromRecord({ ...baseRecord, isEnabled: false });

      expect(a.equals(b)).toBe(true);
      expect(a.equals(c)).toBe(false);
    });
  });
});
