import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const apiClient = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json',
	},
})

let csrfInitPromise = null

function getCookieValue(name) {
	if (typeof document === 'undefined') return ''
	const cookie = document.cookie
		.split('; ')
		.find((row) => row.startsWith(`${name}=`))
	return cookie ? decodeURIComponent(cookie.split('=')[1]) : ''
}

async function ensureCsrfCookie() {
	const existingToken = getCookieValue('csrftoken')
	if (existingToken) return existingToken

	if (!csrfInitPromise) {
		csrfInitPromise = apiClient
			.get('auth/csrf/')
			.catch(() => null)
			.finally(() => {
				csrfInitPromise = null
			})
		await csrfInitPromise
	} else {
		await csrfInitPromise
	}

	return getCookieValue('csrftoken')
}

apiClient.interceptors.request.use(async (config) => {
	const method = (config.method || 'get').toLowerCase()
	const unsafeMethods = ['post', 'put', 'patch', 'delete']

	if (unsafeMethods.includes(method)) {
		const csrfToken = await ensureCsrfCookie()
		if (csrfToken) {
			config.headers = config.headers || {}
			config.headers['X-CSRFToken'] = csrfToken
		}
	}

	return config
})

const CHAT_FEATURE_CONTEXT = [
	'Home: Overview, workflow, and quick entry points into all tools.',
	'Resume Studio: Build and edit resume content with AI-assisted optimization.',
	'AI Resume Builder: Guided resume creation flow.',
	'ATS Scanner / Job Match: Analyze resume against job description with match score and skill gaps.',
	'AI Job Matching: Rank live jobs using resume fit score and semantic similarity.',
	'Cover Letter AI: Generate tailored cover letters from resume + JD + company.',
	'LinkedIn Optimizer: Headline, summary, skills, and profile review tools.',
	'Interview Practice + AI Interview Agent: Mock interview practice and feedback.',
	'Salary Intelligence: Salary insights for target roles.',
	'Career Planner: Career path and growth recommendations.',
	'Job Tracker: Track job applications and status.',
	'Jobs: Browse active listings and filters.',
].join('\n')

// Authentication APIs
export async function registerUser(email, password, firstName = '', lastName = '') {
	const response = await apiClient.post('auth/register/', {
		email,
		password,
		first_name: firstName,
		last_name: lastName,
	})
	return response.data
}

export async function loginUser(email, password) {
	const response = await apiClient.post('auth/login/', {
		email,
		password,
	})
	return response.data
}

export async function verifyEmailToken(token) {
	const response = await apiClient.post('auth/verify-email/', { token })
	return response.data
}

export async function logoutAllSessions() {
	const response = await apiClient.post('auth/logout-all/')
	return response.data
}

export async function requestPasswordReset(email, frontendResetBase = '') {
	const response = await apiClient.post('auth/forgot-password/', {
		email,
		frontend_reset_base: frontendResetBase,
	})
	return response.data
}

export async function confirmPasswordReset(uid, token, newPassword) {
	const response = await apiClient.post('auth/reset-password-confirm/', {
		uid,
		token,
		new_password: newPassword,
	})
	return response.data
}

export async function getUserProfile(userId) {
	const response = await apiClient.get(`auth/profile/${userId}/`)
	return response.data
}

export async function getAdminUsers() {
	const response = await apiClient.get('admin/users/')
	return response.data
}

export async function updateUserProfile(userId, payload) {
	const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData
	const response = await apiClient.patch(
		`auth/profile/${userId}/`,
		payload,
		isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined,
	)
	return response.data
}

// Resume APIs
export async function createResume(payload) {
	const response = await apiClient.post('resume/', payload)
	return response.data
}

export async function getResume(id) {
	const response = await apiClient.get(`resume/${id}/`)
	return response.data
}

export async function listResumes(userId = null) {
	const params = userId ? { user_id: userId } : {}
	const response = await apiClient.get('resumes/', { params })
	return response.data
}

export async function updateResume(id, payload) {
	const response = await apiClient.patch(`resume/${id}/`, payload)
	return response.data
}

export async function deleteResume(id) {
	await apiClient.delete(`resume/${id}/`)
}

export async function exportResume(id, format = 'json') {
	const response = await apiClient.post(`resume/${id}/export/`, { format })
	return response.data
}

export async function duplicateResume(id) {
	const response = await apiClient.post(`resume/${id}/duplicate/`)
	return response.data
}

// AI APIs
export async function generateAI(resumeText) {
	const response = await apiClient.post('ai/', {
		resume_text: resumeText,
	})
	return response.data
}

export async function analyzeJobMatch(jobDescription, resumeText = '', targetRole = '', resumeId = null) {
	const payload = {
		job_description: jobDescription,
		resume_text: resumeText,
	}

	if (targetRole && targetRole.trim()) {
		payload.target_role = targetRole.trim()
	}

	if (resumeId) {
		payload.resume_id = resumeId
	}

	const response = await apiClient.post('job-match/', payload)
	return response.data
}

export async function getLiveJobs(filters = {}) {
	const params = {}
	if (filters.locationType) params.location_type = filters.locationType
	if (filters.jobType) params.job_type = filters.jobType
	if (filters.query) params.q = filters.query

	const response = await apiClient.get('jobs/', { params })
	return response.data
}

export async function improveResumeText(resumeText) {
	return generateAI(resumeText)
}

export async function improveBulletPoints(bullets, jobDescription = '') {
	const response = await apiClient.post('ai/bullets/', {
		bullets: Array.isArray(bullets) ? bullets : bullets.split('\n').filter(b => b.trim()),
		job_description: jobDescription,
	})
	return response.data
}

export async function generateCoverLetter(resumeText, jobDescription, companyName = '') {
	const response = await apiClient.post('ai/cover-letter/', {
		resume_text: resumeText,
		job_description: jobDescription,
		company_name: companyName,
	})
	return response.data
}

export async function chatWithAIAssistant(message, history = []) {
	const response = await apiClient.post('ai/chat/', {
		message,
		history,
		feature_context: CHAT_FEATURE_CONTEXT,
	})
	return response.data
}

export async function createChatConversation(title = 'New Chat', userId = null) {
	const payload = { title }
	if (userId) payload.user_id = userId
	const response = await apiClient.post('chat/conversations/', payload)
	return response.data
}

export async function listChatConversations(userId = null) {
	const params = userId ? { user_id: userId } : {}
	const response = await apiClient.get('chat/conversations/', { params })
	return response.data
}

export async function getChatConversation(conversationId) {
	const response = await apiClient.get(`chat/conversations/${conversationId}/`)
	return response.data
}

export async function updateChatConversation(conversationId, title) {
	const response = await apiClient.patch(`chat/conversations/${conversationId}/`, { title })
	return response.data
}

export async function deleteChatConversation(conversationId) {
	await apiClient.delete(`chat/conversations/${conversationId}/`)
}

export async function addChatMessage(conversationId, role, content) {
	const response = await apiClient.post(`chat/conversations/${conversationId}/messages/`, {
		role,
		content,
	})
	return response.data
}

// LinkedIn Optimizer APIs
export async function optimizeLinkedInHeadline(currentHeadline, jobTitle = '', skills = '', yearsExperience = 0) {
	const response = await apiClient.post('linkedin/headline/', {
		current_headline: currentHeadline,
		job_title: jobTitle,
		skills,
		years_experience: yearsExperience,
	})
	return response.data
}

export async function optimizeLinkedInSummary(currentSummary, jobTitle = '', specialties = '') {
	const response = await apiClient.post('linkedin/summary/', {
		current_summary: currentSummary,
		job_title: jobTitle,
		specialties,
	})
	return response.data
}

export async function optimizeLinkedInSkills(currentSkills, jobTitle = '', targetRoles = '') {
	const response = await apiClient.post('linkedin/skills/', {
		current_skills: Array.isArray(currentSkills) ? currentSkills : currentSkills.split(',').map(s => s.trim()),
		job_title: jobTitle,
		target_roles: targetRoles,
	})
	return response.data
}

export async function reviewLinkedInProfile(profileData) {
	const response = await apiClient.post('linkedin/review/', {
		headline: profileData.headline || '',
		summary: profileData.summary || '',
		skills: Array.isArray(profileData.skills) ? profileData.skills : (profileData.skills || '').split(',').map(s => s.trim()),
		experience: profileData.experience || '',
		target_roles: profileData.target_roles || '',
	})
	return response.data
}

export async function getFooterConfig() {
	const response = await apiClient.get('footer/config/')
	return response.data
}
