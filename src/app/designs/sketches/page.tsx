import Link from 'next/link'

export default function SketchesPage() {
  return (
    <div className="container page-main">
      <div className="page-title">Sketches & Drawings</div>
      <div className="hero-card">
        <p className="small-muted">View our collection of hand-drawn sketches and illustrations.</p>
        <Link href="/designs" className="btn btn-outline">Back to All Designs</Link>
      </div>
    </div>
  )
}
