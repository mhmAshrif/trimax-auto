import { useEffect, useLayoutEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import BackToTopButton from '../components/BackToTopButton'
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
    if (
      location.pathname === '/' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) return

    const main = document.querySelector('.site-content')
    if (!main) return

    const sections = Array.from(main.querySelectorAll<HTMLElement>('section'))
    sections.forEach((section) => section.classList.add('route-section-reveal'))

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-revealed')
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.1 })

    sections.forEach((section) => observer.observe(section))
    return () => {
      observer.disconnect()
      sections.forEach((section) => {
        section.classList.remove('route-section-reveal', 'is-revealed')
      })
    }
  }, [location.pathname])

  return (
    <>
      <SiteHeader />
      <main className="site-content" id="home" aria-label="Main content">
        <Outlet />
      </main>
      <SiteFooter />
      {location.pathname === '/' && <BackToTopButton />}
      <WhatsAppButton />
    </>
  )
}

export default SiteLayout