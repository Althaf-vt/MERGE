import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { SHARED_ERROR_MESSAGES } from '../../domain/constants/shared-error-messages.constant';
import { isHttpUrl } from '../../domain/utils/url.util';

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

    return isHttpUrl(trimmed);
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
