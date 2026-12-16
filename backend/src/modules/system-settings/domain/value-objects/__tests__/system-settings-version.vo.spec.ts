import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { SystemSettingsVersionVO } from '../system-settings-version.vo';

describe('SystemSettingsVersionVO', () => {
  describe('createDefault', () => {
    it('creates the default 1.0.0 version', () => {
      const version = SystemSettingsVersionVO.createDefault();

      expect(version.getValue()).toBe('1.0.0');
      expect(version.toString()).toBe('1.0.0');
      expect(version.major).toBe(1);
      expect(version.minor).toBe(0);
      expect(version.patch).toBe(0);
    });
  });

  describe('fromString', () => {
    it('parses valid strict MAJOR.MINOR.PATCH strings', () => {
      const zero = SystemSettingsVersionVO.fromString('0.0.0');
      const multiDigit = SystemSettingsVersionVO.fromString('12.34.56');
      const maxSafe = SystemSettingsVersionVO.fromString(`${Number.MAX_SAFE_INTEGER}.0.0`);

      expect(zero.getValue()).toBe('0.0.0');
      expect(multiDigit.major).toBe(12);
      expect(multiDigit.minor).toBe(34);
      expect(multiDigit.patch).toBe(56);
      expect(maxSafe.major).toBe(Number.MAX_SAFE_INTEGER);
    });

    it.each([
      '',
      '1',
      '1.0',
      '1.0.0.0',
      'v1.0.0',
      ' 1.0.0',
      '1.0.0 ',
      '01.0.0',
      '1.02.0',
      '1.0.03',
      '-1.0.0',
      '1.-1.0',
      '1.0.0-alpha',
      '1.0.0+build.1',
      'a.b.c',
    ])('rejects invalid version string %p', (raw) => {
      expect(() => SystemSettingsVersionVO.fromString(raw)).toThrow(DomainException);
      try {
        SystemSettingsVersionVO.fromString(raw);
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(DomainException);
        expect((error as DomainException).code).toBe(ErrorCode.VALIDATION_FAILED);
      }
    });

    it('rejects components exceeding Number.MAX_SAFE_INTEGER', () => {
      const unsafe = `${Number.MAX_SAFE_INTEGER + 1}.0.0`;
      expect(() => SystemSettingsVersionVO.fromString(unsafe)).toThrow(DomainException);
    });
  });

  describe('fromLegacyNumeric', () => {
    it('converts positive integer N to 1.0.(N-1)', () => {
      expect(SystemSettingsVersionVO.fromLegacyNumeric(1).getValue()).toBe('1.0.0');
      expect(SystemSettingsVersionVO.fromLegacyNumeric(5).getValue()).toBe('1.0.4');
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1])(
      'rejects invalid legacy numeric version %p',
      (legacy) => {
        expect(() => SystemSettingsVersionVO.fromLegacyNumeric(legacy)).toThrow(DomainException);
      },
    );
  });

  describe('bumpPatch and bumpMinor', () => {
    it('bumps patch without mutating the original instance', () => {
      const initial = SystemSettingsVersionVO.fromString('1.2.4');
      const bumped = initial.bumpPatch();

      expect(initial.getValue()).toBe('1.2.4');
      expect(bumped.getValue()).toBe('1.2.5');
    });

    it('bumps minor and resets patch to zero without mutating the original instance', () => {
      const initial = SystemSettingsVersionVO.fromString('1.2.4');
      const bumped = initial.bumpMinor();

      expect(initial.getValue()).toBe('1.2.4');
      expect(bumped.getValue()).toBe('1.3.0');
    });

    it('rejects patch or minor bumps that exceed Number.MAX_SAFE_INTEGER', () => {
      const maxPatch = SystemSettingsVersionVO.fromString(`1.0.${Number.MAX_SAFE_INTEGER}`);
      const maxMinor = SystemSettingsVersionVO.fromString(`1.${Number.MAX_SAFE_INTEGER}.0`);

      expect(() => maxPatch.bumpPatch()).toThrow(DomainException);
      expect(() => maxMinor.bumpMinor()).toThrow(DomainException);
    });
  });

  describe('equals', () => {
    it('compares versions by semantic components', () => {
      const a = SystemSettingsVersionVO.fromString('1.2.3');
      const b = SystemSettingsVersionVO.fromString('1.2.3');
      const c = SystemSettingsVersionVO.fromString('1.2.4');

      expect(a.equals(b)).toBe(true);
      expect(a.equals(c)).toBe(false);
    });
  });
});
