import { useState } from 'react'

import { BlueskyIcon } from './icons/BlueskyIcon'
import { LinkedInIcon } from './icons/LinkedInIcon'
import { LinkIcon } from './icons/LinkIcon'
import { RedditIcon } from './icons/RedditIcon'
import { TwitterIcon } from './icons/TwitterIcon'

const buttonClass =
  'grid size-11 cursor-pointer place-items-center text-muted transition-colors hover:text-text'

interface ShareButtonsProps {
  url: string
  title: string
}

export function ShareButtons({ url, title }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Silently fail - clipboard access may be restricted
    }
  }

  const handleShare = (platform: 'twitter' | 'linkedin' | 'bluesky' | 'reddit') => {
    let shareUrl = ''
    const encodedUrl = encodeURIComponent(url)
    const encodedTitle = encodeURIComponent(title)

    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`
        break
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
        break
      case 'bluesky':
        shareUrl = `https://bsky.app/intent/compose?text=${encodedTitle}%20${encodedUrl}`
        break
      case 'reddit':
        shareUrl = `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`
        break
    }

    window.open(shareUrl, '_blank', 'width=600,height=400,toolbar=0,menubar=0')
  }

  return (
    <div className="-ml-3 flex flex-wrap">
      <button
        onClick={() => handleShare('reddit')}
        className={buttonClass}
        aria-label="Share on Reddit"
      >
        <RedditIcon className="size-[1.125rem]" />
      </button>

      <button
        onClick={() => handleShare('linkedin')}
        className={buttonClass}
        aria-label="Share on LinkedIn"
      >
        <LinkedInIcon className="size-[1.125rem]" />
      </button>

      <button
        onClick={() => handleShare('bluesky')}
        className={buttonClass}
        aria-label="Share on Bluesky"
      >
        <BlueskyIcon className="size-[1.125rem]" />
      </button>

      <button
        onClick={() => handleShare('twitter')}
        className={buttonClass}
        aria-label="Share on Twitter"
      >
        <TwitterIcon className="size-[1.125rem]" />
      </button>

      <button
        onClick={handleCopy}
        className={`relative ${buttonClass}`}
        aria-label="Copy link to clipboard"
      >
        <LinkIcon className="size-[1.125rem]" />
        {copied && (
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-text px-2 py-1 text-sm text-ground">
            URL Copied!
          </span>
        )}
      </button>
    </div>
  )
}
