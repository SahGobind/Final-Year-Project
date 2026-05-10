import { useMemo, useState } from 'react'

function Preview({ resume }) {
	const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
	const [pdfError, setPdfError] = useState('')

	const skillTags = useMemo(() => {
		return resume.skills
			.split(',')
			.map((skill) => skill.trim())
			.filter(Boolean)
	}, [resume.skills])

	const experienceLines = useMemo(() => {
		return resume.experience
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean)
	}, [resume.experience])

	const handleDownloadPdf = async () => {
		setIsGeneratingPdf(true)
		setPdfError('')

		const safeName = (resume.name || 'resume').trim().replace(/\s+/g, '_').toLowerCase()

		try {
			const { jsPDF } = await import('jspdf')
			const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
			const pageWidth = doc.internal.pageSize.getWidth()
			const pageHeight = doc.internal.pageSize.getHeight()
			const margin = 48
			const contentWidth = pageWidth - margin * 2
			let y = margin

			const ensurePageSpace = (requiredHeight = 20) => {
				if (y + requiredHeight > pageHeight - margin) {
					doc.addPage()
					y = margin
				}
			}

			const writeRule = () => {
				ensurePageSpace(16)
				doc.setDrawColor(220, 226, 235)
				doc.line(margin, y, pageWidth - margin, y)
				y += 14
			}

			const writeHeading = (text) => {
				ensurePageSpace(36)
				doc.setFont('helvetica', 'bold')
				doc.setFontSize(26)
				doc.text(text, pageWidth / 2, y, { align: 'center' })
				y += 24
			}

			const writeSubHeading = (text) => {
				if (!text) return
				ensurePageSpace(20)
				doc.setFont('helvetica', 'normal')
				doc.setTextColor(71, 85, 105)
				doc.setFontSize(10)
				doc.text(text, pageWidth / 2, y, { align: 'center' })
				y += 16
				doc.setTextColor(0, 0, 0)
			}

			const writeSectionTitle = (text) => {
				ensurePageSpace(20)
				doc.setFont('helvetica', 'bold')
				doc.setFontSize(11)
				doc.text(text, margin, y)
				y += 12
				writeRule()
			}

			const writeParagraph = (text) => {
				const lines = doc.splitTextToSize(text || '-', contentWidth)
				ensurePageSpace(lines.length * 14)
				doc.setFont('helvetica', 'normal')
				doc.setFontSize(11)
				doc.text(lines, margin, y)
				y += lines.length * 14 + 8
			}

			const writeBullets = (items) => {
				if (!items.length) {
					writeParagraph('No details provided')
					return
				}

				items.forEach((item) => {
					const bulletText = item.startsWith('-') ? item.slice(1).trim() : item
					const lines = doc.splitTextToSize(bulletText || '-', contentWidth - 14)
					ensurePageSpace(lines.length * 14)
					doc.setFont('helvetica', 'normal')
					doc.setFontSize(11)
					doc.text('•', margin, y)
					doc.text(lines, margin + 12, y)
					y += lines.length * 14 + 6
				})
				y += 4
			}

			writeHeading(resume.name || 'Your Name')
			writeSubHeading('Professional Resume')
			writeRule()

			const contactParts = [resume.email, resume.phone, resume.portfolio].filter(Boolean)
			if (contactParts.length) {
				writeSubHeading(contactParts.join('  |  '))
				writeRule()
			}

			writeSectionTitle('Skills')
			writeParagraph(skillTags.length ? skillTags.join(' • ') : 'No skills provided')
			writeSectionTitle('Experience')
			writeBullets(experienceLines)

			doc.save(`${safeName}.pdf`)
		} catch (error) {
			setPdfError(error?.message || 'Failed to generate PDF. Please try again.')
		} finally {
			setIsGeneratingPdf(false)
		}
	}

	return (
		<article className="rounded-3xl border border-slate-900/10 bg-slate-950 p-6 text-slate-100 shadow-[0_18px_44px_-18px_rgba(15,23,42,0.6)] sm:p-8">
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-semibold text-white">Live Preview</h2>
				<div className="flex items-center gap-2">
					<span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
						Real-time
					</span>
					<button
						type="button"
						onClick={handleDownloadPdf}
						disabled={isGeneratingPdf}
						className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-70"
					>
						{isGeneratingPdf ? 'Generating PDF...' : 'Download PDF'}
					</button>
				</div>
			</div>

			{pdfError ? <p className="mt-3 text-sm text-rose-300">{pdfError}</p> : null}

			<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-7 text-slate-800">
				<header className="border-b border-slate-200 pb-5">
					<p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
						Professional Resume
					</p>
					<h3 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
						{resume.name || 'Your Name'}
					</h3>
				</header>

				<section className="mt-6">
					<h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
						Skills
					</h4>
					<div className="mt-3 flex flex-wrap gap-2">
						{skillTags.length > 0 ? (
							skillTags.map((skill) => (
								<span
									key={skill}
									className="rounded-md border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
								>
									{skill}
								</span>
							))
						) : (
							<p className="text-sm text-slate-500">Add skills to populate this section.</p>
						)}
					</div>
				</section>

				<section className="mt-7">
					<h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
						Experience
					</h4>
					<div className="mt-3 space-y-2">
						{experienceLines.length > 0 ? (
							experienceLines.map((line, index) => (
								<p key={`${line}-${index}`} className="text-sm leading-relaxed text-slate-700">
									{line}
								</p>
							))
						) : (
							<p className="text-sm text-slate-500">Add experience to populate this section.</p>
						)}
					</div>
				</section>
			</div>
		</article>
	)
}

export default Preview
