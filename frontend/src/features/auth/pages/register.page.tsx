import { Link } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { AuthLayout } from '../../../shared/components/layouts/auth.layout.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { OtpVerification } from '../components/otp-verification.component';
import { RegisterForm } from '../components/register-form.component';
import styles from '../components/register-form.module.css';

export const RegisterPage = () => {
    const currentStep = useAppSelector((state) => state.auth.currentStep);
    const { publicSettings } = usePublicSettings();
    const allowRegistrations = publicSettings?.allowRegistrations ?? true;

    return (
        <AuthLayout>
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
        </AuthLayout>
    );
};
