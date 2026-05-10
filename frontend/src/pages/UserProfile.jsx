import { useEffect, useMemo, useState } from 'react'
import { getUserProfile, updateUserProfile } from '../services/api'
import { logoutAllUserSessions, setCurrentUser, signOutUser } from '../services/auth'

const defaultForm = {
	first_name: '',
	last_name: '',
	phone: '',
	location: '',
	headline: '',
	bio: '',
	linkedin_url: '',
	website_url: '',
}

function UserProfile({ currentUser, onNavigate, onUserUpdate }) {
	const [form, setForm] = useState(defaultForm)
	const [photoFile, setPhotoFile] = useState(null)
	const [photoPreview, setPhotoPreview] = useState('')
	const [removePhoto, setRemovePhoto] = useState(false)
	const [showRemovePhotoModal, setShowRemovePhotoModal] = useState(false)
	const [email, setEmail] = useState('')
	const [resumeCount, setResumeCount] = useState(0)
	const [isLoading, setIsLoading] = useState(true)
	const [isSaving, setIsSaving] = useState(false)
	const [isSessionActionPending, setIsSessionActionPending] = useState(false)
	const [emailVerified, setEmailVerified] = useState(false)
	const [profileCompleteness, setProfileCompleteness] = useState({ score: 0, completed: 0, total: 0, items: [] })
	const [error, setError] = useState('')
	const [success, setSuccess] = useState('')

	const userId = currentUser?.id

	useEffect(() => {
		if (!userId) {
			onNavigate?.('sign-in')
			return
		}

		const loadProfile = async () => {
			try {
				setIsLoading(true)
				setError('')
				const data = await getUserProfile(userId)
				setEmail(data.email || '')
				setResumeCount(data.resume_count || 0)
				setEmailVerified(Boolean(data.profile?.email_verified))
				setProfileCompleteness(data.profile_completeness || { score: 0, completed: 0, total: 0, items: [] })
				setForm({
					first_name: data.first_name || '',
					last_name: data.last_name || '',
					phone: data.profile?.phone || '',
					location: data.profile?.location || '',
					headline: data.profile?.headline || '',
					bio: data.profile?.bio || '',
					linkedin_url: data.profile?.linkedin_url || '',
					website_url: data.profile?.website_url || '',
				})
				setPhotoPreview(data.profile?.profile_photo_url || '')
				setPhotoFile(null)
				setRemovePhoto(false)
			} catch (loadError) {
				setError(loadError?.response?.data?.detail || loadError?.message || 'Unable to load profile')
			} finally {
				setIsLoading(false)
			}
		}

		loadProfile()
	}, [onNavigate, userId])

	const displayName = useMemo(() => {
		const fullName = `${form.first_name} ${form.last_name}`.trim()
		return fullName || currentUser?.name || 'User'
	}, [currentUser?.name, form.first_name, form.last_name])

	const handleChange = (field, value) => {
		setForm((prev) => ({ ...prev, [field]: value }))
		if (success) {
			setSuccess('')
		}
	}

	const handlePhotoChange = (event) => {
		const file = event.target.files?.[0]
		if (!file) {
			return
		}

		if (!file.type.startsWith('image/')) {
			setError('Please select a valid image file.')
			return
		}

		setError('')
		setPhotoFile(file)
		setPhotoPreview(URL.createObjectURL(file))
		setRemovePhoto(false)
		if (success) {
			setSuccess('')
		}
	}

	const handleRemovePhoto = () => {
		setShowRemovePhotoModal(true)
	}

	const confirmRemovePhoto = () => {
		setPhotoFile(null)
		setPhotoPreview('')
		setRemovePhoto(true)
		setError('')
		setShowRemovePhotoModal(false)
		if (success) {
			setSuccess('')
		}
	}

	const cancelRemovePhoto = () => {
		setShowRemovePhotoModal(false)
	}

	const handleSubmit = async (event) => {
		event.preventDefault()
		setError('')
		setSuccess('')

		if (!userId) {
			setError('User session not found. Please sign in again.')
			return
		}

		try {
			setIsSaving(true)
			const payload = new FormData()
			payload.append('first_name', form.first_name)
			payload.append('last_name', form.last_name)
			payload.append('phone', form.phone)
			payload.append('location', form.location)
			payload.append('headline', form.headline)
			payload.append('bio', form.bio)
			payload.append('linkedin_url', form.linkedin_url)
			payload.append('website_url', form.website_url)
			if (photoFile) {
				payload.append('profile_photo', photoFile)
			}
			if (removePhoto) {
				payload.append('remove_profile_photo', 'true')
			}
			const data = await updateUserProfile(userId, payload)
			const updatedUser = {
				...currentUser,
				name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
				first_name: data.first_name || '',
				last_name: data.last_name || '',
				email: data.email || currentUser?.email,
				profile: data.profile || {},
			}
			setCurrentUser(updatedUser)
			onUserUpdate?.(updatedUser)
			setPhotoPreview(data.profile?.profile_photo_url || photoPreview)
			setEmailVerified(Boolean(data.profile?.email_verified))
			setProfileCompleteness(data.profile_completeness || profileCompleteness)
			setPhotoFile(null)
			setRemovePhoto(false)
			setSuccess('Profile updated successfully.')
		} catch (saveError) {
			const apiErrors = saveError?.response?.data
			if (apiErrors && typeof apiErrors === 'object' && !Array.isArray(apiErrors)) {
				const firstError = Object.values(apiErrors)[0]
				setError(Array.isArray(firstError) ? firstError[0] : 'Unable to update profile')
			} else {
				setError(saveError?.response?.data?.detail || saveError?.message || 'Unable to update profile')
			}
		} finally {
			setIsSaving(false)
		}
	}

	const handleLogoutAllSessions = async () => {
		try {
			setIsSessionActionPending(true)
			setError('')
			setSuccess('')
			await logoutAllUserSessions()
			signOutUser()
			onUserUpdate?.(null)
			setSuccess('All sessions logged out. Please sign in again.')
			setTimeout(() => onNavigate?.('sign-in'), 900)
		} catch (sessionError) {
			setError(sessionError?.message || 'Unable to logout all sessions')
		} finally {
			setIsSessionActionPending(false)
		}
	}

	if (isLoading) {
		return (
			<main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600 shadow-sm">
					Loading profile...
				</div>
			</main>
		)
	}

	return (
		<main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
			{showRemovePhotoModal ? (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
					<div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
						<h2 className="text-lg font-bold text-slate-900">Remove Profile Photo?</h2>
						<p className="mt-2 text-sm text-slate-600">
							This will remove your current profile photo. Click Save Profile to persist this change.
						</p>
						<div className="mt-5 flex justify-end gap-2">
							<button
								type="button"
								onClick={cancelRemovePhoto}
								className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
							>
								Cancel
							</button>
							<button
								type="button"
								onClick={confirmRemovePhoto}
								className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
							>
								Yes, Remove
							</button>
						</div>
					</div>
				</div>
			) : null}

			<div className="mx-auto max-w-4xl">
				<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
					<div>
						<p className="text-sm font-medium uppercase tracking-[0.15em] text-slate-500">Account</p>
						<h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">My Profile</h1>
					</div>
					<button
						type="button"
						onClick={() => onNavigate?.('dashboard')}
						className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
					>
						Back to Dashboard
					</button>
				</div>

				<section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
					<div className="mb-8 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
						<div className="h-24 w-24 overflow-hidden rounded-2xl border border-slate-200 bg-white">
							{photoPreview ? (
								<img src={photoPreview} alt="Profile" className="h-full w-full object-cover" />
							) : (
								<div className="flex h-full w-full items-center justify-center text-3xl font-bold text-slate-400">
									{displayName.charAt(0).toUpperCase()}
								</div>
							)}
						</div>
						<div className="min-w-0 flex-1">
							<p className="text-sm font-semibold text-slate-700">Profile Photo</p>
							<p className="mt-1 text-xs text-slate-500">PNG, JPG, WEBP files are supported.</p>
							<label className="mt-3 inline-flex cursor-pointer rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700">
								Upload Photo
								<input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
							</label>
							{photoPreview ? (
								<button
									type="button"
									onClick={handleRemovePhoto}
									className="ml-2 mt-3 inline-flex rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
								>
									Remove Photo
								</button>
							) : null}
						</div>
					</div>

					<div className="grid gap-5 sm:grid-cols-2">
						<div>
							<p className="text-sm font-semibold text-slate-600">Name</p>
							<p className="mt-1 text-xl font-semibold text-slate-900">{displayName}</p>
						</div>
						<div>
							<p className="text-sm font-semibold text-slate-600">Email</p>
							<p className="mt-1 text-xl text-slate-900">{email}</p>
						</div>
						<div>
							<p className="text-sm font-semibold text-slate-600">Resumes</p>
							<p className="mt-1 text-xl text-slate-900">{resumeCount}</p>
						</div>
						<div>
							<p className="text-sm font-semibold text-slate-600">Email Status</p>
							<p className={`mt-1 text-xl ${emailVerified ? 'text-emerald-700' : 'text-amber-700'}`}>
								{emailVerified ? 'Verified' : 'Not verified'}
							</p>
						</div>
					</div>

					<div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-sm font-semibold text-slate-700">Profile Completeness</p>
							<p className="text-sm font-semibold text-slate-700">{profileCompleteness.score}%</p>
						</div>
						<div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
							<div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-orange-500" style={{ width: `${profileCompleteness.score}%` }} />
						</div>
						<p className="mt-2 text-xs text-slate-600">
							{profileCompleteness.completed}/{profileCompleteness.total} fields completed
						</p>
						<div className="mt-3 flex flex-wrap gap-2">
							{(profileCompleteness.items || []).map((item) => (
								<span
									key={item.key}
									className={`rounded-full px-3 py-1 text-xs font-medium ${
										item.completed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
									}`}
								>
									{item.label}
								</span>
							))}
						</div>
					</div>

					<div className="mt-4 flex justify-end">
						<button
							type="button"
							onClick={handleLogoutAllSessions}
							disabled={isSessionActionPending}
							className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
						>
							{isSessionActionPending ? 'Logging out sessions...' : 'Logout from all devices'}
						</button>
					</div>

					<form onSubmit={handleSubmit} className="mt-8 grid gap-4 sm:grid-cols-2">
						<div>
							<label className="mb-1 block text-sm font-semibold text-slate-700">First Name</label>
							<input
								type="text"
								value={form.first_name}
								onChange={(event) => handleChange('first_name', event.target.value)}
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm font-semibold text-slate-700">Last Name</label>
							<input
								type="text"
								value={form.last_name}
								onChange={(event) => handleChange('last_name', event.target.value)}
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm font-semibold text-slate-700">Phone</label>
							<input
								type="text"
								value={form.phone}
								onChange={(event) => handleChange('phone', event.target.value)}
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm font-semibold text-slate-700">Location</label>
							<input
								type="text"
								value={form.location}
								onChange={(event) => handleChange('location', event.target.value)}
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>
						<div className="sm:col-span-2">
							<label className="mb-1 block text-sm font-semibold text-slate-700">Professional Headline</label>
							<input
								type="text"
								value={form.headline}
								onChange={(event) => handleChange('headline', event.target.value)}
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>
						<div className="sm:col-span-2">
							<label className="mb-1 block text-sm font-semibold text-slate-700">Bio</label>
							<textarea
								rows={4}
								value={form.bio}
								onChange={(event) => handleChange('bio', event.target.value)}
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm font-semibold text-slate-700">LinkedIn URL</label>
							<input
								type="url"
								value={form.linkedin_url}
								onChange={(event) => handleChange('linkedin_url', event.target.value)}
								placeholder="https://linkedin.com/in/yourname"
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm font-semibold text-slate-700">Website URL</label>
							<input
								type="url"
								value={form.website_url}
								onChange={(event) => handleChange('website_url', event.target.value)}
								placeholder="https://yourportfolio.com"
								className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>

						{error ? (
							<p className="sm:col-span-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
						) : null}
						{success ? (
							<p className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>
						) : null}

						<div className="sm:col-span-2 flex justify-end">
							<button
								type="submit"
								disabled={isSaving}
								className="rounded-xl bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
							>
								{isSaving ? 'Saving...' : 'Save Profile'}
							</button>
						</div>
					</form>
				</section>
			</div>
		</main>
	)
}

export default UserProfile
