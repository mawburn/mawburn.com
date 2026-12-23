interface MarkdownContentProps extends React.HTMLAttributes<HTMLDivElement> {
  html: string
}

/** Rendered Markdown, styled in markdown.css. */
export function MarkdownContent({ html, className, ...props }: MarkdownContentProps) {
  return (
    <div
      className={['markdown', className].filter(Boolean).join(' ')}
      dangerouslySetInnerHTML={{ __html: html }}
      {...props}
    />
  )
}
