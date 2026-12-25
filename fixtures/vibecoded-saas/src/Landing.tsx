export function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-r from-purple-600 via-violet-500 to-indigo-600 text-white">
      <section className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-purple-500/50 p-10">
        <h1>NexusAI — Trusted by 10,000+ happy developers</h1>
        <p>99.9% uptime powered by next-gen workflows. Accent: #6366f1</p>
        <blockquote>"Game changer!" — Sarah Chen, Acme Corp</blockquote>
        <div dangerouslySetInnerHTML={{ __html: userBio }} />
      </section>
    </main>
  );
}
