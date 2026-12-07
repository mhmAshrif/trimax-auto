import { homeFeatures } from '../../data/homeFeatures'
import Container from '../Container'
import SectionHeading from '../SectionHeading'
import { FeatureIcon } from './WhyChooseUs'

function WhyChooseUsValues() {
  return (
    <section className="about-values-section" aria-labelledby="why-choose-title">
      <Container>
        <SectionHeading
          titleId="why-choose-title"
          title="WHY CHOOSE US"
          eyebrow="TRIMAX AUTO PARTS"
          description="A wholesale business focused exclusively on three-wheeler spare parts."
        />
        <div className="about-values-grid">
          {homeFeatures.map((feature, index) => (
            <article className="about-value-card" key={feature.id}>
              <span className="about-value-icon" aria-hidden="true">
                <FeatureIcon icon={feature.icon} />
              </span>
              <span className="about-value-index">{String(index + 1).padStart(2, '0')}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

export default WhyChooseUsValues
