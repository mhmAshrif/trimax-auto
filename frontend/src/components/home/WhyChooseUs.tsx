import { useEffect, useRef } from 'react'
import { homeFeatures } from '../../data/homeFeatures'
import Container from '../Container'
import SectionHeading from '../SectionHeading'
import type { HomeFeature } from '../../data/homeFeatures'

export function FeatureIcon({ icon }: { icon: HomeFeature['icon'] }) {
  const paths = {
    'shield-check': <><path d="M12 3 19 6v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    'package-check': <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4.3 7.6 7.7 4.3 7.7-4.3M12 12v9" /><path d="m9 8.5 6-3.4M9 15l2 2 4-4" /></>,
    handshake: <><path d="m8 12 2.5 2.5a2 2 0 0 0 2.8 0L16 12" /><path d="m3 9 4-4 4 2h3l4-2 4 4-3 3-3-2-3 3-3-3-3 2-4-3Z" /><path d="m4 10-2 2 4 4 2-2M20 10l2 2-4 4-2-2" /></>,
    truck: <><path d="M2 5h12v12H2zM14 9h4l4 4v4h-8" /><circle cx="7" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
    'search-check': <><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5M7.5 10.5l2 2 4-4" /></>,
    'message-circle': <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /><path d="M8 12h8" /></>,
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {paths[icon]}
    </svg>
  )
}

function WhyChooseUs() {
  const featureGridRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const featureGrid = featureGridRef.current
    if (
      !featureGrid ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return

    const cards = Array.from(featureGrid.querySelectorAll<HTMLElement>('.feature-card'))
    featureGrid.classList.add('feature-grid--reveal')

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-revealed')
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.2 })

    cards.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [])

  return (
    <section className="features-section" id="services" aria-labelledby="features-title">
      <Container>
        <SectionHeading
          title="WHY WE CHOOSE TRIMAX AUTO PARTS?"
          titleId="features-title"
          eyebrow="TRIMAX ADVANTAGES"
          description="A clear wholesale focus, with product information available through direct enquiry."
        />
        <div className="feature-grid" ref={featureGridRef}>
          {homeFeatures.map((feature, index) => (
            <article className="feature-card" key={feature.id}>
              <div className="feature-icon"><FeatureIcon icon={feature.icon} /></div>
              <span className="feature-index">0{index + 1}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

export default WhyChooseUs