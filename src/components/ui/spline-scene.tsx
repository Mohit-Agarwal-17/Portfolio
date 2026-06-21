import { Suspense, lazy } from 'react'

const Spline = lazy(() => import('@splinetool/react-spline'))

interface SplineSceneProps {
  scene: string
  className?: string
  style?: React.CSSProperties
}

export function SplineScene({ scene, className, style }: SplineSceneProps) {
  return (
    <Suspense
      fallback={
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <div style={{
            width: 28, height: 28, borderRadius: '50%',
            border: '2px solid rgba(56,189,248,0.2)',
            borderTopColor: '#38BDF8',
            animation: 'spin 0.8s linear infinite',
          }} />
        </div>
      }
    >
      <Spline scene={scene} className={className} style={style} />
    </Suspense>
  )
}
