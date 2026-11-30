import Container from '../Container'
import SecondaryButton from '../SecondaryButton'
import WhatsAppButton from '../WhatsAppButton'

function ContactCallout() {
  return (
    <section className="contact-callout" aria-labelledby="contact-callout-title">
      <Container className="contact-callout-inner">
        <div>
          <p className="home-eyebrow"><span /> ENQUIRIES <span className="eyebrow-slash">/</span> TRIMAX AUTO</p>
          <h2 id="contact-callout-title">LOOKING FOR A THREE-WHEELER PART?</h2>
          <p>Contact Trimax Auto with your wholesale enquiry. Product details and current availability can be confirmed directly.</p>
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