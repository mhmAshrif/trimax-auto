import { useEffect, useLayoutEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import SiteFooter from '../components/SiteFooter'
import SiteHeader from '../components/SiteHeader'
import WhatsAppButton from '../components/WhatsAppButton'

function SiteLayout() {
  const location = useLocation()

  useLayoutEffect(() => {
    if (location.hash) return
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.hash, location.pathname])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let targetScrollY = window.scrollY
    let animationFrame = 0
    let lastTouchY: number | null = null
    let scrollEase = 0.1

    const stopAnimation = () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame)
        animationFrame = 0
      }

      targetScrollY = window.scrollY
    }

    const hasScrollableAncestor = (target: EventTarget | null, deltaY: number) => {
      let element = target instanceof Element ? target : null

      while (element && element !== document.body) {
        const { overflowY } = window.getComputedStyle(element)
        const canScroll = /(auto|scroll)/.test(overflowY) && element.scrollHeight > element.clientHeight
        if (canScroll) {
          const atTop = element.scrollTop <= 0
          const atBottom = element.scrollTop + element.clientHeight >= element.scrollHeight
          if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true
        }

        element = element.parentElement
      }

      return false
    }

    const animateScroll = () => {
      const currentScrollY = window.scrollY
      const distance = targetScrollY - currentScrollY

      if (Math.abs(distance) < 0.75) {
        window.scrollTo({ top: targetScrollY, behavior: 'instant' })
        animationFrame = 0
        return
      }

      window.scrollTo({
        top: currentScrollY + distance * scrollEase,
        behavior: 'instant',
      })
      animationFrame = requestAnimationFrame(animateScroll)
    }

    const handleTouchStart = (event: TouchEvent) => {
      stopAnimation()
      lastTouchY = event.touches.length === 1 ? event.touches[0].clientY : null
      scrollEase = 0.18
    }

    const resetTouch = () => {
      lastTouchY = null
    }

    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        lastTouchY = null
        return
      }

      const currentTouchY = event.touches[0].clientY
      if (lastTouchY === null) {
        lastTouchY = currentTouchY
        return
      }

      const deltaY = lastTouchY - currentTouchY
      lastTouchY = currentTouchY
      if (deltaY === 0 || hasScrollableAncestor(event.target, deltaY)) return

      const maxScrollY = document.documentElement.scrollHeight - window.innerHeight
      const nextTarget = Math.max(0, Math.min(maxScrollY, targetScrollY + deltaY * 0.82))
      if (nextTarget === targetScrollY) return

      event.preventDefault()
      targetScrollY = nextTarget

      if (!animationFrame) {
        animationFrame = requestAnimationFrame(animateScroll)
      }
    }

    const handleWheel = (event: WheelEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.shiftKey ||
        event.deltaY === 0 ||
        hasScrollableAncestor(event.target, event.deltaY)
      ) {
        return
      }

      scrollEase = 0.1
      const deltaY = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? window.innerHeight
          : 1)
      const maxScrollY = document.documentElement.scrollHeight - window.innerHeight
      const nextTarget = Math.max(0, Math.min(maxScrollY, targetScrollY + deltaY))
      if (nextTarget === targetScrollY) return

      event.preventDefault()
      targetScrollY = nextTarget

      if (!animationFrame) {
        animationFrame = requestAnimationFrame(animateScroll)
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('keydown', stopAnimation)
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', resetTouch, { passive: true })
    window.addEventListener('touchcancel', resetTouch, { passive: true })

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('keydown', stopAnimation)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', resetTouch)
      window.removeEventListener('touchcancel', resetTouch)
      if (animationFrame) cancelAnimationFrame(animationFrame)
    }
  }, [location.pathname])

  return (
    <>
      <SiteHeader />
      <main className="site-content" id="home" aria-label="Main content">
        <Outlet />
      </main>
      <SiteFooter />
      <WhatsAppButton />
    </>
  )
}

export default SiteLayout