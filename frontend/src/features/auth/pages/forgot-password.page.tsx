import { AuthLayout } from '../../../shared/components/layouts/auth.layout.component';
import { ForgotPassword } from '../components/forgot-password.module';

export const ForgotPasswordPage = () => {
    return (
        <AuthLayout>
            <ForgotPassword />
        </AuthLayout>
    );
};
