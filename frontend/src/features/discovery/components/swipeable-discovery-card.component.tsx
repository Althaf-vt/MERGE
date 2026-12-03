import React, { useEffect, useRef, useState } from 'react';
import {
    animate,
    motion,
    useMotionValue,
    useTransform,
    type PanInfo,
    type Variants,
} from 'motion/react';
import { SWIPE_CONFIG } from '../constants/discovery.constants';
import type { ExitDirection, SwipeableDiscoveryCardProps } from '../types/discovery.types';
import { DiscoveryCard } from './discovery-card.component';
import styles from './swipeable-discovery-card.module.css';

const swipeCardVariants: Variants = {
    enter: (direction: ExitDirection = 'up') => ({
        scale: 0.95,
        y: direction === 'down' ? -18 : 14,
        opacity: 0.85,
    }),
    center: {
        scale: 1,
        y: 0,
        opacity: 1,
        transition: {
            duration: 0.24,
            ease: 'easeOut',
        },
    },
    exit: (direction: ExitDirection = 'up') => {
        if (direction === 'left') {
            return {
                x: -SWIPE_CONFIG.EXIT_OFFSET_X,
                rotate: -SWIPE_CONFIG.MAX_ROTATION_DEG,
                opacity: 0,
                transition: { duration: 0.24, ease: 'easeIn' },
            };
        }
        if (direction === 'right') {
            return {
                x: SWIPE_CONFIG.EXIT_OFFSET_X,
                rotate: SWIPE_CONFIG.MAX_ROTATION_DEG,
                opacity: 0,
                transition: { duration: 0.24, ease: 'easeIn' },
            };
        }
        if (direction === 'down') {
            return {
                y: -SWIPE_CONFIG.EXIT_OFFSET_Y,
                scale: 0.94,
                opacity: 0,
                transition: { duration: 0.22, ease: 'easeIn' },
            };
        }
        return {
            y: SWIPE_CONFIG.EXIT_OFFSET_Y,
            scale: 0.94,
            opacity: 0,
            transition: { duration: 0.22, ease: 'easeIn' },
        };
    },
};

export const SwipeableDiscoveryCard: React.FC<SwipeableDiscoveryCardProps> = ({
    profile,
    isDragDisabled = false,
    exitDirection = 'right',
    onSwipeLeft,
    onSwipeRight,
    onViewProfile,
    children,
}) => {
    const [isCommitting, setIsCommitting] = useState(false);
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    const x = useMotionValue(0);

    const rotate = useTransform(
        x,
        [-SWIPE_CONFIG.DRAG_ROTATION_RANGE_PX, 0, SWIPE_CONFIG.DRAG_ROTATION_RANGE_PX],
        [-SWIPE_CONFIG.MAX_ROTATION_DEG, 0, SWIPE_CONFIG.MAX_ROTATION_DEG],
    );

    const likeStampOpacity = useTransform(
        x,
        [SWIPE_CONFIG.STAMP_FADE_START_PX, SWIPE_CONFIG.STAMP_FADE_END_PX],
        [0, 1],
    );
    const likeStampScale = useTransform(
        x,
        [SWIPE_CONFIG.STAMP_FADE_START_PX, SWIPE_CONFIG.STAMP_FADE_END_PX],
        [0.85, 1],
    );
    const likeTintOpacity = useTransform(
        x,
        [SWIPE_CONFIG.STAMP_FADE_START_PX, SWIPE_CONFIG.DRAG_ROTATION_RANGE_PX],
        [0, 0.24],
    );

    const passStampOpacity = useTransform(
        x,
        [-SWIPE_CONFIG.STAMP_FADE_END_PX, -SWIPE_CONFIG.STAMP_FADE_START_PX],
        [1, 0],
    );
    const passStampScale = useTransform(
        x,
        [-SWIPE_CONFIG.STAMP_FADE_END_PX, -SWIPE_CONFIG.STAMP_FADE_START_PX],
        [1, 0.85],
    );
    const passTintOpacity = useTransform(
        x,
        [-SWIPE_CONFIG.DRAG_ROTATION_RANGE_PX, -SWIPE_CONFIG.STAMP_FADE_START_PX],
        [0.24, 0],
    );

    const canDrag = !isDragDisabled && !isCommitting;

    const handleDragEnd = async (
        _event: MouseEvent | TouchEvent | PointerEvent,
        info: PanInfo,
    ) => {
        if (!canDrag) return;

        const { offset, velocity } = info;
        const isRightSwipe =
            offset.x > SWIPE_CONFIG.DISTANCE_THRESHOLD_PX ||
            (velocity.x > SWIPE_CONFIG.VELOCITY_THRESHOLD_PX && offset.x > 24);
        const isLeftSwipe =
            offset.x < -SWIPE_CONFIG.DISTANCE_THRESHOLD_PX ||
            (velocity.x < -SWIPE_CONFIG.VELOCITY_THRESHOLD_PX && offset.x < -24);

        if (!isRightSwipe && !isLeftSwipe) {
            animate(x, 0, { type: 'spring', stiffness: 420, damping: 32 });
            return;
        }

        setIsCommitting(true);
        const targetX = isRightSwipe ? SWIPE_CONFIG.EXIT_OFFSET_X : -SWIPE_CONFIG.EXIT_OFFSET_X;

        try {
            await Promise.all([
                animate(x, targetX, { duration: 0.2, ease: 'easeOut' }).finished,
                isRightSwipe ? onSwipeRight() : onSwipeLeft(),
            ]);
        } catch {
            if (isMountedRef.current) {
                animate(x, 0, { type: 'spring', stiffness: 380, damping: 28 });
            }
        } finally {
            if (isMountedRef.current) {
                setIsCommitting(false);
            }
        }
    };

    return (
        <motion.div
            className={`${styles.swipeContainer} ${canDrag ? styles.draggable : styles.dragLocked}`}
            custom={exitDirection}
            variants={swipeCardVariants}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ x, rotate }}
            drag={canDrag ? 'x' : false}
            dragElastic={0.85}
            dragMomentum={false}
            whileDrag={{ scale: 1.02 }}
            onDragEnd={handleDragEnd}
        >
            <DiscoveryCard profile={profile} onViewProfile={onViewProfile}>
                {children}
            </DiscoveryCard>

            {/* Directional tint overlays */}
            <motion.div
                className={`${styles.tintOverlay} ${styles.likeTint}`}
                style={{ opacity: likeTintOpacity }}
                aria-hidden="true"
            />
            <motion.div
                className={`${styles.tintOverlay} ${styles.passTint}`}
                style={{ opacity: passTintOpacity }}
                aria-hidden="true"
            />

            {/* LIKE Stamp (Top-Left, revealed on right drag) */}
            <motion.div
                className={`${styles.stampBadge} ${styles.likeStamp}`}
                style={{ opacity: likeStampOpacity, scale: likeStampScale, rotate: -14 }}
                aria-hidden="true"
            >
                {SWIPE_CONFIG.LIKE_STAMP_LABEL}
            </motion.div>

            {/* PASS Stamp (Top-Right, revealed on left drag) */}
            <motion.div
                className={`${styles.stampBadge} ${styles.passStamp}`}
                style={{ opacity: passStampOpacity, scale: passStampScale, rotate: 14 }}
                aria-hidden="true"
            >
                {SWIPE_CONFIG.PASS_STAMP_LABEL}
            </motion.div>
        </motion.div>
    );
};
