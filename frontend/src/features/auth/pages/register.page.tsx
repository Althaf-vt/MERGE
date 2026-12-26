import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppSelector } from '../../../app/hooks';
import { AuthLayout } from '../../../shared/components/layouts/auth.layout.component';
import { SILK_EASE } from '../../../shared/components/motion';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { OtpVerification } from '../components/otp-verification.component';
import { RegisterForm } from '../components/register-form.component';
import styles from '../components/register-form.module.css';

export const RegisterPage = () => {
    const currentStep = useAppSelector((state) => state.auth.currentStep);
    const { publicSettings } = usePublicSettings();
    const allowRegistrations = publicSettings?.allowRegistrations ?? true;
    const reduced = useReducedMotion();

    const stepKey = currentStep === 'OTP' ? 'otp' : !allowRegistrations ? 'closed' : 'form';

    return (
        <AuthLayout>
            <AnimatePresence mode="wait">
                <motion.div
                    key={stepKey}
                    style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: reduced ? 0 : 0.22, ease: SILK_EASE }}
                >
                    {currentStep === 'OTP' ? (
                        <OtpVerification />
                    ) : !allowRegistrations ? (
                        <div className={styles.glassCard}>
                            <div className={styles.branding}>
                                <h1 className={styles.title}>Registration Closed</h1>
                                <p className={styles.subtitle}>
                                    New user registration is currently disabled by system settings.
                                </p>
                            </div>
                            <p className={styles.footerText}>
                                Already have an account?{' '}
                                <Link to={APP_ROUTES.PUBLIC.LOGIN} className={styles.footerLink}>
                                    Sign in
                                </Link>
                            </p>
                        </div>
                    ) : (
                        <RegisterForm />
                    )}
                </motion.div>
            </AnimatePresence>
        </AuthLayout>
    );
};
