import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SelectDropdown } from '../../../shared/components/ui/select-dropdown/select-dropdown.component';
import { useSubmitKycMutation } from '../api/kyc.api';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion/motion.constants';
import styles from './kyc-document-upload.module.css';
import { useAppDispatch } from '../../../app/hooks';
import { setExtractedData, setKycStep } from '../slices/kyc.slice';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { getInitialCameraStep } from '../../../shared/utils/device.util';

const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const FEATURE_ITEMS = [
    {
        title: 'Verified Community',
        description: 'Only verified members access discovery and messaging',
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
        ),
    },
    {
        title: 'Anti-Catfishing',
        description: 'Prevents fake accounts and impersonation',
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
        ),
    },
    {
        title: 'Privacy Protected',
        description: 'Encrypted storage with strict access controls',
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
        ),
    },
    {
        title: 'Human Review',
        description: 'Manual accuracy checks when needed',
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6D28D9"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
] as const;

export const KycDocumentUpload = () => {
    const dispatch = useAppDispatch();
    const shouldReduceMotion = useReducedMotion();
    const [submitKyc, { isLoading }] = useSubmitKycMutation();

    const [documentType, setDocumentType] = useState('AADHAAR_XML');
    const [issuingCountry, setIssuingCountry] = useState('IN');
    const [documentFile, setDocumentFile] = useState<File | null>(null);
    const [shareCode, setShareCode] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [ctaHovered, setCtaHovered] = useState(false);

    const handleFileSelect = (file: File | null) => {
        if (!file) return;
        setDocumentFile(file);
        setError(null);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (!isDragging) setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files?.[0] ?? null;
        handleFileSelect(droppedFile);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!documentFile) return setError('Please select a document file to continue.');

        if (documentType === 'AADHAAR_XML' && shareCode.length !== 4) {
            return setError('A 4-digit share code is required to unlock the ZIP.');
        }

        setError(null);

        const formData = new FormData();
        formData.append('documentType', documentType);
        formData.append('issuingCountry', issuingCountry);
        formData.append('document', documentFile);

        if (documentType === 'AADHAAR_XML') {
            formData.append('shareCode', shareCode);
        }

        try {
            const result = await submitKyc(formData).unwrap();

            if (result.data?.extractedData) {
                dispatch(setExtractedData(result.data.extractedData));
            }
            dispatch(setKycStep(getInitialCameraStep()));
        } catch (err: unknown) {
            console.error(err);
            setError(getErrorMessage(err, 'Verification failed. Please make sure the file is valid and unmodified.'));
        }
    };

    const leftVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.5,
                ease: EXPO_EASE,
                staggerChildren: shouldReduceMotion ? 0 : 0.06,
            },
        },
    };

    const itemVariants = {
        hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, ease: SILK_EASE },
        },
    };

    return (
        <div className={styles.container}>
            <motion.div className={styles.introHeader} variants={leftVariants} initial="hidden" animate="visible">
                <motion.div className={styles.stepPill} variants={itemVariants}>
                    <span className={styles.stepDot} aria-hidden="true" />
                    <span>Step 1 of 5</span>
                </motion.div>

                <motion.h1 className={styles.mainTitle} variants={itemVariants}>
                    Verify Your Identity.
                </motion.h1>
                <motion.p className={styles.subtitle} variants={itemVariants}>
                    Help us keep MERGE safe, authentic, and trusted for every member.
                </motion.p>

                <motion.h2 className={styles.sectionTitle} variants={itemVariants}>
                    Why Verification Is Required
                </motion.h2>
                <motion.p className={styles.descriptionText} variants={itemVariants}>
                    Identity verification helps us reduce fake profiles, prevent catfishing, and create a safer
                    environment for everyone on MERGE.
                </motion.p>
            </motion.div>

            <motion.div className={styles.trustSection} variants={leftVariants} initial="hidden" animate="visible">
                <motion.div className={styles.featuresGrid} variants={itemVariants}>
                    {FEATURE_ITEMS.map((item) => (
                        <motion.div
                            key={item.title}
                            className={styles.featureCard}
                            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                            transition={{ duration: 0.25, ease: SILK_EASE }}
                        >
                            <div className={styles.iconWrapper} aria-hidden="true">
                                {item.icon}
                            </div>
                            <div className={styles.featureCopy}>
                                <h3>{item.title}</h3>
                                <p>{item.description}</p>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>

                <motion.div className={styles.securityBanner} variants={itemVariants}>
                    <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={styles.securityIcon}
                        aria-hidden="true"
                    >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path d="M9 12l2 2 4-4" />
                    </svg>
                    <span>Your documents are encrypted in transit and at rest and are never displayed publicly.</span>
                </motion.div>
            </motion.div>

            <motion.div
                className={styles.rightPanel}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: shouldReduceMotion ? 0 : 0.08, ease: EXPO_EASE }}
            >
                <div className={styles.formCard}>
                    <div className={styles.formHeader}>
                        <h2 className={styles.formTitle}>Identity Verification</h2>
                        <p className={styles.formSubtitle}>Upload an official document to confirm your identity</p>
                    </div>

                    <form className={styles.form} onSubmit={handleSubmit}>
                        <AnimatePresence>
                            {error && (
                                <motion.div
                                    key="kyc-error"
                                    className={styles.errorBanner}
                                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                    transition={{ duration: 0.22, ease: SILK_EASE }}
                                    role="alert"
                                >
                                    {error}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className={styles.inputGroup}>
                            <label id="kyc-doc-type-label" className={styles.inputLabel}>
                                Document Type
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="kyc-doc-type-label"
                                size="sm"
                                value={documentType}
                                options={[
                                    { value: 'AADHAAR_XML', label: 'Offline e-KYC (ZIP/XML)' },
                                    { value: 'EPAN_PDF', label: 'e-PAN (Signed PDF)' },
                                    { value: 'DIGILOCKER_DL', label: 'DigiLocker Driving License' },
                                    { value: 'PASSPORT', label: 'Passport (MRZ)' },
                                ]}
                                onChange={(val) => {
                                    if (val) setDocumentType(val);
                                }}
                            />
                        </div>

                        <div
                            className={`${styles.formRow} ${
                                documentType !== 'AADHAAR_XML' ? styles.formRowSingle : ''
                            }`}
                        >
                            <div className={styles.inputGroup}>
                                <label id="kyc-country-label" className={styles.inputLabel}>
                                    Issuing Country
                                </label>
                                <SelectDropdown
                                    ariaLabelledBy="kyc-country-label"
                                    size="sm"
                                    value={issuingCountry}
                                    options={[
                                        { value: 'IN', label: 'India' },
                                        { value: 'US', label: 'United States' },
                                    ]}
                                    onChange={(val) => {
                                        if (val) setIssuingCountry(val);
                                    }}
                                />
                            </div>

                            <AnimatePresence initial={false}>
                                {documentType === 'AADHAAR_XML' && (
                                    <motion.div
                                        key="share-code-field"
                                        className={styles.inputGroup}
                                        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                        transition={{ duration: 0.24, ease: SILK_EASE }}
                                    >
                                        <label htmlFor="kyc-share-code" className={styles.inputLabel}>
                                            ZIP Share Code
                                        </label>
                                        <input
                                            id="kyc-share-code"
                                            type="text"
                                            inputMode="numeric"
                                            className={styles.input}
                                            placeholder="4-digit code"
                                            maxLength={4}
                                            value={shareCode}
                                            onChange={(e) => setShareCode(e.target.value.replace(/[^0-9]/g, ''))}
                                            required
                                        />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.inputLabel}>Upload Verification Document</label>
                            <p className={styles.helperText}>Accepted formats: ZIP, XML, PDF (Max 10 MB)</p>

                            <div
                                className={`${styles.fileUploadBox} ${isDragging ? styles.fileUploadBoxDragging : ''} ${
                                    documentFile ? styles.fileUploadBoxSelected : ''
                                }`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <AnimatePresence mode="wait">
                                    {documentFile ? (
                                        <motion.div
                                            key="file-selected"
                                            className={styles.selectedFileRow}
                                            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                            transition={{ duration: 0.22, ease: SILK_EASE }}
                                        >
                                            <div className={styles.selectedFileMeta}>
                                                <div className={styles.selectedFileIcon} aria-hidden="true">
                                                    <svg
                                                        width="18"
                                                        height="18"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="#6D28D9"
                                                        strokeWidth="1.9"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                        <polyline points="14 2 14 8 20 8" />
                                                        <polyline points="9 15 11 17 15 13" />
                                                    </svg>
                                                </div>
                                                <div className={styles.selectedFileInfo}>
                                                    <span className={styles.selectedFileName}>{documentFile.name}</span>
                                                    <span className={styles.selectedFileSize}>
                                                        {formatFileSize(documentFile.size)}
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                className={styles.removeFileBtn}
                                                onClick={() => setDocumentFile(null)}
                                                aria-label="Remove selected file"
                                            >
                                                Remove
                                            </button>
                                        </motion.div>
                                    ) : (
                                        <motion.label
                                            key="file-empty"
                                            className={styles.fileLabel}
                                            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                            transition={{ duration: 0.22, ease: SILK_EASE }}
                                        >
                                            <div className={styles.uploadIcon} aria-hidden="true">
                                                <svg
                                                    width="22"
                                                    height="22"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="#6D28D9"
                                                    strokeWidth="1.8"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                    <polyline points="14 2 14 8 20 8" />
                                                    <line x1="12" y1="18" x2="12" y2="12" />
                                                    <line x1="9" y1="15" x2="12" y2="12" />
                                                    <line x1="15" y1="15" x2="12" y2="12" />
                                                </svg>
                                            </div>
                                            <span className={styles.uploadTextTitle}>
                                                {isDragging ? 'Drop your document here' : 'Select your document'}
                                            </span>
                                            <span className={styles.uploadTextSubtitle}>
                                                Click to browse or drag and drop
                                            </span>
                                            <input
                                                type="file"
                                                accept=".zip,.pdf,.xml"
                                                className={styles.hiddenInput}
                                                onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                                            />
                                        </motion.label>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        <div className={styles.formFooterBanner}>
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={styles.footerInfoIcon}
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="16" x2="12" y2="12" />
                                <line x1="12" y1="8" x2="12.01" y2="8" />
                            </svg>
                            <span>
                                Your identity documents are used only for verification purposes and are never displayed
                                publicly.
                            </span>
                        </div>

                        <div className={styles.buttonWrapper}>
                            <motion.button
                                type="submit"
                                className={styles.primaryBtn}
                                disabled={isLoading}
                                onMouseEnter={() => setCtaHovered(true)}
                                onMouseLeave={() => setCtaHovered(false)}
                                whileHover={isLoading || shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                                whileTap={isLoading || shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                            >
                                <span>{isLoading ? 'Verifying document...' : 'Continue'}</span>
                                {!isLoading && (
                                    <motion.span
                                        className={styles.btnArrow}
                                        animate={shouldReduceMotion ? undefined : { x: ctaHovered ? 4 : 0 }}
                                        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                        aria-hidden="true"
                                    >
                                        <svg
                                            width="17"
                                            height="17"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M5 12h14M12 5l7 7-7 7" />
                                        </svg>
                                    </motion.span>
                                )}
                            </motion.button>
                        </div>
                    </form>
                </div>
            </motion.div>
        </div>
    );
};
