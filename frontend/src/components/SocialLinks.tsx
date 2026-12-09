import { useEffect, useState } from 'react'
import { fetchPublicSocialLinks, type SocialPlatform } from '../services/socialLinks'

type SocialLinkItem = {
  label: string
  url: string
}

type SocialLinksProps = {
  items: readonly SocialLinkItem[]
  className?: string
  linkClassName?: string
  placeholderClassName?: string
}

function SocialIcon({ label }: { label: string }) {
  if (label === 'LinkedIn') {
    return (
      <svg className="social-link-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5.05 3.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM3.55 8.4h3V20h-3V8.4Zm4.9 0h2.88v1.58h.04c.4-.76 1.38-1.96 3.18-1.96 3.4 0 4.03 2.23 4.03 5.13V20h-3v-6.07c0-1.45-.03-3.31-2.02-3.31-2.03 0-2.34 1.58-2.34 3.2V20h-3V8.4Z" />
      </svg>
    )
  }

  if (label === 'Instagram') {
    return (
      <svg className="social-link-icon social-instagram-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.5" />
        <circle className="social-link-icon-dot" cx="17.5" cy="6.5" r="1.25" />
      </svg>
    )
  }

  if (label === 'Facebook') {
    return (
      <svg className="social-link-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M13.7 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.5v3h2.8v8h3.4Z" />
      </svg>
    )
  }

  if (label === 'TikTok') {
    return (
      <svg className="social-link-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12.5.2h3.9c.1 1.5.6 3 1.7 4.1 1.1 1.1 2.6 1.6 4.1 1.8v4.1c-1.4-.1-2.7-.4-3.9-1-.6-.3-1.1-.6-1.6-1v8.8c-.1 1.4-.5 2.8-1.4 3.9-1.3 1.9-3.5 3.2-5.9 3.2-1.4.1-2.9-.3-4.1-1.1-2-1.3-3.4-3.6-3.4-6-.1-1.5.4-3 1.2-4.2 1.3-2 3.7-3.3 6.1-3.4h.8v4.5c-1-.3-2.1-.2-3.1.3-.7.4-1.2 1-1.5 1.7-.2.6-.2 1.2-.1 1.8.2 1.7 2.1 3 3.8 2.7 1.1-.2 2-1.1 2.2-2.2 0-.2.1-.4.1-.6V.2Z" />
      </svg>
    )
  }

  return (
    <svg className="social-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.5 12h17M12 3c2.2 2.4 3.2 5.4 3.2 9s-1 6.6-3.2 9c-2.2-2.4-3.2-5.4-3.2-9s1-6.6 3.2-9Z" />
    </svg>
  )
}

function SocialLinks({ items, className = '', linkClassName = '', placeholderClassName = '' }: SocialLinksProps) {
  const [displayItems, setDisplayItems] = useState(items)

  useEffect(() => {
    const controller = new AbortController()
    const platformLabels: Record<SocialPlatform, string> = {
      facebook: 'Facebook',
      instagram: 'Instagram',
      linkedin: 'LinkedIn',
      tiktok: 'TikTok',
    }

    void fetchPublicSocialLinks(controller.signal)
      .then((links) => {
        const urlsByLabel = new Map(
          links.map((link) => [platformLabels[link.platform], link.url]),
        )
        setDisplayItems(
          items.map((item) => ({
            ...item,
            url: urlsByLabel.get(item.label) ?? item.url,
          })),
        )
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('Could not load social media links.', error)
        }
      })

    return () => controller.abort()
  }, [items])

  return (
    <div className={className}>
      {displayItems.map((item) => item.url ? (
        <a
          className={`social-link-content ${linkClassName}`.trim()}
          href={item.url}
          key={item.label}
          target="_blank"
          rel="noreferrer"
          aria-label={item.label}
        >
          <SocialIcon label={item.label} />
        </a>
      ) : (
        <span
          className={`social-link-content social-link-placeholder ${placeholderClassName}`.trim()}
          key={item.label}
          role="img"
          aria-label={item.label}
        >
          <SocialIcon label={item.label} />
        </span>
      ))}
    </div>
  )
}

export default SocialLinks
