import { AwsErrorShape } from './interfaces/aws-s3-error.interface';

export function isAwsErrorWithStatusOrName(error: unknown, name: string, statusCode: number): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const candidate = error as AwsErrorShape;
  return candidate.name === name || candidate.$metadata?.httpStatusCode === statusCode;
}
