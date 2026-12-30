import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { IPkiResult, IPkiVerificationService } from '../../domain/interfaces/kyc-service.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage, normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import AdmZip from 'adm-zip';
import { DOMParser, Document as XmlDocument, Element as XmlElement } from '@xmldom/xmldom';
import { SignedXml } from 'xml-crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { AADHAAR_PKI_CONFIG_DEFAULTS } from '../../../../shared/infrastructure/constants/aadhaar-pki-config.constant';

@Injectable()
export class AadhaarPkiService implements IPkiVerificationService, OnModuleInit {
  private readonly _logger = new Logger(AadhaarPkiService.name);
  private _trustedCerts: crypto.X509Certificate[] = [];

  onModuleInit(): void {
    this._loadTrustedCertificates();
  }

  private _loadTrustedCertificates(): void {
    this._trustedCerts = [];
    const certDir = EnvConfig.services.aadhaarCertDir;

    if (fs.existsSync(certDir) && fs.statSync(certDir).isDirectory()) {
      const allowedExtensions: readonly string[] = AADHAAR_PKI_CONFIG_DEFAULTS.ALLOWED_CERT_EXTENSIONS;
      const entries = fs.readdirSync(certDir).sort();

      for (const entry of entries) {
        const filePath = path.join(certDir, entry);
        if (!fs.statSync(filePath).isFile()) {
          continue;
        }
        if (!allowedExtensions.includes(path.extname(entry).toLowerCase())) {
          continue;
        }

        const parsedCert = this._parseCertificateFile(filePath);
        if (parsedCert) {
          this._trustedCerts.push(parsedCert);
          this._logger.log(`Loaded UIDAI trust cert [${entry}] (CA=${parsedCert.ca}, validTo=${parsedCert.validTo}).`);
        }
      }
    }

    if (this._trustedCerts.length === 0) {
      const fallbackPath = EnvConfig.services.aadhaarRootCertPath;
      if (fs.existsSync(fallbackPath) && fs.statSync(fallbackPath).isFile()) {
        const parsedFallback = this._parseCertificateFile(fallbackPath);
        if (parsedFallback) {
          this._trustedCerts.push(parsedFallback);
          this._logger.log(
            `Loaded fallback UIDAI trust cert [${path.basename(fallbackPath)}] (CA=${parsedFallback.ca}).`,
          );
        }
      }
    }

    if (this._trustedCerts.length === 0) {
      this._logger.error(`No valid UIDAI trust certificates found in ${certDir}.`);
      return;
    }

    this._logger.log(`UIDAI trust store initialized with ${this._trustedCerts.length} certificate(s).`);
  }

  private _parseCertificateFile(filePath: string): crypto.X509Certificate | null {
    try {
      const rawCert = fs.readFileSync(filePath);
      return new crypto.X509Certificate(rawCert);
    } catch (error: unknown) {
      this._logger.warn(`Skipping invalid UIDAI certificate file [${filePath}]: ${getErrorMessage(error)}`);
      return null;
    }
  }

  private _parseAadhaarDate(dobStr: string): Date {
    if (!dobStr) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.DOB_ATTRIBUTE_MISSING);
    }

    const trimmed = dobStr.trim();

    // Handles DD-MM-YYYY or DD/MM/YYYY
    const dmyMatch = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    if (dmyMatch) {
      const [, day, month, year] = dmyMatch.map(Number);
      return this._createValidatedDate(year, month, day, dobStr);
    }

    // Handles YYYY-MM-DD or YYYY/MM/DD
    const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
    if (ymdMatch) {
      const [, year, month, day] = ymdMatch.map(Number);
      return this._createValidatedDate(year, month, day, dobStr);
    }

    // Handles YYYY only format
    if (/^\d{4}$/.test(trimmed)) {
      const year = Number(trimmed);
      return this._createValidatedDate(year, 1, 1, dobStr);
    }

    throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.UNRECOGNIZED_DOB_FORMAT(dobStr));
  }

  private _createValidatedDate(year: number, month: number, day: number, rawInput: string): Date {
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

  private _resolveSigningKey(doc: XmlDocument): string {
    if (this._trustedCerts.length === 0) {
      this._loadTrustedCertificates();
      if (this._trustedCerts.length === 0) {
        throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, USER_ERROR_MESSAGES.ROOT_CERTIFICATE_UNAVAILABLE);
      }
    }

    const x509Node =
      doc.getElementsByTagName('X509Certificate')[0] || doc.getElementsByTagNameNS('*', 'X509Certificate')[0];

    if (!x509Node?.textContent?.trim()) {
      throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.DIGITAL_SIGNATURE_MISSING);
    }

    const rawBase64 = x509Node.textContent.replace(/\s+/g, '');
    const embeddedPem = `-----BEGIN CERTIFICATE-----\n${rawBase64.match(/.{1,64}/g)?.join('\n')}\n-----END CERTIFICATE-----`;

    let embeddedCert: crypto.X509Certificate;
    try {
      embeddedCert = new crypto.X509Certificate(embeddedPem);
    } catch {
      throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.EMBEDDED_CERTIFICATE_MALFORMED);
    }

    const now = Date.now();
    const isTrusted = this._trustedCerts.some((trustedCert) =>
      this._isTrustedCertificate(embeddedCert, trustedCert, now),
    );

    if (!isTrusted) {
      this._logger.warn('Aadhaar XML embedded certificate is not trusted by any configured UIDAI trust anchor.');
      throw new DomainException(ErrorCode.AADHAAR_VERIFICATION_FAILED, USER_ERROR_MESSAGES.CERTIFICATE_UNTRUSTED);
    }

    // Validate embedded certificate validity window
    const validFrom = new Date(embeddedCert.validFrom).getTime();
    const validTo = new Date(embeddedCert.validTo).getTime();

    if (Number.isNaN(validFrom) || Number.isNaN(validTo) || now < validFrom || now > validTo) {
      throw new DomainException(
        ErrorCode.AADHAAR_VERIFICATION_FAILED,
        USER_ERROR_MESSAGES.CERTIFICATE_EXPIRED_OR_NOT_YET_VALID,
      );
    }

    return embeddedPem;
  }

  private _isTrustedCertificate(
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

    if (!trustedCert.ca) {
      return false;
    }

    const trustedValidFrom = new Date(trustedCert.validFrom).getTime();
    const trustedValidTo = new Date(trustedCert.validTo).getTime();
    if (
      Number.isNaN(trustedValidFrom) ||
      Number.isNaN(trustedValidTo) ||
      now < trustedValidFrom ||
      now > trustedValidTo
    ) {
      return false;
    }

    if (!this._isUidaiSubject(embeddedCert)) {
      return false;
    }

    try {
      return embeddedCert.verify(trustedCert.publicKey);
    } catch {
      return false;
    }
  }

  private _isUidaiSubject(cert: crypto.X509Certificate): boolean {
    const allowedOrgs: readonly string[] = AADHAAR_PKI_CONFIG_DEFAULTS.ALLOWED_UIDAI_ORGANIZATIONS;
    const subjectLines = cert.subject.split(/\r?\n/);

    return subjectLines.some((line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('O=')) {
        return false;
      }
      const orgName = trimmed.slice(2).trim().toUpperCase();
      return allowedOrgs.includes(orgName);
    });
  }

  private _resolveImplicitTransforms(signature: XmlElement): string[] {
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

  verifyAadhaarXml(zipBuffer: Buffer, shareCode: string): Promise<IPkiResult> {
    try {
      if (!zipBuffer || zipBuffer.length === 0) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.ZIP_BUFFER_EMPTY_OR_INVALID);
      }

      const cleanShareCode = shareCode?.trim();
      if (!cleanShareCode || !/^\d{4}$/.test(cleanShareCode)) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.VALID_4_DIGIT_SHARE_CODE_REQUIRED);
      }

      // 1. Unzip the password-protected file
      let zip: AdmZip;
      try {
        zip = new AdmZip(zipBuffer);
      } catch {
        throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.FILE_NOT_VALID_ZIP);
      }

      const zipEntries = zip.getEntries();
      const xmlEntry = zipEntries.find((entry) => !entry.isDirectory && entry.entryName.toLowerCase().endsWith('.xml'));

      if (!xmlEntry) {
        throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.NO_VALID_XML_IN_ZIP);
      }

      // 2. Extract raw XML using 4-digit share code
      let xmlBuffer: Buffer;
      try {
        xmlBuffer = xmlEntry.getData(cleanShareCode);
      } catch {
        throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.INVALID_SHARE_CODE_DECRYPT_ZIP);
      }

      if (!xmlBuffer || xmlBuffer.length === 0) {
        throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.INVALID_SHARE_CODE_DECRYPT_XML);
      }

      const xmlString = xmlBuffer.toString('utf-8');

      // 3. Parse XML DOM
      const doc = new DOMParser({
        errorHandler: (level: 'warning' | 'error' | 'fatalError', msg: string) => {
          if (level === 'error' || level === 'fatalError') {
            throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.XML_PARSING_ERROR(msg));
          }
        },
      }).parseFromString(xmlString, 'text/xml');

      // 4. Resolve signing key and verify digital signature
      const signature =
        doc.getElementsByTagNameNS('http://www.w3.org/2000/09/xmldsig#', 'Signature')[0] ||
        doc.getElementsByTagName('ds:Signature')[0] ||
        doc.getElementsByTagName('Signature')[0];

      if (!signature) {
        throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.DIGITAL_SIGNATURE_MISSING);
      }

      const signingKeyPem = this._resolveSigningKey(doc);
      const implicitTransforms = this._resolveImplicitTransforms(signature);
      const sig = new SignedXml({ publicCert: signingKeyPem, implicitTransforms });
      sig.loadSignature(signature as unknown as Node);

      const isValid = sig.checkSignature(xmlString);
      if (!isValid) {
        const refErrors = sig
          .getReferences()
          .map((ref) => ref.validationError?.message)
          .filter((msg): msg is string => Boolean(msg))
          .join('; ');
        this._logger.warn(
          `Digital signature cryptographic verification failed on Aadhaar XML.${refErrors ? ` Details: ${refErrors}` : ''}`,
        );
        throw new DomainException(
          ErrorCode.AADHAAR_VERIFICATION_FAILED,
          USER_ERROR_MESSAGES.SIGNATURE_VERIFICATION_FAILED,
        );
      }

      // 5. Extract verified demographic data from the PoI node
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

      return Promise.resolve({
        legalName: legalName.trim(),
        dateOfBirth: this._parseAadhaarDate(rawDob),
        documentNumber: referenceId.trim(),
      });
    } catch (error: unknown) {
      if (error instanceof DomainException) throw error;

      const { message, stack } = normalizeError(error);
      this._logger.error(`Aadhaar XML processing failure: ${message}`, stack);
      throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.FAILED_TO_PROCESS_EKYC);
    }
  }
}
