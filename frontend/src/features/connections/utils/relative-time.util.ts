export const formatRelativeTimestamp = (dateString: string, nowMs: number): string => {
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return 'Recently';

        const diffMs = nowMs - date.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffHours / 24);

        if (diffHours < 1) return 'Just now';
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;

        return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
        return 'Recently';
    }
};
