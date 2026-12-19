import React from 'react';
import type { AdminPageTransitionProps } from '../types/admin-ui.types';

export const AdminPageTransition: React.FC<AdminPageTransitionProps> = ({ children, className = '' }) => {
    return <div className={className}>{children}</div>;
};
