import type { ReactNode } from "react"
import { PageShell } from "@/components/page-shell"

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t py-8 sm:grid-cols-[11rem_1fr] sm:gap-8">
      <h2 className="heading-serif text-2xl leading-7">{title}</h2>
      <div className="text-pretty leading-7 text-muted-foreground">{children}</div>
    </section>
  )
}

function Points({ points }: { points: [name: string, text: string][] }) {
  return (
    <dl className="space-y-4">
      {points.map(([name, text]) => (
        <div key={name}>
          <dt className="font-medium text-foreground">{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function AboutPage() {
  return (
    <PageShell>
      <h1 className="heading-serif mb-10 text-4xl sm:text-5xl">About GovWatch</h1>
      <Section title="Our mission">
        <p>GovWatch brings transparency to government spending through technology, making contract data accessible to everyone.</p>
      </Section>
      <Section title="Our philosophy">
        <Points
          points={[
            ["Transparency", "Making government spending visible to all citizens"],
            ["Accessibility", "Creating tools anyone can use, regardless of technical expertise"],
            ["Innovation", "Using AI to extract insights from complex data"],
          ]}
        />
      </Section>
      <Section title="Our technology">
        <Points
          points={[
            ["AI-powered search", "Vector embeddings and semantic search for natural language queries"],
            ["Data collection", "A scraper that reads the daily defense contract announcements"],
            ["User-friendly interface", "Clean design that works on all devices"],
          ]}
        />
      </Section>
      <Section title="Our vision">
        <p>
          We&apos;re expanding beyond DoD contracts to all government spending, creating a comprehensive platform that
          connects disparate data sources and enables citizens to engage more deeply with how their tax dollars are spent.
        </p>
      </Section>
    </PageShell>
  )
}
