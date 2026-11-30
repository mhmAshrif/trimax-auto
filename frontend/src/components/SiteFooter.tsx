import { siteConfig } from '../config/site'
import { Link } from 'react-router'
import logo from '../assets/trimax logo.png'
import Container from './Container'
import SocialLinks from './SocialLinks'

function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <Container className="footer-main">
        <div className="footer-brand">
          <Link className="footer-wordmark" to="/">
            <img className="footer-logo" src={logo} alt="Trimax Auto Parts" />
          </Link>
          <p>{siteConfig.companyDescription}</p>
        </div>

        <nav className="footer-column" aria-label="Footer navigation">
          <h2>Quick links</h2>
          <ul className="footer-links">
            {siteConfig.navigation.map((item) => (
              <li key={item.href}>
                <Link to={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <section className="footer-column" aria-labelledby="footer-contact-heading">
          <h2 id="footer-contact-heading">Contact</h2>
          <ul className="footer-details">
            <li>
              <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
            </li>
            {siteConfig.contact.phone.split(' / ').map((phone) => (
              <li key={phone}>
                <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
              </li>
            ))}
            <li>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(siteConfig.contact.address)}`}
                target="_blank"
                rel="noreferrer"
              >
                {siteConfig.contact.address}
              </a>
            </li>
          </ul>
        </section>

        <section className="footer-column" aria-labelledby="footer-social-heading">
          <h2 id="footer-social-heading">Social</h2>
          <SocialLinks
            className="footer-socials"
            linkClassName="footer-social-link"
            placeholderClassName="footer-social-placeholder"
            items={siteConfig.socialLinks}
          />
        </section>
      </Container>

      <Container className="footer-bottom">
        <p>© {new Date().getFullYear()} {siteConfig.companyName}. All rights reserved.</p>
        <p>Wholesale three-wheeler spare parts</p>
      </Container>
    </footer>
  )
}

export default SiteFooter