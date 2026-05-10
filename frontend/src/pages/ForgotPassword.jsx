import { useState } from 'react'
import { sendPasswordResetLink } from '../services/auth'

function ForgotPassword({ onNavigate }) {
	const [email, setEmail] = useState('')
	const [error, setError] = useState('')
	const [success, setSuccess] = useState('')
	const [resetLink, setResetLink] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)

	const handleSubmit = async (event) => {
		event.preventDefault()
		setError('')
		setSuccess('')
		setResetLink('')

		if (!email.trim()) {
			setError('Please enter your email address')
			return
		}

		try {
			setIsSubmitting(true)
			const response = await sendPasswordResetLink({ email })
			setSuccess(response?.message || 'If account exists, reset link has been sent.')
			if (response?.reset_link) {
				setResetLink(response.reset_link)
			}
		} catch (submitError) {
			setError(submitError?.message || 'Unable to process request')
		} finally {
			setIsSubmitting(false)
		}
	}

	const handleOpenResetFromDebugLink = () => {
		if (!resetLink) return
		try {
			const parsed = new URL(resetLink)
			window.history.replaceState({}, '', `${parsed.pathname}${parsed.search}`)
			onNavigate?.('reset-password')
		} catch {
			setError('Reset link generated, but could not auto-open it.')
		}
	}

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_12%_12%,_#dbeafe_0%,_#f8fafc_40%,_#dcfce7_100%)] px-4 py-10 sm:px-6 lg:px-8">
			<div className="mx-auto max-w-lg rounded-3xl border border-white/70 bg-white/90 p-8 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.45)] sm:p-10">
				<h1 className="text-2xl font-semibold text-slate-900">Forgot Password</h1>
				<p className="mt-2 text-sm text-slate-600">Enter your account email to get a reset link.</p>

				<form onSubmit={handleSubmit} className="mt-6 space-y-4">
					<div>
						<label className="mb-1 block text-sm font-semibold text-slate-700">Email</label>
						<input
							type="email"
							value={email}
							onChange={(event) => setEmail(event.target.value)}
							placeholder="you@example.com"
							className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
						/>
					</div>

					{error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
					{success ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p> : null}

					<button
						type="submit"
						disabled={isSubmitting}
						className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
					>
						{isSubmitting ? 'Processing...' : 'Send Reset Link'}
					</button>
				</form>

				{resetLink ? (
					<button
						type="button"
						onClick={handleOpenResetFromDebugLink}
						className="mt-4 w-full rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
					>
						Open Reset Link
					</button>
				) : null}

				<div className="mt-5 text-sm text-slate-600">
					<button type="button" onClick={() => onNavigate?.('sign-in')} className="font-semibold text-violet-700 hover:text-violet-900">
						Back to Sign In
					</button>
				</div>
			</div>
		</main>
	)
}

export default ForgotPassword
