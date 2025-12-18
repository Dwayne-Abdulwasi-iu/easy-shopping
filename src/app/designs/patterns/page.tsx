import Link from 'next/link'

export default function PatternsPage() {
  return (
    <div className="container page-main">
      <div className="page-title">Pattern Designs</div>
      <div className="hero-card">
        <p className="small-muted">Browse our unique collection of patterns and motifs.</p>
        <Link href="/designs" className="btn btn-outline">Back to All Designs</Link>
      </div>
    </div>
  )
}
