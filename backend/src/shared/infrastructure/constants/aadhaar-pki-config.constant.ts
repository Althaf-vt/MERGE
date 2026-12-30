export const AADHAAR_PKI_CONFIG_DEFAULTS = {
  DEFAULT_CERT_DIR: 'assets/kyc-docs-public-keys',
  DEFAULT_ROOT_CERT_PATH: 'assets/kyc-docs-public-keys/uidai_offline_publickey.cer',
  ALLOWED_CERT_EXTENSIONS: ['.cer', '.crt', '.pem'],
  ALLOWED_UIDAI_ORGANIZATIONS: ['UIDAI', 'UNIQUE IDENTIFICATION AUTHORITY OF INDIA'],
  DEFAULT_C14N_ALGORITHM: 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
  C14N_TRANSFORMS: [
    'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
    'http://www.w3.org/TR/2001/REC-xml-c14n-20010315#WithComments',
    'http://www.w3.org/2001/10/xml-exc-c14n#',
    'http://www.w3.org/2001/10/xml-exc-c14n#WithComments',
  ],
} as const;
