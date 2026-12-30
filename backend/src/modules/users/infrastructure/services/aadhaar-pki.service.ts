import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Document as XmlDocument } from '@xmldom/xmldom';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { SignedXml } from 'xml-crypto';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage, normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { AADHAAR_PKI_CONFIG_DEFAULTS } from '../../../../shared/infrastructure/constants/aadhaar-pki-config.constant';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { IPkiResult, IPkiVerificationService } from '../../domain/interfaces/kyc-service.interface';
import {
  extractAadhaarDemographicData,
  extractXmlFromAadhaarZip,
  isCertificateWithinValidityWindow,
  isTrustedAadhaarCertificate,
  parseAadhaarXmlDocument,
  resolveImplicitC14nTransforms,
} from '../helpers/aadhaar-xml-pki.helper';

@Injectable()
export class AadhaarPkiService implements IPkiVerificationService, OnModuleInit {
  private readonly _logger = new Logger(AadhaarPkiService.name);
  private _trustedCerts: crypto.X509Certificate[] = [];

  onModuleInit(): void {
    this._loadTrustedCertificates();
  }

  verifyAadhaarXml(zipBuffer: Buffer, shareCode: string): Promise<IPkiResult> {
    try {
      const xmlString = extractXmlFromAadhaarZip(zipBuffer, shareCode);
      const doc = parseAadhaarXmlDocument(xmlString);
      this._verifyXmlSignature(doc, xmlString);
      return Promise.resolve(extractAadhaarDemographicData(doc));
    } catch (error: unknown) {
      if (error instanceof DomainException) throw error;

      const { message, stack } = normalizeError(error);
      this._logger.error(`Aadhaar XML processing failure: ${message}`, stack);
      throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.FAILED_TO_PROCESS_EKYC);
    }
  }

  private _loadTrustedCertificates(): void {
    this._trustedCerts = [];
    const certDir = EnvConfig.services.aadhaarCertDir;
    this._loadDirectoryCertificates(certDir);

    if (this._trustedCerts.length === 0) {
      this._loadFallbackCertificate(EnvConfig.services.aadhaarRootCertPath);
    }

    if (this._trustedCerts.length === 0) {
      this._logger.error(`No valid UIDAI trust certificates found in ${certDir}.`);
      return;
    }

    this._logger.log(`UIDAI trust store initialized with ${this._trustedCerts.length} certificate(s).`);
  }

  private _loadDirectoryCertificates(certDir: string): void {
    if (!fs.existsSync(certDir) || !fs.statSync(certDir).isDirectory()) {
      return;
    }

    const allowedExtensions: readonly string[] = AADHAAR_PKI_CONFIG_DEFAULTS.ALLOWED_CERT_EXTENSIONS;
    const entries = fs.readdirSync(certDir).sort();

    for (const entry of entries) {
      const filePath = path.join(certDir, entry);
      if (!fs.statSync(filePath).isFile() || !allowedExtensions.includes(path.extname(entry).toLowerCase())) {
        continue;
      }

      const parsedCert = this._parseCertificateFile(filePath);
      if (parsedCert) {
        this._trustedCerts.push(parsedCert);
        this._logger.log(`Loaded UIDAI trust cert [${entry}] (CA=${parsedCert.ca}, validTo=${parsedCert.validTo}).`);
      }
    }
  }

  private _loadFallbackCertificate(fallbackPath: string): void {
    if (!fs.existsSync(fallbackPath) || !fs.statSync(fallbackPath).isFile()) {
      return;
    }

    const parsedFallback = this._parseCertificateFile(fallbackPath);
    if (parsedFallback) {
      this._trustedCerts.push(parsedFallback);
      this._logger.log(`Loaded fallback UIDAI trust cert [${path.basename(fallbackPath)}] (CA=${parsedFallback.ca}).`);
    }
  }

  private _parseCertificateFile(filePath: string): crypto.X509Certificate | null {
    try {
      return new crypto.X509Certificate(fs.readFileSync(filePath));
    } catch (error: unknown) {
      this._logger.warn(`Skipping invalid UIDAI certificate file [${filePath}]: ${getErrorMessage(error)}`);
      return null;
    }
  }

  private _verifyXmlSignature(doc: XmlDocument, xmlString: string): void {
    const signature =
      doc.getElementsByTagNameNS('http://www.w3.org/2000/09/xmldsig#', 'Signature')[0] ||
      doc.getElementsByTagName('ds:Signature')[0] ||
      doc.getElementsByTagName('Signature')[0];

    if (!signature) {
      throw new DomainException(ErrorCode.KYC_DOCUMENT_INVALID, USER_ERROR_MESSAGES.DIGITAL_SIGNATURE_MISSING);
    }

    const signingKeyPem = this._resolveSigningKey(doc);
    const implicitTransforms = resolveImplicitC14nTransforms(signature);
    const sig = new SignedXml({ publicCert: signingKeyPem, implicitTransforms });
    sig.loadSignature(signature as unknown as Node);

    if (sig.checkSignature(xmlString)) {
      return;
    }

    const refErrors = sig
      .getReferences()
      .map((ref) => ref.validationError?.message)
      .filter((msg): msg is string => Boolean(msg))
      .join('; ');
    this._logger.warn(
      `Digital signature cryptographic verification failed on Aadhaar XML.${refErrors ? ` Details: ${refErrors}` : ''}`,
    );
    throw new DomainException(ErrorCode.AADHAAR_VERIFICATION_FAILED, USER_ERROR_MESSAGES.SIGNATURE_VERIFICATION_FAILED);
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
      isTrustedAadhaarCertificate(embeddedCert, trustedCert, now),
    );
    if (!isTrusted) {
      this._logger.warn('Aadhaar XML embedded certificate is not trusted by any configured UIDAI trust anchor.');
      throw new DomainException(ErrorCode.AADHAAR_VERIFICATION_FAILED, USER_ERROR_MESSAGES.CERTIFICATE_UNTRUSTED);
    }

    if (!isCertificateWithinValidityWindow(embeddedCert, now)) {
      throw new DomainException(
        ErrorCode.AADHAAR_VERIFICATION_FAILED,
        USER_ERROR_MESSAGES.CERTIFICATE_EXPIRED_OR_NOT_YET_VALID,
      );
    }

    return embeddedPem;
  }
}
