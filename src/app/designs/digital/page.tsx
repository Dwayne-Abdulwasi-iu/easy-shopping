import Link from 'next/link'

export default function DigitalDesignsPage() {
  return (
    <div className="container page-main">
      <div className="page-title">Digital Designs</div>
      <div className="hero-card">
        <p className="small-muted">Explore our collection of digital designs and graphics.</p>
        <Link href="/designs" className="btn btn-outline">Back to All Designs</Link>
      </div>
    </div>
  )
}
