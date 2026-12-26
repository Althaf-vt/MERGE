import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../motion';
import styles from './select-dropdown.module.css';

export interface SelectDropdownOption<T extends string = string> {
    value: T;
    label: string;
    disabled?: boolean;
}

export interface SelectDropdownProps<T extends string = string> {
    id?: string;
    ariaLabelledBy?: string;
    ariaLabel?: string;
    value: T | '';
    options: ReadonlyArray<SelectDropdownOption<T>>;
    placeholder?: string;
    disabled?: boolean;
    size?: 'sm' | 'md';
    className?: string;
    triggerClassName?: string;
    menuClassName?: string;
    includeEmptyOption?: boolean;
    emptyOptionLabel?: string;
    onChange: (value: T | '') => void;
}

/**
 * Shared animated dropdown select for user-portal forms and filter bars.
 * Handles outside-click/Escape dismissal, reduced motion, and responsive sizing.
 */
export const SelectDropdown = <T extends string = string>({
    id,
    ariaLabelledBy,
    ariaLabel,
    value,
    options,
    placeholder = 'Select an option',
    disabled = false,
    size = 'md',
    className = '',
    triggerClassName = '',
    menuClassName = '',
    includeEmptyOption = false,
    emptyOptionLabel,
    onChange,
}: SelectDropdownProps<T>) => {
    const reduced = useReducedMotion();
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const selectedOption = options.find((opt) => opt.value === value);
    const displayLabel = selectedOption?.label ?? emptyOptionLabel ?? placeholder;
    const isPlaceholder = !selectedOption;
    const sizeClass = size === 'sm' ? styles.triggerSm : '';

    return (
        <div ref={wrapperRef} className={`${styles.dropdownWrapper} ${className}`.trim()}>
            <button
                type="button"
                id={id}
                className={`${styles.selectTrigger} ${sizeClass} ${isOpen ? styles.selectTriggerOpen : ''} ${
                    isPlaceholder ? styles.selectPlaceholder : ''
                } ${triggerClassName}`.trim()}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-labelledby={ariaLabelledBy}
                aria-label={ariaLabel}
                disabled={disabled}
                onClick={() => {
                    if (!disabled) {
                        setIsOpen((prev) => !prev);
                    }
                }}
            >
                <span className={styles.triggerLabel}>{displayLabel}</span>
                <svg
                    className={`${styles.selectChevron} ${isOpen ? styles.selectChevronOpen : ''}`}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>

            <AnimatePresence>
                {isOpen && !disabled && (
                    <motion.ul
                        className={`${styles.dropdownMenu} ${menuClassName}`.trim()}
                        role="listbox"
                        aria-labelledby={ariaLabelledBy}
                        aria-label={ariaLabel}
                        initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                        transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                    >
                        {includeEmptyOption && (
                            <li
                                role="option"
                                aria-selected={value === ''}
                                className={`${styles.dropdownOption} ${value === '' ? styles.dropdownOptionActive : ''}`}
                                onClick={() => {
                                    onChange('');
                                    setIsOpen(false);
                                }}
                            >
                                <span className={styles.optionLabel}>{emptyOptionLabel ?? placeholder}</span>
                                {value === '' && (
                                    <svg
                                        className={styles.optionCheck}
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                )}
                            </li>
                        )}
                        {options.map((option) => {
                            const isSelected = value === option.value;
                            return (
                                <li
                                    key={option.value}
                                    role="option"
                                    aria-selected={isSelected}
                                    aria-disabled={option.disabled}
                                    className={`${styles.dropdownOption} ${
                                        isSelected ? styles.dropdownOptionActive : ''
                                    } ${option.disabled ? styles.dropdownOptionDisabled : ''}`}
                                    onClick={() => {
                                        if (option.disabled) return;
                                        onChange(option.value);
                                        setIsOpen(false);
                                    }}
                                >
                                    <span className={styles.optionLabel}>{option.label}</span>
                                    {isSelected && (
                                        <svg
                                            className={styles.optionCheck}
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                    )}
                                </li>
                            );
                        })}
                    </motion.ul>
                )}
            </AnimatePresence>
        </div>
    );
};
