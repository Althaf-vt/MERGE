import { useEffect } from 'react';

export const useDocumentTitle = (title: string) => {
    useEffect(() => {
        const previousTitle = document.title;
        document.title = title;
        return () => {
            if (document.title === title) document.title = previousTitle;
        };
    }, [title]);
};
