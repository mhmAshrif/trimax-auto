import { siteConfig } from '../config/site'
import { Link } from 'react-router'
import logo from '../assets/trimax-logo-transparent.png'
import Container from './Container'
import SocialLinks from './SocialLinks'

type ContactIconName = 'email' | 'phone' | 'address' | 'hours'

function ContactIcon({ name }: { name: ContactIconName }) {
  const paths = {
    email: <><rect x="3" y="5" width="18" height="14" rx="1" /><path d="m4 7 8 6 8-6" /></>,
    phone: <><path d="M7 3.5h10v17H7z" /><path d="M10 6h4M11 17.5h2" /></>,
    address: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    hours: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  }

  return (
    <svg
      className="footer-contact-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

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

        <nav className="footer-column" aria-label="Our brands">
          <h2>Our Brands</h2>
          <ul className="footer-links">
            {siteConfig.footerBrands.map((brand) => (
              <li key={brand}>
                <Link to="/brands">{brand}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <section className="footer-column" aria-labelledby="footer-contact-heading">
          <h2 id="footer-contact-heading">Contact Info</h2>
          <ul className="footer-details">
            <li>
              <a className="footer-contact-link" href={`mailto:${siteConfig.contact.email}`}>
                <ContactIcon name="email" />
                <span>{siteConfig.contact.email}</span>
              </a>
            </li>
            {siteConfig.contact.phone.split(' / ').map((phone) => (
              <li key={phone}>
                <a className="footer-contact-link" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
                  <ContactIcon name="phone" />
                  <span>{phone}</span>
                </a>
              </li>
            ))}
            <li>
              <a
                className="footer-contact-link"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(siteConfig.contact.address)}`}
                target="_blank"
                rel="noreferrer"
              >
                <ContactIcon name="address" />
                <span>{siteConfig.contact.address}</span>
              </a>
            </li>
            <li>
              <span className="footer-contact-link">
                <ContactIcon name="hours" />
                <span>{siteConfig.contact.businessHours}</span>
              </span>
            </li>
          </ul>
        </section>

        <section className="footer-column" aria-labelledby="footer-social-heading">
          <h2 id="footer-social-heading">Social Media</h2>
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
        <p>Your Direct Importer & Trusted Wholesale Partner For Three Wheel Spare Parts</p>
      </Container>
    </footer>
  )
}

export default SiteFooter