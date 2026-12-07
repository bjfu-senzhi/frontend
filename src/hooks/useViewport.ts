import { useEffect, useState } from 'react'

export interface ViewportState {
  width: number
  height: number
  isMobile: boolean
  isCompactMobile: boolean
}

function readViewport(): ViewportState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      isMobile: false,
      isCompactMobile: false,
    }
  }

  const width = window.innerWidth
  const height = window.innerHeight
  return {
    width,
    height,
    isMobile: width < 768,
    isCompactMobile: width <= 390,
  }
}

export function useViewport(): ViewportState {
  const [viewport, setViewport] = useState<ViewportState>(readViewport)

  useEffect(() => {
    const handleResize = () => {
      setViewport(readViewport())
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return viewport
}
