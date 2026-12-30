import AdmZip from 'adm-zip';
import { DOMParser, Document as XmlDocument, Element as XmlElement } from '@xmldom/xmldom';
import * as crypto from 'crypto';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { AADHAAR_PKI_CONFIG_DEFAULTS } from '../../../../shared/infrastructure/constants/aadhaar-pki-config.constant';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { IPkiResult } from '../../domain/interfaces/kyc-service.interface';

function createValidatedDate(year: number, month: number, day: number, rawInput: string): Date {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_DOB_COMPONENTS(rawInput));
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_DOB_ROLLOVER(rawInput));
  }

  if (date.getTime() > Date.now()) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.DOB_FUTURE_NOT_ALLOWED);
  }

  return date;
}

export function parseAadhaarDate(dobStr: string): Date {
  if (!dobStr) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.DOB_ATTRIBUTE_MISSING);
  }

  const trimmed = dobStr.trim();

  const dmyMatch = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dmyMatch) {
    const [, day, month, year] = dmyMatch.map(Number);
    return createValidatedDate(year, month, day, dobStr);
  }

  const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (ymdMatch) {
    const [, year, month, day] = ymdMatch.map(Number);
    return createValidatedDate(year, month, day, dobStr);
  }

  if (/^\d{4}$/.test(trimmed)) {
    return createValidatedDate(Number(trimmed), 1, 1, dobStr);
  }

  throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.UNRECOGNIZED_DOB_FORMAT(dobStr));
}

export function isCertificateWithinValidityWindow(cert: crypto.X509Certificate, now: number): boolean {
  const validFrom = new Date(cert.validFrom).getTime();
  const validTo = new Date(cert.validTo).getTime();
  return !Number.isNaN(validFrom) && !Number.isNaN(validTo) && now >= validFrom && now <= validTo;
}

export function isUidaiCertificateSubject(cert: crypto.X509Certificate): boolean {
  const allowedOrgs: readonly string[] = AADHAAR_PKI_CONFIG_DEFAULTS.ALLOWED_UIDAI_ORGANIZATIONS;
  return cert.subject.split(/\r?\n/).some((line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('O=')) {
      return false;
    }
    return allowedOrgs.includes(trimmed.slice(2).trim().toUpperCase());
  });
}

export function isTrustedAadhaarCertificate(
  embeddedCert: crypto.X509Certificate,
  trustedCert: crypto.X509Certificate,
  now: number,
): boolean {
  if (embeddedCert.raw.equals(trustedCert.raw)) {
    return true;
  }

  const embeddedSpki = embeddedCert.publicKey.export({ type: 'spki', format: 'pem' });
  const trustedSpki = trustedCert.publicKey.export({ type: 'spki', format: 'pem' });
  if (embeddedSpki === trustedSpki) {
    return true;
  }

  if (!trustedCert.ca || !isCertificateWithinValidityWindow(trustedCert, now)) {
    return false;
  }

  if (!isUidaiCertificateSubject(embeddedCert)) {
    return false;
  }

  try {
    return embeddedCert.verify(trustedCert.publicKey);
  } catch {
    return false;
  }
}

export function resolveImplicitC14nTransforms(signature: XmlElement): string[] {
  const c14nAlgorithms: readonly string[] = AADHAAR_PKI_CONFIG_DEFAULTS.C14N_TRANSFORMS;
  const transformNodes = signature.getElementsByTagNameNS('*', 'Transform');
  const fallbackNodes = transformNodes.length > 0 ? transformNodes : signature.getElementsByTagName('Transform');

  for (let i = 0; i < fallbackNodes.length; i += 1) {
    const alg = fallbackNodes.item(i)?.getAttribute('Algorithm')?.trim();
    if (alg && c14nAlgorithms.includes(alg)) {
      return [];
    }
  }

  const canonMethodNode =
    signature.getElementsByTagNameNS('*', 'CanonicalizationMethod')[0] ||
    signature.getElementsByTagName('CanonicalizationMethod')[0];
  const canonAlg =
    canonMethodNode?.getAttribute('Algorithm')?.trim() || AADHAAR_PKI_CONFIG_DEFAULTS.DEFAULT_C14N_ALGORITHM;

  return [canonAlg];
}

export function extractXmlFromAadhaarZip(zipBuffer: Buffer, shareCode: string): string {
  if (!zipBuffer || zipBuffer.length === 0) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.ZIP_BUFFER_EMPTY_OR_INVALID);
  }

  const cleanShareCode = shareCode?.trim();
  if (!cleanShareCode || !/^\d{4}$/.test(cleanShareCode)) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.VALID_4_DIGIT_SHARE_CODE_REQUIRED);
  }

  let zip: AdmZip;
  try {
    zip = new AdmZip(zipBuffer);
  } catch {
    throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.FILE_NOT_VALID_ZIP);
  }

  const xmlEntry = zip
    .getEntries()
    .find((entry) => !entry.isDirectory && entry.entryName.toLowerCase().endsWith('.xml'));
  if (!xmlEntry) {
    throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.NO_VALID_XML_IN_ZIP);
  }

  let xmlBuffer: Buffer;
  try {
    xmlBuffer = xmlEntry.getData(cleanShareCode);
  } catch {
    throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.INVALID_SHARE_CODE_DECRYPT_ZIP);
  }

  if (!xmlBuffer || xmlBuffer.length === 0) {
    throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.INVALID_SHARE_CODE_DECRYPT_XML);
  }

  return xmlBuffer.toString('utf-8');
}

export function parseAadhaarXmlDocument(xmlString: string): XmlDocument {
  return new DOMParser({
    errorHandler: (level: 'warning' | 'error' | 'fatalError', msg: string) => {
      if (level === 'error' || level === 'fatalError') {
        throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.XML_PARSING_ERROR(msg));
      }
    },
  }).parseFromString(xmlString, 'text/xml');
}

export function extractAadhaarDemographicData(doc: XmlDocument): IPkiResult {
  const poiNode = doc.getElementsByTagName('Poi')[0] || doc.getElementsByTagNameNS('*', 'Poi')[0];
  const referenceId =
    doc.documentElement?.getAttribute('referenceId') ||
    doc.getElementsByTagName('OfflinePaperlessKyc')[0]?.getAttribute('referenceId');

  if (!poiNode) {
    throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.POI_NODE_MISSING);
  }

  if (!referenceId?.trim()) {
    throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.REFERENCE_ID_MISSING);
  }

  const legalName = poiNode.getAttribute('name');
  const rawDob = poiNode.getAttribute('dob');

  if (!legalName?.trim() || !rawDob?.trim()) {
    throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.NAME_OR_DOB_MISSING);
  }

  return {
    legalName: legalName.trim(),
    dateOfBirth: parseAadhaarDate(rawDob),
    documentNumber: referenceId.trim(),
  };
}
