import { useMemo, useState } from 'react'
import { resetPassword } from '../services/auth'

function ResetPassword({ onNavigate }) {
	const query = useMemo(() => new URLSearchParams(window.location.search), [])
	const initialUid = query.get('uid') || ''
	const initialToken = query.get('token') || ''

	const [password, setPassword] = useState('')
	const [confirmPassword, setConfirmPassword] = useState('')
	const [error, setError] = useState('')
	const [success, setSuccess] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)

	const isTokenAvailable = Boolean(initialUid && initialToken)

	const handleSubmit = async (event) => {
		event.preventDefault()
		setError('')
		setSuccess('')

		if (!isTokenAvailable) {
			setError('Invalid reset link. Please request a new one.')
			return
		}

		if (password.length < 6) {
			setError('Password must be at least 6 characters')
			return
		}

		if (password !== confirmPassword) {
			setError('Passwords do not match')
			return
		}

		try {
			setIsSubmitting(true)
			await resetPassword({
				uid: initialUid,
				token: initialToken,
				newPassword: password,
			})
			setSuccess('Password reset successful. Redirecting to sign in...')
			setTimeout(() => onNavigate?.('sign-in'), 1100)
		} catch (submitError) {
			setError(submitError?.message || 'Unable to reset password')
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_88%_8%,_#fde68a_0%,_#f8fafc_36%,_#e0f2fe_100%)] px-4 py-10 sm:px-6 lg:px-8">
			<div className="mx-auto max-w-lg rounded-3xl border border-white/70 bg-white/90 p-8 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.45)] sm:p-10">
				<h1 className="text-2xl font-semibold text-slate-900">Reset Password</h1>
				<p className="mt-2 text-sm text-slate-600">Set your new account password.</p>

				<form onSubmit={handleSubmit} className="mt-6 space-y-4">
					<div>
						<label className="mb-1 block text-sm font-semibold text-slate-700">New Password</label>
						<input
							type="password"
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							placeholder="Minimum 6 characters"
							className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
						/>
					</div>

					<div>
						<label className="mb-1 block text-sm font-semibold text-slate-700">Confirm New Password</label>
						<input
							type="password"
							value={confirmPassword}
							onChange={(event) => setConfirmPassword(event.target.value)}
							placeholder="Re-enter password"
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
						{isSubmitting ? 'Saving...' : 'Reset Password'}
					</button>
				</form>

				<div className="mt-5 text-sm text-slate-600">
					<button type="button" onClick={() => onNavigate?.('sign-in')} className="font-semibold text-violet-700 hover:text-violet-900">
						Back to Sign In
					</button>
				</div>
			</div>
		</main>
	)
}

export default ResetPassword
