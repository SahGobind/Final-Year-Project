import { useCallback, useEffect, useState } from 'react'
import { listResumes, deleteResume, duplicateResume, exportResume } from '../services/api'

function ResumeHistory({ userId }) {
	const [resumes, setResumes] = useState([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')

	const loadResumes = useCallback(async () => {
		setLoading(true)
		try {
			const data = await listResumes(userId)
			setResumes(Array.isArray(data) ? data : data.results || [])
		} catch {
			setError('Failed to load resume history')
		} finally {
			setLoading(false)
		}
	}, [userId])

	const computeScore = (resume) => {
		let score = 0
		// contact info
		if (resume.email) score += 10
		if (resume.title) score += 5

		// skills
		let skills = 0
		if (Array.isArray(resume.skills)) skills = resume.skills.length
		else if (typeof resume.skills === 'string') skills = resume.skills.split(',').map(s => s.trim()).filter(Boolean).length
		if (skills >= 3) score += 15
		if (skills >= 8) score += 5

		// experience
		let expCount = 0
		if (Array.isArray(resume.experience)) expCount = resume.experience.length
		else if (typeof resume.experience === 'string') expCount = resume.experience.split('\n').map(s => s.trim()).filter(Boolean).length
		if (expCount >= 1) score += 20
		if (expCount >= 3) score += 10

		// education
		let eduCount = 0
		if (Array.isArray(resume.education)) eduCount = resume.education.length
		else if (typeof resume.education === 'string') eduCount = resume.education.split('\n').map(s => s.trim()).filter(Boolean).length
		if (eduCount >= 1) score += 15

		// summary
		if (resume.summary || resume.professionalSummary) score += 20

		return Math.min(100, Math.round(score))
	}

	useEffect(() => {
		loadResumes()
	}, [loadResumes])

	const handleDelete = async (id) => {
		if (!window.confirm('Are you sure you want to delete this resume?')) return

		try {
			await deleteResume(id)
			setResumes(resumes.filter((r) => r.id !== id))
		} catch {
			setError('Failed to delete resume')
		}
	}

	const handleDuplicate = async (id) => {
		try {
			const newResume = await duplicateResume(id)
			setResumes([newResume, ...resumes])
		} catch {
			setError('Failed to duplicate resume')
		}
	}

	const handleExport = async (id, format) => {
		try {
			const data = await exportResume(id, format)
			if (format === 'json') {
				const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' })
				downloadFile(blob, `resume-${id}.json`)
			} else {
				const blob = new Blob([data.content], { type: 'text/plain' })
				downloadFile(blob, `resume-${id}.txt`)
			}
		} catch {
			setError('Failed to export resume')
		}
	}

	const downloadFile = (blob, filename) => {
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = filename
		document.body.appendChild(a)
		a.click()
		document.body.removeChild(a)
		URL.revokeObjectURL(url)
	}

	if (loading) return <div className="text-center text-slate-500">Loading resumes...</div>

	return (
		<div className="space-y-4">
			{error && (
				<div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
					{error}
				</div>
			)}

			{resumes.length === 0 ? (
				<div className="text-center py-8 text-slate-500">
					No resumes yet. Create your first resume to get started!
				</div>
			) : (
				<div className="space-y-3">
					{resumes.map((resume) => (
						<div key={resume.id} className="rounded-lg border border-slate-200 bg-white p-4">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-4 flex-1">
									{/* Score circle */}
									<div className="relative h-12 w-12 flex-shrink-0">
										{(() => {
											const s = computeScore(resume)
											const dash = Math.round((2.827 * s))
											return (
												<svg viewBox="0 0 100 100" className="h-full w-full">
													<circle cx="50" cy="50" r="45" fill="none" stroke="#f1f5f9" strokeWidth="8" />
													<circle
														cx="50"
														cy="50"
														r="45"
														fill="none"
														stroke="#06b6d4"
														strokeWidth="8"
														strokeDasharray={`${dash} 282.7`}
														strokeLinecap="round"
														transform="rotate(-90 50 50)"
													/>
													<text x="50" y="56" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">
														{s}%
													</text>
												</svg>
											)
										})()}
									</div>
									<div>
										<h3 className="font-semibold text-slate-900">{resume.title}</h3>
										<p className="text-xs text-slate-500">
											v{resume.version} • Updated{' '}
											{new Date(resume.updated_at).toLocaleDateString()}
										</p>
									</div>
								</div>
								{resume.is_primary && (
									<span className="ml-2 inline-flex rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
										Primary
									</span>
								)}
							</div>

							<div className="mt-3 flex flex-wrap gap-2">
								<button
									onClick={() => handleExport(resume.id, 'json')}
									className="text-xs rounded bg-blue-50 px-2.5 py-1.5 text-blue-600 hover:bg-blue-100"
								>
									💾 JSON
								</button>
								<button
									onClick={() => handleExport(resume.id, 'text')}
									className="text-xs rounded bg-blue-50 px-2.5 py-1.5 text-blue-600 hover:bg-blue-100"
								>
									📄 Text
								</button>
								<button
									onClick={() => handleDuplicate(resume.id)}
									className="text-xs rounded bg-indigo-50 px-2.5 py-1.5 text-indigo-600 hover:bg-indigo-100"
								>
									📋 Duplicate
								</button>
								<button
									onClick={() => handleDelete(resume.id)}
									className="ml-auto text-xs rounded bg-rose-50 px-2.5 py-1.5 text-rose-600 hover:bg-rose-100"
								>
									🗑️ Delete
								</button>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	)
}

export default ResumeHistory
