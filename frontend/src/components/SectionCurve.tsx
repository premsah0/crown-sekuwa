import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion'
import { useRef } from 'react'

export type SectionCurveVariant = 'gentle' | 'wave' | 'arch'

interface SectionCurveProps {
  /** Solid background color of the section directly below this divider. */
  fill: string
  flip?: boolean
  variant?: SectionCurveVariant
  className?: string
}

interface VariantPaths {
  backStroke: string
  midStroke: string
  frontStroke: string
}

// Seamless periodic Cubic Beziers (period = 1440px, total viewBox width = 2880px)
// so translate3d(-50%, 0, 0) loops with exact C1 continuity and zero seams.
const VARIANT_PATHS: Record<SectionCurveVariant, VariantPaths> = {
  gentle: {
    backStroke:
      'M0,48 C360,8 1080,88 1440,48 C1800,8 2520,88 2880,48',
    midStroke:
      'M0,58 C360,94 1080,22 1440,58 C1800,94 2520,22 2880,58',
    frontStroke:
      'M0,66 C360,28 1080,104 1440,66 C1800,28 2520,104 2880,66',
  },
  wave: {
    backStroke:
      'M0,46 C240,4 480,88 720,46 C960,4 1200,88 1440,46 C1680,4 1920,88 2160,46 C2400,4 2640,88 2880,46',
    midStroke:
      'M0,58 C240,104 480,12 720,58 C960,104 1200,12 1440,58 C1680,104 1920,12 2160,58 C2400,104 2640,12 2880,58',
    frontStroke:
      'M0,66 C240,22 480,108 720,66 C960,22 1200,108 1440,66 C1680,22 1920,108 2160,66 C2400,22 2640,108 2880,66',
  },
  arch: {
    backStroke:
      'M0,76 C360,76 540,10 720,10 C900,10 1080,76 1440,76 C1800,76 1980,10 2160,10 C2340,10 2520,76 2880,76',
    midStroke:
      'M0,84 C360,84 540,22 720,22 C900,22 1080,84 1440,84 C1800,84 1980,22 2160,22 C2340,22 2520,84 2880,84',
    frontStroke:
      'M0,90 C360,90 540,34 720,34 C900,34 1080,90 1440,90 C1800,90 1980,34 2160,34 C2340,34 2520,90 2880,90',
  },
}

function closeFillPath(strokePath: string): string {
  return `${strokePath} L2880,120 L0,120 Z`
}

export function SectionCurve({
  fill,
  flip = false,
  variant = 'gentle',
  className = '',
}: SectionCurveProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const shouldReduceMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  })

  // Organic multi-layer scroll parallax & subtle vertical crest flex
  const backY = useTransform(scrollYProgress, [0, 1], [10, -10])
  const midY = useTransform(scrollYProgress, [0, 1], [6, -6])
  const frontScaleY = useTransform(scrollYProgress, [0, 0.5, 1], [1.14, 0.96, 1.08])

  const paths = VARIANT_PATHS[variant]

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`group relative z-10 -mb-px h-10 w-full overflow-hidden leading-none sm:h-12 md:h-14 ${
        flip ? 'rotate-180' : ''
      } ${className}`}
    >
      {/* Back Layer — Translucent warm gold shimmer drifting slowly left (28s) */}
      <motion.div
        style={shouldReduceMotion ? undefined : { y: backY }}
        className="pointer-events-none absolute inset-0"
      >
        <svg
          viewBox="0 0 2880 120"
          preserveAspectRatio="none"
          className="wave-layer-back block h-full w-[200%] max-w-none"
        >
          <path
            d={closeFillPath(paths.backStroke)}
            fill="rgba(212, 175, 55, 0.04)"
          />
          <path
            d={paths.backStroke}
            fill="none"
            stroke="#D4AF37"
            strokeOpacity="0.08"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </motion.div>

      {/* Mid Layer — Soft tinted ribbon drifting reverse right (19s) */}
      <motion.div
        style={shouldReduceMotion ? undefined : { y: midY }}
        className="pointer-events-none absolute inset-0"
      >
        <svg
          viewBox="0 0 2880 120"
          preserveAspectRatio="none"
          className="wave-layer-mid block h-full w-[200%] max-w-none"
        >
          <path
            d={closeFillPath(paths.midStroke)}
            fill={fill}
            fillOpacity="0.35"
          />
          <path
            d={paths.midStroke}
            fill="none"
            stroke="#D4AF37"
            strokeOpacity="0.12"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </motion.div>

      {/* Front Layer — Solid target color with glowing burnished gold crest */}
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : { scaleY: frontScaleY, transformOrigin: 'bottom center' }
        }
        className="pointer-events-none absolute inset-0"
      >
        <svg
          viewBox="0 0 2880 120"
          preserveAspectRatio="none"
          className="wave-layer-front block h-full w-[200%] max-w-none"
        >
          <path d={closeFillPath(paths.frontStroke)} fill={fill} />
          <path
            d={paths.frontStroke}
            fill="none"
            stroke="#D4AF37"
            strokeOpacity="0.18"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="transition-opacity duration-500 group-hover:opacity-100"
          />
        </svg>
      </motion.div>
    </div>
  )
}

export default SectionCurve
