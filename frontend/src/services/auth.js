import { confirmPasswordReset, loginUser, logoutAllSessions, registerUser, requestPasswordReset, verifyEmailToken } from './api'

const CURRENT_USER_KEY = 'resumeai_current_user'

export const signUpUser = async ({ name, email, password, first_name, last_name }) => {
	try {
		const parsedFirstName = first_name || name?.split(' ')[0] || ''
		const parsedLastName = last_name || name?.split(' ').slice(1).join(' ') || ''
		const data = await registerUser(email.trim().toLowerCase(), password, parsedFirstName, parsedLastName)

		const sessionUser = {
			id: data.user_id,
			name: `${parsedFirstName} ${parsedLastName}`.trim(),
			email: data.email,
			first_name: data.first_name || parsedFirstName,
			last_name: data.last_name || parsedLastName,
			role: data.role || 'user',
			profile: data.profile || {},
			requires_email_verification: Boolean(data.requires_email_verification),
		}

		if (!sessionUser.requires_email_verification) {
			localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser))
		}

		return sessionUser
	} catch (error) {
		const backendMessage = error?.response?.data?.detail
		throw new Error(backendMessage || error.message || 'Registration failed')
	}
}

export const signInUser = async ({ email, password }) => {
	try {
		const data = await loginUser(email.trim().toLowerCase(), password)

		// Save user session locally
		const sessionUser = {
			id: data.user_id,
			name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
			email: data.email,
			first_name: data.first_name || '',
			last_name: data.last_name || '',
			role: data.role || 'user',
			profile: data.profile || {},
		}
		localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser))

		return sessionUser
	} catch (error) {
		const backendMessage = error?.response?.data?.detail
		throw new Error(backendMessage || error.message || 'Login failed')
	}
}

export const sendPasswordResetLink = async ({ email }) => {
	try {
		const resetBase = `${window.location.origin}/reset-password`
		return await requestPasswordReset(email.trim().toLowerCase(), resetBase)
	} catch (error) {
		const backendMessage = error?.response?.data?.detail
		throw new Error(backendMessage || error.message || 'Unable to process forgot password request')
	}
}

export const resetPassword = async ({ uid, token, newPassword }) => {
	try {
		return await confirmPasswordReset(uid, token, newPassword)
	} catch (error) {
		const backendMessage = error?.response?.data?.detail
		throw new Error(backendMessage || error.message || 'Unable to reset password')
	}
}

export const verifyUserEmail = async ({ token }) => {
	try {
		return await verifyEmailToken(token)
	} catch (error) {
		const backendMessage = error?.response?.data?.detail
		throw new Error(backendMessage || error.message || 'Unable to verify email')
	}
}

export const logoutAllUserSessions = async () => {
	try {
		return await logoutAllSessions()
	} catch (error) {
		const backendMessage = error?.response?.data?.detail
		throw new Error(backendMessage || error.message || 'Unable to logout all sessions')
	}
}

export const getCurrentUser = () => {
	try {
		const raw = localStorage.getItem(CURRENT_USER_KEY)
		return raw ? JSON.parse(raw) : null
	} catch {
		return null
	}
}

export const signOutUser = () => {
	localStorage.removeItem(CURRENT_USER_KEY)
	localStorage.removeItem('role')
}

export const setCurrentUser = (user) => {
	localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
}
