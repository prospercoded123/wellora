// Question and tiles from docs/design/copy/public/02-hero.md
const topics = ['Stress', 'Low mood', 'Worry or anxiety', 'Relationships', 'Work or study', 'Not sure yet']

const slug = (t: string) => t.toLowerCase().replace(/\s+/g, '-')

export default function TopicTiles() {
  return (
    <section aria-labelledby="talk-about" className="relative">
      <h2 id="talk-about" className="text-[24px] font-normal leading-tight text-on-ink">
        What would you like to talk about?
      </h2>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {topics.map(topic => (
          <li key={topic}>
            {/* Each tile opens the guided questions with this answer picked. */}
            <a
              href={`#start?topic=${slug(topic)}`}
              className="pill-fill flex h-14 items-center justify-center rounded-tile bg-on-ink px-4 text-center text-[16px] font-medium text-ink"
            >
              <span className="pill-label">
                <span>{topic}</span>
                <span aria-hidden="true">{topic}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a
        href="#find"
        className="mt-5 inline-block font-medium text-on-ink underline decoration-on-ink/60 underline-offset-4 hover:decoration-on-ink"
      >
        Or browse every practitioner
      </a>
    </section>
  )
}
