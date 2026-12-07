import Container from '../Container'
import SecondaryButton from '../SecondaryButton'
import WhatsAppButton from '../WhatsAppButton'

function ContactCallout() {
  return (
    <section className="contact-callout" aria-labelledby="contact-callout-title">
      <Container className="contact-callout-inner">
        <div>
          <p className="home-eyebrow"><span /> ENQUIRIES <span className="eyebrow-slash">/</span> TRIMAX AUTO PARTS</p>
          <h2 id="contact-callout-title">LOOKING FOR A THREE-WHEELER SPARE PART?</h2>
          <p>
            Find the right three-wheeler spare parts with Trimax Auto Parts. Explore our product range from trusted brands and get the parts you need.{' '}
            <strong>Your next part is just a message away!</strong>
          </p>
        </div>
        <div className="contact-callout-actions">
          <WhatsAppButton variant="inline" message="Hello, I would like to enquire about a three-wheeler spare part for wholesale." />
          <SecondaryButton href="/contact">Contact Us <span aria-hidden="true">↗</span></SecondaryButton>
        </div>
      </Container>
    </section>
  )
}

export default ContactCallout