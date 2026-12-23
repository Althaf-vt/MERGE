import React, { useEffect, useId, useRef } from 'react';
import styles from './FrostCloudMascot.module.css';

interface FrostCloudMascotProps {
    readonly variant: 'member' | 'admin';
    readonly background?: boolean;
    readonly followPointer?: boolean;
    readonly label?: string;
}

const PUFFS = [
    { cx: 115, cy: 93, r: 43 },
    { cx: 163, cy: 111, r: 39 },
    { cx: 156, cy: 155, r: 31 },
    { cx: 107, cy: 155, r: 35 },
    { cx: 72, cy: 126, r: 34 },
] as const;

const CORE = { x: 80, y: 100, width: 80, height: 65 } as const;
const EYES = { y: 106, w: 18, h: 31, left: 96.5, right: 127.5 } as const;
const CX = 120;
const CY = 120;
const BOTTOM = 180;

const GLANCES = [
    { x: 0, y: 0 },
    { x: -1, y: 0.05 },
    { x: 1, y: -0.05 },
    { x: 0, y: 0 },
    { x: 0.65, y: -0.55 },
    { x: -0.7, y: 0.35 },
] as const;

const about = (x: number, y: number, transform: string): string =>
    `translate(${x} ${y}) ${transform} translate(${-x} ${-y})`;

const Stop: React.FC<{ readonly offset: number; readonly token: string; readonly opacity?: number }> = ({
    offset,
    token,
    opacity,
}) => <stop offset={offset} style={{ stopColor: `var(--fc-${token})`, stopOpacity: opacity }} />;

export const FrostCloudMascot: React.FC<FrostCloudMascotProps> = ({
    variant,
    background = true,
    followPointer = true,
    label = 'Knowledge Assistant mascot',
}) => {
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const id = (name: string): string => `fc${uid}-${name}`;

    const rootRef = useRef<HTMLDivElement | null>(null);
    const floatRef = useRef<SVGGElement | null>(null);
    const turnRef = useRef<SVGGElement | null>(null);
    const eyesRef = useRef<SVGGElement | null>(null);
    const leftEyeRef = useRef<SVGGElement | null>(null);
    const rightEyeRef = useRef<SVGGElement | null>(null);
    const shineRef = useRef<SVGEllipseElement | null>(null);
    const shadowRef = useRef<SVGEllipseElement | null>(null);

    useEffect(() => {
        const el = rootRef.current;
        if (!el) return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const look = { x: 0, y: 0, vx: 0, vy: 0 };
        const target = { x: 0, y: 0 };
        const squish = { p: 0, v: 0 };
        let pointer = false;
        let nextGlance = 1.2;
        let nextBlink = 1.8;
        let blinkAt = -1;
        let blinkTwice = false;
        let winkAt = -1;
        let frame = 0;
        let last = 0;
        let time = 0;

        const blinkScale = (since: number, length = 0.16): number =>
            since < 0 || since > length ? 1 : 1 - 0.9 * Math.sin((since / length) * Math.PI);

        const draw = () => {
            const floatOffset = still ? 0 : Math.sin(time * 1.1) * 5;
            const breathe = still ? 0 : Math.sin(time * 1.1 + Math.PI / 2) * 0.012;
            const sy = 1 + breathe - squish.p * 0.12;
            const sx = 1 - breathe + squish.p * 0.1;

            floatRef.current?.setAttribute(
                'transform',
                `translate(0 ${floatOffset.toFixed(2)}) ${about(CX, BOTTOM, `scale(${sx.toFixed(4)} ${sy.toFixed(4)})`)}`,
            );
            turnRef.current?.setAttribute(
                'transform',
                `translate(${(look.x * 4).toFixed(2)} ${(look.y * 2).toFixed(2)}) ${about(
                    CX,
                    CY,
                    `rotate(${(look.x * 2.5).toFixed(2)}) scale(${(1 - Math.abs(look.x) * 0.025).toFixed(4)} 1)`,
                )}`,
            );
            eyesRef.current?.setAttribute(
                'transform',
                `translate(${(look.x * 12).toFixed(2)} ${(look.y * 7).toFixed(2)})`,
            );
            shineRef.current?.setAttribute(
                'transform',
                `translate(${(-look.x * 7).toFixed(2)} ${(-look.y * 3).toFixed(2)})`,
            );

            const both =
                blinkAt < 0
                    ? 1
                    : Math.min(blinkScale(time - blinkAt), blinkTwice ? blinkScale(time - blinkAt - 0.26) : 1);
            const wink = blinkScale(time - winkAt, 0.34);
            const eyeY = EYES.y + EYES.h / 2;

            leftEyeRef.current?.setAttribute(
                'transform',
                about(EYES.left + EYES.w / 2, eyeY, `scale(1 ${both.toFixed(3)})`),
            );
            rightEyeRef.current?.setAttribute(
                'transform',
                about(EYES.right + EYES.w / 2, eyeY, `scale(1 ${Math.min(both, wink).toFixed(3)})`),
            );

            const lift = (floatOffset + 5) / 10;
            shadowRef.current?.setAttribute('transform', about(CX, 210, `scale(${(1 - lift * 0.12).toFixed(3)} 1)`));
            shadowRef.current?.setAttribute('opacity', (0.34 - lift * 0.1).toFixed(3));
        };

        const tick = (now: number) => {
            const dt = Math.min(0.05, (now - (last || now)) / 1000);
            last = now;
            time += dt;

            if (!pointer && time > nextGlance) {
                const glance = GLANCES[Math.floor(Math.random() * GLANCES.length)];
                target.x = glance.x;
                target.y = glance.y;
                nextGlance = time + 1.4 + Math.random() * 2.2;
            }
            if (time > nextBlink) {
                blinkAt = time;
                blinkTwice = Math.random() < 0.25;
                nextBlink = time + 2.4 + Math.random() * 3;
            }

            look.vx += ((target.x - look.x) * 70 - look.vx * 13) * dt;
            look.vy += ((target.y - look.y) * 70 - look.vy * 13) * dt;
            look.x += look.vx * dt;
            look.y += look.vy * dt;
            squish.v += (-squish.p * 220 - squish.v * 9) * dt;
            squish.p += squish.v * dt;

            draw();
            frame = requestAnimationFrame(tick);
        };

        const start = () => {
            if (frame || still) return;
            last = 0;
            frame = requestAnimationFrame(tick);
        };
        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };

        const observer = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()));
        observer.observe(el);

        const onMove = (event: PointerEvent) => {
            if (!followPointer) return;
            const rect = el.getBoundingClientRect();
            pointer = true;
            target.x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2.4));
            target.y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2.4));
        };
        const onLeave = () => {
            pointer = false;
            target.x = 0;
            target.y = 0;
            nextGlance = time + 1.2;
        };
        const onDown = () => {
            squish.p = 0.9;
            squish.v = 0;
            winkAt = time + 0.12;
            if (still) {
                start();
                window.setTimeout(stop, 1200);
            }
        };

        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);
        el.addEventListener('pointerdown', onDown);
        draw();

        return () => {
            stop();
            observer.disconnect();
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
            el.removeEventListener('pointerdown', onDown);
        };
    }, [followPointer]);

    const puffs = PUFFS.map((puff, index) => <circle key={index} {...puff} />);

    const renderEye = (x: number, ref: React.RefObject<SVGGElement | null>, side: string) => {
        const pill = { x, y: EYES.y, width: EYES.w, height: EYES.h, rx: EYES.w / 2 };
        return (
            <g ref={ref}>
                <rect
                    {...pill}
                    x={x - 1.5}
                    y={EYES.y - 1}
                    width={EYES.w + 3}
                    height={EYES.h + 3}
                    rx={EYES.w / 2 + 1.5}
                    className={styles.eyeDrop}
                    filter={`url(#${id('edge')})`}
                />
                <rect {...pill} fill={`url(#${id('hole')})`} />
                <clipPath id={id(`clip-${side}`)}>
                    <rect {...pill} />
                </clipPath>
                <rect
                    {...pill}
                    y={EYES.y + 2.5}
                    className={styles.eyeShade}
                    fill="none"
                    strokeWidth="5"
                    filter={`url(#${id('edge')})`}
                    clipPath={`url(#${id(`clip-${side}`)})`}
                />
            </g>
        );
    };

    const rootClass = [styles.cloud, variant === 'admin' ? styles.adminVariant : '', background ? styles.withBg : '']
        .filter(Boolean)
        .join(' ');

    return (
        <div ref={rootRef} className={rootClass} role="img" aria-label={label}>
            <svg className={styles.svg} viewBox="0 0 240 240" aria-hidden="true">
                <defs>
                    <filter id={id('goo')} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
                        <feGaussianBlur stdDeviation="3.5" />
                        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12" />
                    </filter>
                    <filter id={id('soft')} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
                        <feGaussianBlur stdDeviation="12" />
                    </filter>
                    <filter id={id('halo')} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
                        <feGaussianBlur stdDeviation="9" />
                    </filter>
                    <filter id={id('edge')} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
                        <feGaussianBlur stdDeviation="1.6" />
                    </filter>
                    <filter id={id('shade')} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
                        <feGaussianBlur stdDeviation="5" />
                    </filter>
                    <g id={id('shape')} filter={`url(#${id('goo')})`}>
                        {puffs}
                        <rect {...CORE} />
                    </g>
                    <mask id={id('mask')} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
                        <use href={`#${id('shape')}`} fill="#fff" />
                    </mask>
                    <linearGradient id={id('frost')} x1="0" y1="50" x2="0" y2="192" gradientUnits="userSpaceOnUse">
                        <Stop offset={0} token="white" />
                        <Stop offset={1} token="frost" opacity={0.97} />
                    </linearGradient>
                    <linearGradient id={id('hole')} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset={0} token="hole-1" />
                        <Stop offset={1} token="hole-2" />
                    </linearGradient>
                </defs>

                <ellipse
                    ref={shadowRef}
                    className={styles.shadow}
                    cx={CX}
                    cy="210"
                    rx="54"
                    ry="7"
                    filter={`url(#${id('shade')})`}
                />

                <g ref={floatRef}>
                    <g ref={turnRef}>
                        <use href={`#${id('shape')}`} className={styles.halo} filter={`url(#${id('halo')})`} />
                        <use href={`#${id('shape')}`} className={styles.edge} filter={`url(#${id('edge')})`} />
                        <g mask={`url(#${id('mask')})`}>
                            <rect width="240" height="240" fill={`url(#${id('frost')})`} />
                            <g
                                filter={`url(#${id('soft')})`}
                                className={styles.tint}
                                transform={`translate(-6 18) ${about(CX, CY, 'scale(0.84 0.78)')}`}
                            >
                                {puffs}
                                <rect {...CORE} />
                            </g>
                            <ellipse
                                ref={shineRef}
                                cx="108"
                                cy="78"
                                rx="34"
                                ry="14"
                                fill="#fff"
                                opacity="0.75"
                                filter={`url(#${id('shade')})`}
                            />
                        </g>
                        <g ref={eyesRef}>
                            {renderEye(EYES.left, leftEyeRef, 'l')}
                            {renderEye(EYES.right, rightEyeRef, 'r')}
                        </g>
                    </g>
                </g>
            </svg>
        </div>
    );
};
