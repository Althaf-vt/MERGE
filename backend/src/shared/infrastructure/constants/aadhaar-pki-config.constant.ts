export const AADHAAR_PKI_CONFIG_DEFAULTS = {
  DEFAULT_CERT_DIR: 'assets/kyc-docs-public-keys',
  DEFAULT_ROOT_CERT_PATH: 'assets/kyc-docs-public-keys/uidai_offline_publickey.cer',
  ALLOWED_CERT_EXTENSIONS: ['.cer', '.crt', '.pem'],
  ALLOWED_UIDAI_ORGANIZATIONS: ['UIDAI', 'UNIQUE IDENTIFICATION AUTHORITY OF INDIA'],
} as const;
