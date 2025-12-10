import Link from 'next/link'

export default function DesignsPage() {
	return (
		<div className="container page-main">
			<div className="page-title">Designs</div>
			<div className="hero-card">
				<p className="small-muted">Browse digital, fashion, patterns, and sketches designs.</p>
				<div className="designs-links">
					<Link href="/designs/digital" className="btn btn-outline">Digital Designs</Link>
					<Link href="/designs/fashion" className="btn btn-outline">Fashion</Link>
					<Link href="/designs/patterns" className="btn btn-outline">Patterns</Link>
					<Link href="/designs/sketches" className="btn btn-outline">Sketches</Link>
				</div>
			</div>
		</div>
	)
}
