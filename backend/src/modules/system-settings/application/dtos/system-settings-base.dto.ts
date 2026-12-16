import {
  IsInt,
  Min,
  Validate,
  ValidateIf,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../../domain/constants/system-settings-error-messages.constant';
import { SYSTEM_SETTINGS_BOUNDS } from '../../domain/constants/system-settings.constants';

@ValidatorConstraint({ name: 'matchingRevisionTokens', async: false })
class MatchingRevisionTokensConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    const dto = args.object as BaseVersionedSettingsDto;
    if (dto.expectedRevision === undefined || dto.expectedVersion === undefined) {
      return true;
    }
    return dto.expectedRevision === dto.expectedVersion;
  }

  defaultMessage(): string {
    return SYSTEM_SETTINGS_ERROR_MESSAGES.CONFLICTING_REVISION_TOKENS;
  }
}

export class BaseVersionedSettingsDto {
  @ValidateIf(
    (dto: BaseVersionedSettingsDto) => dto.expectedRevision !== undefined || dto.expectedVersion === undefined,
  )
  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.REVISION_MIN)
  @Validate(MatchingRevisionTokensConstraint)
  expectedRevision?: number;

  @ValidateIf((dto: BaseVersionedSettingsDto) => dto.expectedVersion !== undefined)
  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.REVISION_MIN)
  expectedVersion?: number;

  /** Resolves a single expected revision from `expectedRevision` and/or legacy `expectedVersion`. */
  public static resolveExpectedRevision(
    dto: Pick<BaseVersionedSettingsDto, 'expectedRevision' | 'expectedVersion'>,
  ): number {
    if (
      dto.expectedRevision !== undefined &&
      dto.expectedVersion !== undefined &&
      dto.expectedRevision !== dto.expectedVersion
    ) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.CONFLICTING_REVISION_TOKENS,
      );
    }

    const resolved = dto.expectedRevision ?? dto.expectedVersion;
    if (resolved === undefined) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.MISSING_REVISION_TOKEN);
    }

    return resolved;
  }
}
