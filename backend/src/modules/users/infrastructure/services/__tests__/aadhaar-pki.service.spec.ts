git add backend/src/modules/users/infrastructure/services/__tests__/aadhaar-pki.service.spec.ts; git commit -m "fix(users): update relative imports in moved AadhaarPkiService spec"; git push
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import AdmZip from 'adm-zip';
import { SignedXml } from 'xml-crypto';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { USER_ERROR_MESSAGES } from '../../../domain/constants/user-error-messages.constant';
import { AadhaarPkiService } from '../aadhaar-pki.service';

const OID_RSA_SHA256 = Buffer.from([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b]);
const OID_ORG = Buffer.from([0x55, 0x04, 0x0a]);
const OID_CN = Buffer.from([0x55, 0x04, 0x03]);
const OID_BASIC_CONSTRAINTS = Buffer.from([0x55, 0x1d, 0x13]);

function derLen(len: number): Buffer {
  if (len < 128) return Buffer.from([len]);
  const bytes: number[] = [];
  for (let n = len; n > 0; n >>= 8) bytes.unshift(n & 0xff);
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function tlv(tag: number, content: Buffer): Buffer {
  return Buffer.concat([Buffer.from([tag]), derLen(content.length), content]);
}

function seq(...items: Buffer[]): Buffer {
  return tlv(0x30, Buffer.concat(items));
}

function rdn(oidBytes: Buffer, value: string): Buffer {
  return tlv(0x31, seq(tlv(0x06, oidBytes), tlv(0x0c, Buffer.from(value, 'utf8'))));
}

function utcTime(date: Date): Buffer {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const yy = String(date.getUTCFullYear()).slice(-2);
  const str = `${yy}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
  return tlv(0x17, Buffer.from(str, 'ascii'));
}

function createX509Cert(params: {
  subjectOrg: string;
  subjectCn: string;
  publicKey: crypto.KeyObject;
  issuerOrg: string;
  issuerCn: string;
  issuerPrivateKey: crypto.KeyObject;
  isCa: boolean;
  startDaysOffset: number;
  endDaysOffset: number;
}): string {
  const now = Date.now();
  const start = new Date(now + params.startDaysOffset * 86400000);
  const end = new Date(now + params.endDaysOffset * 86400000);
  const spki = params.publicKey.export({ type: 'spki', format: 'der' });
  const algId = seq(tlv(0x06, OID_RSA_SHA256), Buffer.from([0x05, 0x00]));
  const bcVal = params.isCa ? seq(Buffer.from([0x01, 0x01, 0xff])) : seq();
  const exts = tlv(0xa3, seq(seq(tlv(0x06, OID_BASIC_CONSTRAINTS), Buffer.from([0x01, 0x01, 0xff]), tlv(0x04, bcVal))));
  const serial = crypto.randomBytes(8);
  serial[0] = serial[0] & 0x7f;
  const tbs = seq(
    tlv(0xa0, tlv(0x02, Buffer.from([0x02]))),
    tlv(0x02, serial),
    algId,
    seq(rdn(OID_ORG, params.issuerOrg), rdn(OID_CN, params.issuerCn)),
    seq(utcTime(start), utcTime(end)),
    seq(rdn(OID_ORG, params.subjectOrg), rdn(OID_CN, params.subjectCn)),
    spki,
    exts,
  );
  const sig = crypto.sign('sha256', tbs, params.issuerPrivateKey);
  const der = seq(tbs, algId, tlv(0x03, Buffer.concat([Buffer.from([0x00]), sig])));
  const b64 =
    der
      .toString('base64')
      .match(/.{1,64}/g)
      ?.join('\n') ?? '';
  return `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----\n`;
}

function buildSignedAadhaarZip(certPem: string, privateKey: crypto.KeyObject, includeX509Cert = true): Buffer {
  const xml =
    '<OfflinePaperlessKyc referenceId="123420260101123456"><UidData><Poi name="Aarav Sharma" dob="15-08-1995" gender="M" /></UidData></OfflinePaperlessKyc>';
  const sig = new SignedXml({
    privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    publicCert: certPem,
  });
  sig.addReference({
    xpath: '/*',
    transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', 'http://www.w3.org/2001/10/xml-exc-c14n#'],
    digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256',
    isEmptyUri: true,
  });
  sig.signatureAlgorithm = 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256';
  sig.canonicalizationAlgorithm = 'http://www.w3.org/2001/10/xml-exc-c14n#';
  sig.computeSignature(xml);
  let signedXml = sig.getSignedXml();
  if (!includeX509Cert) {
    signedXml = signedXml.replace(/<X509Certificate>[\s\S]*?<\/X509Certificate>/, '');
  }
  const zip = new AdmZip();
  zip.addFile('offlineaadhaar.xml', Buffer.from(signedXml, 'utf8'));
  return zip.toBuffer();
}

describe('AadhaarPkiService', () => {
  const originalCertDir = process.env.AADHAAR_CERT_DIR;
  let tempDir = '';

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aadhaar-pki-test-'));
    process.env.AADHAAR_CERT_DIR = tempDir;
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    if (originalCertDir === undefined) {
      delete process.env.AADHAAR_CERT_DIR;
    } else {
      process.env.AADHAAR_CERT_DIR = originalCertDir;
    }
  });

  it('accepts XML signed by a directly trusted UIDAI leaf certificate', async () => {
    const leafKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const leafPem = createX509Cert({
      subjectOrg: 'UIDAI',
      subjectCn: 'UIDAI',
      publicKey: leafKeys.publicKey,
      issuerOrg: 'UIDAI',
      issuerCn: 'UIDAI',
      issuerPrivateKey: leafKeys.privateKey,
      isCa: false,
      startDaysOffset: -1,
      endDaysOffset: 30,
    });
    fs.writeFileSync(path.join(tempDir, 'uidai-leaf.cer'), leafPem, 'utf8');

    const service = new AadhaarPkiService();
    service.onModuleInit();
    const result = await service.verifyAadhaarXml(buildSignedAadhaarZip(leafPem, leafKeys.privateKey), '1234');

    expect(result.legalName).toBe('Aarav Sharma');
    expect(result.documentNumber).toBe('123420260101123456');
    expect(result.dateOfBirth.toISOString()).toBe('1995-08-15T00:00:00.000Z');
  });

  it('accepts XML signed by a UIDAI leaf certificate issued by a trusted Sub-CA', async () => {
    const caKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const caPem = createX509Cert({
      subjectOrg: 'GNFC',
      subjectCn: '(n)Code Solutions Sub-CA for DSC 2022',
      publicKey: caKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: '(n)Code Solutions CA 2022',
      issuerPrivateKey: caKeys.privateKey,
      isCa: true,
      startDaysOffset: -10,
      endDaysOffset: 365,
    });
    const leafKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const leafPem = createX509Cert({
      subjectOrg: 'UNIQUE IDENTIFICATION AUTHORITY OF INDIA',
      subjectCn: 'DS Unique Identification Authority of India 06',
      publicKey: leafKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: '(n)Code Solutions Sub-CA for DSC 2022',
      issuerPrivateKey: caKeys.privateKey,
      isCa: false,
      startDaysOffset: -1,
      endDaysOffset: 30,
    });
    fs.writeFileSync(path.join(tempDir, 'ncode-subca.cer'), caPem, 'utf8');

    const service = new AadhaarPkiService();
    service.onModuleInit();
    const result = await service.verifyAadhaarXml(buildSignedAadhaarZip(leafPem, leafKeys.privateKey), '1234');

    expect(result.legalName).toBe('Aarav Sharma');
  });

  it('rejects non-UIDAI organization cert even when signed by a trusted Sub-CA', async () => {
    const caKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const caPem = createX509Cert({
      subjectOrg: 'GNFC',
      subjectCn: 'Sub-CA',
      publicKey: caKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: 'Sub-CA',
      issuerPrivateKey: caKeys.privateKey,
      isCa: true,
      startDaysOffset: -10,
      endDaysOffset: 365,
    });
    const spoofKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const spoofPem = createX509Cert({
      subjectOrg: 'Evil Corp',
      subjectCn: 'UIDAI Spoof',
      publicKey: spoofKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: 'Sub-CA',
      issuerPrivateKey: caKeys.privateKey,
      isCa: false,
      startDaysOffset: -1,
      endDaysOffset: 30,
    });
    fs.writeFileSync(path.join(tempDir, 'subca.cer'), caPem, 'utf8');

    const service = new AadhaarPkiService();
    service.onModuleInit();

    await expect(
      Promise.resolve().then(() =>
        service.verifyAadhaarXml(buildSignedAadhaarZip(spoofPem, spoofKeys.privateKey), '1234'),
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.AADHAAR_VERIFICATION_FAILED,
      message: USER_ERROR_MESSAGES.CERTIFICATE_UNTRUSTED,
    });
  });

  it('rejects expired leaf cert and expired Sub-CA cert', async () => {
    const caKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const validCaPem = createX509Cert({
      subjectOrg: 'GNFC',
      subjectCn: 'Valid CA',
      publicKey: caKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: 'Valid CA',
      issuerPrivateKey: caKeys.privateKey,
      isCa: true,
      startDaysOffset: -10,
      endDaysOffset: 365,
    });
    const expiredLeafKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const expiredLeafPem = createX509Cert({
      subjectOrg: 'UIDAI',
      subjectCn: 'UIDAI',
      publicKey: expiredLeafKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: 'Valid CA',
      issuerPrivateKey: caKeys.privateKey,
      isCa: false,
      startDaysOffset: -30,
      endDaysOffset: -1,
    });
    fs.writeFileSync(path.join(tempDir, 'valid-ca.cer'), validCaPem, 'utf8');

    const service = new AadhaarPkiService();
    service.onModuleInit();

    await expect(
      Promise.resolve().then(() =>
        service.verifyAadhaarXml(buildSignedAadhaarZip(expiredLeafPem, expiredLeafKeys.privateKey), '1234'),
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.AADHAAR_VERIFICATION_FAILED,
      message: USER_ERROR_MESSAGES.CERTIFICATE_EXPIRED_OR_NOT_YET_VALID,
    });

    const expiredCaKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const expiredCaPem = createX509Cert({
      subjectOrg: 'GNFC',
      subjectCn: 'Expired CA',
      publicKey: expiredCaKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: 'Expired CA',
      issuerPrivateKey: expiredCaKeys.privateKey,
      isCa: true,
      startDaysOffset: -30,
      endDaysOffset: -1,
    });
    const validLeafKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const validLeafPem = createX509Cert({
      subjectOrg: 'UIDAI',
      subjectCn: 'UIDAI',
      publicKey: validLeafKeys.publicKey,
      issuerOrg: 'GNFC',
      issuerCn: 'Expired CA',
      issuerPrivateKey: expiredCaKeys.privateKey,
      isCa: false,
      startDaysOffset: -1,
      endDaysOffset: 30,
    });
    fs.rmSync(path.join(tempDir, 'valid-ca.cer'));
    fs.writeFileSync(path.join(tempDir, 'expired-ca.cer'), expiredCaPem, 'utf8');
    service.onModuleInit();

    await expect(
      Promise.resolve().then(() =>
        service.verifyAadhaarXml(buildSignedAadhaarZip(validLeafPem, validLeafKeys.privateKey), '1234'),
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.AADHAAR_VERIFICATION_FAILED,
      message: USER_ERROR_MESSAGES.CERTIFICATE_UNTRUSTED,
    });
  });

  it('rejects untrusted self-signed certificates and missing X509Certificate nodes', async () => {
    const trustedKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const trustedPem = createX509Cert({
      subjectOrg: 'UIDAI',
      subjectCn: 'UIDAI',
      publicKey: trustedKeys.publicKey,
      issuerOrg: 'UIDAI',
      issuerCn: 'UIDAI',
      issuerPrivateKey: trustedKeys.privateKey,
      isCa: false,
      startDaysOffset: -1,
      endDaysOffset: 30,
    });
    fs.writeFileSync(path.join(tempDir, 'trusted.cer'), trustedPem, 'utf8');

    const rogueKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const roguePem = createX509Cert({
      subjectOrg: 'UIDAI',
      subjectCn: 'hcl-aua',
      publicKey: rogueKeys.publicKey,
      issuerOrg: 'UIDAI',
      issuerCn: 'hcl-aua',
      issuerPrivateKey: rogueKeys.privateKey,
      isCa: false,
      startDaysOffset: -1,
      endDaysOffset: 30,
    });

    const service = new AadhaarPkiService();
    service.onModuleInit();

    await expect(
      Promise.resolve().then(() =>
        service.verifyAadhaarXml(buildSignedAadhaarZip(roguePem, rogueKeys.privateKey), '1234'),
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.AADHAAR_VERIFICATION_FAILED,
      message: USER_ERROR_MESSAGES.CERTIFICATE_UNTRUSTED,
    });

    await expect(
      Promise.resolve().then(() =>
        service.verifyAadhaarXml(buildSignedAadhaarZip(trustedPem, trustedKeys.privateKey, false), '1234'),
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.KYC_DOCUMENT_INVALID,
      message: USER_ERROR_MESSAGES.DIGITAL_SIGNATURE_MISSING,
    });
  });

  it('accepts UIDAI-style XML with enveloped-signature only and implicit c14n', async () => {
    const leafKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const leafPem = createX509Cert({
      subjectOrg: 'UIDAI',
      subjectCn: 'UIDAI',
      publicKey: leafKeys.publicKey,
      issuerOrg: 'UIDAI',
      issuerCn: 'UIDAI',
      issuerPrivateKey: leafKeys.privateKey,
      isCa: false,
      startDaysOffset: -1,
      endDaysOffset: 30,
    });
    fs.writeFileSync(path.join(tempDir, 'uidai-leaf.cer'), leafPem, 'utf8');

    const xml =
      '<OfflinePaperlessKyc referenceId="123420260101123456"><UidData><Poi dob="15-08-1995" gender="M" name="Aarav Sharma"> </Poi></UidData></OfflinePaperlessKyc>';
    const sig = new SignedXml({
      privateKey: leafKeys.privateKey.export({ type: 'pkcs8', format: 'pem' }),
      publicCert: leafPem,
    });
    sig.addReference({
      xpath: '/*',
      transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature'],
      digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256',
      isEmptyUri: true,
    });
    sig.signatureAlgorithm = 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256';
    sig.canonicalizationAlgorithm = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';
    sig.computeSignature(xml);
    const zip = new AdmZip();
    zip.addFile('offlineaadhaar.xml', Buffer.from(sig.getSignedXml(), 'utf8'));

    const service = new AadhaarPkiService();
    service.onModuleInit();
    const result = await service.verifyAadhaarXml(zip.toBuffer(), '1234');

    expect(result.legalName).toBe('Aarav Sharma');
  });
});
