import { useEffect, useId, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useLocation } from 'react-router-dom';

export function useNavigationDisclosure() {
    const { key } = useLocation();
    const [openKey, setOpenKey] = useState<string | null>(null);
    const isOpen = openKey === key;
    const panelId = useId();
    const triggerId = panelId + '-trigger';

    useEffect(() => {
        if (!isOpen) return;

        const trigger = document.getElementById(triggerId);
        const controlledIds = trigger?.getAttribute('aria-controls')?.split(' ') ?? [panelId];
        const dismissOnOutsidePointer = (event: PointerEvent) => {
            const target = event.target;
            if (!(target instanceof Node) || trigger?.contains(target)) return;
            if (controlledIds.some((id) => document.getElementById(id)?.contains(target))) return;
            setOpenKey(null);
        };

        document.addEventListener('pointerdown', dismissOnOutsidePointer);
        return () => document.removeEventListener('pointerdown', dismissOnOutsidePointer);
    }, [isOpen, panelId, triggerId]);

    function close(event: KeyboardEvent<HTMLElement> | MouseEvent<HTMLElement>) {
        const trigger = document.getElementById(triggerId);
        if (!isOpen || !trigger?.getClientRects().length) return;

        if ('key' in event) {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            event.preventDefault();
        } else {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (!(event.target instanceof Element) || !event.target.closest('a[href]')) return;
        }

        setOpenKey(null);
        trigger.focus();
    }

    return {
        isOpen,
        panelId,
        triggerId,
        toggle: () => setOpenKey(isOpen ? null : key),
        close,
    };
}
