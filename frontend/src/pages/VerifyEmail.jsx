import { useEffect, useMemo, useState } from 'react'
import { verifyUserEmail } from '../services/auth'

function VerifyEmail({ onNavigate }) {
	const query = useMemo(() => new URLSearchParams(window.location.search), [])
	const token = query.get('token') || ''
	const [status, setStatus] = useState('verifying')
	const [message, setMessage] = useState('Verifying your email...')

	useEffect(() => {
		let isMounted = true

		const runVerification = async () => {
			if (!token) {
				if (isMounted) {
					setStatus('error')
					setMessage('Verification token is missing. Please request a new verification email.')
				}
				return
			}

			try {
				await verifyUserEmail({ token })
				if (isMounted) {
					setStatus('success')
					setMessage('Email verified successfully. Redirecting to sign in...')
					setTimeout(() => onNavigate?.('sign-in'), 1200)
				}
			} catch (error) {
				if (isMounted) {
					setStatus('error')
					setMessage(error?.message || 'Verification failed. The link may be expired.')
				}
			}
		}

		runVerification()
		return () => {
			isMounted = false
		}
	}, [onNavigate, token])

	const alertClass =
		status === 'success'
			? 'border-emerald-200 bg-emerald-50 text-emerald-700'
			: status === 'error'
			? 'border-rose-200 bg-rose-50 text-rose-700'
			: 'border-sky-200 bg-sky-50 text-sky-700'

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_18%_8%,_#bfdbfe_0%,_#f8fafc_35%,_#ddd6fe_100%)] px-4 py-10 sm:px-6 lg:px-8">
			<div className="mx-auto max-w-xl rounded-3xl border border-white/70 bg-white/90 p-8 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.45)] sm:p-10">
				<h1 className="text-2xl font-semibold text-slate-900">Email Verification</h1>
				<p className="mt-2 text-sm text-slate-600">Complete verification to secure your account.</p>

				<p className={`mt-6 rounded-xl border px-4 py-3 text-sm ${alertClass}`}>{message}</p>

				<div className="mt-5 text-sm text-slate-600">
					<button type="button" onClick={() => onNavigate?.('sign-in')} className="font-semibold text-violet-700 hover:text-violet-900">
						Back to Sign In
					</button>
				</div>
			</div>
		</main>
	)
}

export default VerifyEmail
