import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { SHARED_ERROR_MESSAGES } from '../../domain/constants/shared-error-messages.constant';
import { HTTP_URL_ALLOWED_PROTOCOLS } from '../../domain/constants/shared-validation.constant';

@ValidatorConstraint({ name: 'isOptionalHttpUrl', async: false })
export class IsOptionalHttpUrlConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string') {
      return false;
    }

    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return true;
    }

    try {
      const parsed = new URL(trimmed);
      return HTTP_URL_ALLOWED_PROTOCOLS.includes(parsed.protocol);
    } catch {
      return false;
    }
  }

  defaultMessage(args: ValidationArguments): string {
    return SHARED_ERROR_MESSAGES.INVALID_HTTP_URL(args.property);
  }
}

export function IsOptionalHttpUrl(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsOptionalHttpUrlConstraint,
    });
  };
}
