import { useEffect, useState } from 'react'

function BackToTopButton() {
  const [isVisible, setIsVisible] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 320,
  )

  useEffect(() => {
    const handleScroll = () => setIsVisible(window.scrollY > 320)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  if (!isVisible) return null

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <button
      className="button button-secondary back-to-top-button"
      type="button"
      aria-label="Back to top"
      title="Back to top"
      onClick={scrollToTop}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m6 14 6-6 6 6" />
      </svg>
    </button>
  )
}

export default BackToTopButton
