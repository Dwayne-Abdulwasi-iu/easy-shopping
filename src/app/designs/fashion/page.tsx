import Link from 'next/link'

export default function FashionDesignsPage() {
  return (
    <div className="container page-main">
      <div className="page-title">Fashion Designs</div>
      <div className="hero-card">
        <p className="small-muted">Discover the latest fashion designs and trends.</p>
        <Link href="/designs" className="btn btn-outline">Back to All Designs</Link>
      </div>
    </div>
  )
}
