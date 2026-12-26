import type { ReactNode, SVGProps } from 'react';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
    size?: number;
    strokeWidth?: number;
}

interface ChatIconBaseProps extends IconProps {
    children: ReactNode;
}

const ChatIconBase = ({ size = 18, strokeWidth = 1.75, children, ...rest }: ChatIconBaseProps) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...rest}
    >
        {children}
    </svg>
);

export const MoreVerticalIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <circle cx="12" cy="5" r="1" fill="currentColor" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
        <circle cx="12" cy="19" r="1" fill="currentColor" />
    </ChatIconBase>
);

export const MoreHorizontalIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <circle cx="5" cy="12" r="1" fill="currentColor" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
        <circle cx="19" cy="12" r="1" fill="currentColor" />
    </ChatIconBase>
);

export const ChevronLeftIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M15 18l-6-6 6-6" />
    </ChatIconBase>
);

export const PhoneIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </ChatIconBase>
);

export const VideoIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M23 7l-7 5 7 5V7z" />
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </ChatIconBase>
);

export const BellIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </ChatIconBase>
);

export const BellOffIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
        <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
        <path d="M18 8a6 6 0 0 0-9.33-5" />
        <line x1="2" y1="2" x2="22" y2="22" />
    </ChatIconBase>
);

export const EyeIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
        <circle cx="12" cy="12" r="3" />
    </ChatIconBase>
);

export const EyeOffIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="2" y1="2" x2="22" y2="22" />
    </ChatIconBase>
);

export const ShieldBanIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <circle cx="12" cy="11.5" r="3.5" />
        <line x1="9.5" y1="9" x2="14.5" y2="14" />
    </ChatIconBase>
);

export const ShieldCheckIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M9 12l2 2 4-4" />
    </ChatIconBase>
);

export const FlagIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
        <line x1="4" y1="22" x2="4" y2="15" />
    </ChatIconBase>
);

export const ImagePlusIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <rect x="3" y="5" width="14" height="14" rx="2" />
        <circle cx="7.5" cy="9.5" r="1.25" fill="currentColor" stroke="none" />
        <path d="M17 15l-3.5-3.5a1.5 1.5 0 0 0-2.12 0L6 17" />
        <path d="M19 3v6" />
        <path d="M16 6h6" />
    </ChatIconBase>
);

export const ViewOnceIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M12 3a9 9 0 0 1 9 9 9 9 0 0 1-9 9" />
        <path d="M12 21a9 9 0 0 1-9-9 9 9 0 0 1 9-9" strokeDasharray="2.5 2.5" />
        <path d="M10.5 9.5L12 8v8" />
    </ChatIconBase>
);

export const SendIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M22 2L11 13" />
        <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </ChatIconBase>
);

export const CloseIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </ChatIconBase>
);

export const CheckIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M20 6L9 17l-5-5" />
    </ChatIconBase>
);

export const DoubleCheckIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M18 6L7 17l-5-5" />
        <path d="M22 10l-7.5 7.5L13 16" />
    </ChatIconBase>
);

export const MicIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
    </ChatIconBase>
);

export const MicOffIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <line x1="1" y1="1" x2="23" y2="23" />
        <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
        <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
    </ChatIconBase>
);

export const VideoOffIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </ChatIconBase>
);

export const PhoneOffIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91" />
        <line x1="23" y1="1" x2="1" y2="23" />
    </ChatIconBase>
);

export const InboxIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
        <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </ChatIconBase>
);

export const MessageCircleIcon = (props: IconProps) => (
    <ChatIconBase {...props}>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </ChatIconBase>
);
