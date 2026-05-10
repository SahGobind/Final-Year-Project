import os
import re
import json
import secrets
import logging
from datetime import timedelta
from pathlib import Path
try:
	from openai import OpenAI
except ImportError:
	OpenAI = None

from dotenv import load_dotenv
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')
from rest_framework import status
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.db.models import Q
from django.db import connection, transaction, IntegrityError
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.contrib.auth import login as auth_login
from django.contrib.auth import logout as auth_logout
from django.contrib.auth.models import update_last_login
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from django.contrib.sessions.models import Session

from .models import Resume, Experience, Skills, JobListing, ResumeFeedback, ChatConversation, ChatMessage, UserProfile, EmailVerificationToken
from .serializers import ResumeSerializer, JobListingSerializer, ChatConversationSerializer, ChatMessageSerializer, UserProfileSerializer



logger = logging.getLogger(__name__)


def _get_user_email(user: User) -> str:
	"""Return a stable email-like value for legacy users missing auth_user.email."""
	return (user.email or user.username or '').strip()


def _serialize_profile_data(user: User, request=None) -> dict:
	profile, _ = UserProfile.objects.get_or_create(user=user)
	context = {'request': request} if request is not None else {}
	return UserProfileSerializer(profile, context=context).data


def _create_email_verification_token(user: User) -> EmailVerificationToken:
	EmailVerificationToken.objects.filter(user=user, used_at__isnull=True).delete()
	return EmailVerificationToken.objects.create(
		user=user,
		token=secrets.token_urlsafe(32),
		expires_at=timezone.now() + timedelta(hours=24),
	)


def _send_email_verification_email(user: User, token: str):
	verify_url = f"{settings.FRONTEND_BASE_URL.rstrip('/')}/verify-email?token={token}"
	subject = 'Verify your ResumeAI email address'
	message = (
		f'Hi {user.first_name or "there"},\n\n'
		'Thanks for signing up for ResumeAI.\n'
		'Please verify your email using the link below:\n\n'
		f'{verify_url}\n\n'
		'This link expires in 24 hours and can be used only once.'
	)
	send_mail(
		subject=subject,
		message=message,
		from_email=settings.DEFAULT_FROM_EMAIL,
		recipient_list=[_get_user_email(user)],
		fail_silently=False,
	)


def _build_profile_completeness(user: User, profile: UserProfile) -> dict:
	checklist = [
		{'key': 'first_name', 'label': 'First name', 'completed': bool((user.first_name or '').strip())},
		{'key': 'last_name', 'label': 'Last name', 'completed': bool((user.last_name or '').strip())},
		{'key': 'phone', 'label': 'Phone number', 'completed': bool((profile.phone or '').strip())},
		{'key': 'location', 'label': 'Location', 'completed': bool((profile.location or '').strip())},
		{'key': 'headline', 'label': 'Professional headline', 'completed': bool((profile.headline or '').strip())},
		{'key': 'bio', 'label': 'Short bio', 'completed': bool((profile.bio or '').strip())},
		{'key': 'linkedin_url', 'label': 'LinkedIn URL', 'completed': bool((profile.linkedin_url or '').strip())},
		{'key': 'website_url', 'label': 'Website/portfolio', 'completed': bool((profile.website_url or '').strip())},
		{'key': 'profile_photo', 'label': 'Profile photo', 'completed': bool(profile.profile_photo)},
	]
	completed_count = sum(1 for item in checklist if item['completed'])
	total_count = len(checklist)
	score = round((completed_count / total_count) * 100) if total_count else 0
	return {
		'score': score,
		'completed': completed_count,
		'total': total_count,
		'items': checklist,
	}


def _build_openai_client(api_key: str):
	"""Build an OpenAI-compatible client for OpenAI or OpenRouter keys."""
	base_url = os.getenv('OPENAI_BASE_URL', '').strip()
	if not base_url and api_key.startswith('sk-or-v1-'):
		base_url = 'https://openrouter.ai/api/v1'

	if base_url:
		return OpenAI(api_key=api_key, base_url=base_url)
	return OpenAI(api_key=api_key)


def _get_chat_model(api_key: str) -> str:
	configured_model = os.getenv('OPENAI_MODEL', '').strip()
	if configured_model:
		return configured_model
	if api_key.startswith('sk-or-v1-'):
		return 'openai/gpt-4o-mini'
	return 'gpt-4o-mini'


# Expanded skill taxonomy for better matching
KEY_SKILLS = {
	# Frontend
	'react', 'vue', 'angular', 'svelte', 'nextjs', 'nuxt',
	'javascript', 'typescript', 'html', 'css', 'tailwind',
	# Backend
	'python', 'django', 'fastapi', 'flask', 'nodejs', 'express',
	'java', 'spring', 'golang', 'rust', 'php', 'laravel',
	# Databases
	'sql', 'postgres', 'mysql', 'mongodb', 'redis', 'firebase',
	# Data & Analytics
	'data', 'analytics', 'analysis', 'analyst', 'statistics', 'statistical',
	'pandas', 'numpy', 'scipy', 'sklearn', 'scikit-learn', 'tensorflow', 'pytorch',
	'powerbi', 'tableau', 'excel', 'etl', 'spark', 'hadoop', 'visualization', 'dashboard',
	# DevOps & Cloud
	'api', 'rest', 'graphql', 'aws', 'gcp', 'azure', 'docker', 'kubernetes',
	# Skills
	'testing', 'jest', 'pytest', 'communication', 'git', 'ci/cd',
	'agile', 'scrum', 'tdd', 'microservices', 'oauth', 'jwt',
}

SEMANTIC_CONCEPTS = {
	'data_analysis': {
		'data analysis', 'analyst', 'analytics', 'statistics', 'sql', 'excel', 'powerbi', 'tableau',
		'dashboard', 'kpi', 'reporting', 'insights', 'visualization',
	},
	'machine_learning': {
		'machine learning', 'ml', 'model', 'classification', 'regression', 'feature engineering',
		'tensorflow', 'pytorch', 'scikit-learn', 'sklearn', 'numpy', 'pandas',
	},
	'frontend_engineering': {
		'frontend', 'react', 'typescript', 'javascript', 'ui', 'ux', 'html', 'css', 'web app',
	},
	'backend_engineering': {
		'backend', 'api', 'microservices', 'django', 'flask', 'fastapi', 'nodejs', 'spring', 'database',
	},
	'devops_cloud': {
		'devops', 'cloud', 'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'ci/cd', 'monitoring', 'infrastructure',
	},
	'product_business': {
		'product', 'roadmap', 'stakeholder', 'strategy', 'business', 'requirements', 'cross-functional',
	},
}

ROLE_CONCEPT_HINTS = {
	'data analyst': {'data_analysis'},
	'business analyst': {'data_analysis', 'product_business'},
	'data scientist': {'data_analysis', 'machine_learning'},
	'data engineer': {'data_analysis', 'backend_engineering', 'devops_cloud'},
	'ml engineer': {'machine_learning', 'backend_engineering'},
	'frontend engineer': {'frontend_engineering'},
	'backend engineer': {'backend_engineering'},
	'full stack': {'frontend_engineering', 'backend_engineering'},
	'cybersecurity analyst': {'devops_cloud'},
	'security engineer': {'devops_cloud'},
	'devops engineer': {'devops_cloud'},
	'devops': {'devops_cloud'},
	'product manager': {'product_business'},
}

ROLE_SKILL_LIBRARY = {
	'software engineer': {
		'aliases': {'software engineer', 'software engineering', 'sde', 'developer', 'software developer'},
		'core': ['Data Structures', 'Algorithms', 'OOP', 'System Design', 'SQL', 'Git'],
		'related': ['REST APIs', 'Testing', 'Debugging', 'Cloud Basics', 'CI/CD', 'Linux'],
	},
	'frontend engineer': {
		'aliases': {'frontend engineer', 'front end engineer', 'frontend developer', 'react developer', 'ui developer'},
		'core': ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Responsive Design'],
		'related': ['Accessibility', 'State Management', 'API Integration', 'Performance Optimization', 'Testing', 'Tailwind'],
	},
	'backend engineer': {
		'aliases': {'backend engineer', 'back end engineer', 'backend developer', 'api developer'},
		'core': ['Python/Java/Node.js', 'Django/Spring/Express', 'SQL', 'API Design', 'Authentication', 'Caching'],
		'related': ['Microservices', 'Message Queues', 'Docker', 'Kubernetes', 'Monitoring', 'System Design'],
	},
	'full stack engineer': {
		'aliases': {'full stack engineer', 'fullstack engineer', 'full stack developer', 'fullstack developer'},
		'core': ['JavaScript/TypeScript', 'React', 'Backend Framework', 'SQL', 'REST APIs', 'Git'],
		'related': ['Authentication', 'Deployment', 'Testing', 'Cloud Basics', 'CI/CD', 'System Design'],
	},
	'data scientist': {
		'aliases': {'data scientist', 'data science', 'ml scientist'},
		'core': ['Python', 'Statistics', 'Pandas', 'NumPy', 'Machine Learning', 'SQL'],
		'related': ['Feature Engineering', 'Model Evaluation', 'A/B Testing', 'Scikit-learn', 'Data Visualization', 'Communication'],
	},
	'data analyst': {
		'aliases': {'data analyst', 'business analyst', 'analytics analyst'},
		'core': ['SQL', 'Excel', 'Data Cleaning', 'Data Visualization', 'Dashboarding', 'Statistics Basics'],
		'related': ['Power BI/Tableau', 'KPI Tracking', 'Reporting', 'Python Basics', 'Business Insights', 'Stakeholder Communication'],
	},
	'ml engineer': {
		'aliases': {'ml engineer', 'machine learning engineer', 'ai engineer'},
		'core': ['Python', 'Machine Learning', 'Model Training', 'Feature Engineering', 'MLOps Basics', 'SQL'],
		'related': ['PyTorch/TensorFlow', 'Model Deployment', 'API Integration', 'Docker', 'Monitoring', 'Data Pipelines'],
	},
	'devops engineer': {
		'aliases': {'devops engineer', 'site reliability engineer', 'sre', 'cloud engineer', 'platform engineer'},
		'core': ['Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Cloud (AWS/Azure/GCP)', 'Infrastructure as Code'],
		'related': ['Monitoring', 'Logging', 'Terraform', 'Networking Basics', 'Security Hardening', 'Scripting'],
	},
	'cybersecurity analyst': {
		'aliases': {'cybersecurity analyst', 'security analyst', 'cyber security analyst', 'information security analyst'},
		'core': ['Network Security', 'Vulnerability Assessment', 'SIEM', 'Incident Response', 'Risk Assessment', 'Access Control'],
		'related': ['OWASP', 'Threat Modeling', 'Compliance Basics', 'Log Analysis', 'Endpoint Security', 'Security Monitoring'],
	},
	'product manager': {
		'aliases': {'product manager', 'pm role', 'product owner', 'associate product manager', 'apm'},
		'core': ['Product Strategy', 'User Research', 'Roadmapping', 'Prioritization', 'Requirements Writing', 'Stakeholder Management'],
		'related': ['Metrics/KPIs', 'A/B Testing', 'Go-To-Market Basics', 'Wireframing', 'Agile/Scrum', 'Communication'],
	},
	'data engineer': {
		'aliases': {'data engineer', 'data engineering', 'etl developer', 'data platform engineer'},
		'core': ['SQL', 'Python', 'ETL/ELT', 'Data Warehousing', 'Spark', 'Data Modeling'],
		'related': ['Airflow', 'Kafka', 'Cloud Data Services', 'Batch/Streaming Pipelines', 'Data Quality', 'Monitoring'],
	},
}

STOP_WORDS = {
	'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'at', 'by', 'from',
	'is', 'are', 'was', 'were', 'be', 'been', 'being', 'as', 'it', 'its', 'this', 'that',
	'these', 'those', 'you', 'your', 'we', 'our', 'they', 'their', 'will', 'can', 'could',
	'should', 'must', 'may', 'might', 'also', 'have', 'has', 'had', 'into', 'about', 'over',
	'under', 'between', 'through', 'within', 'across', 'using', 'use', 'used', 'such', 'than',
	'then', 'here', 'there', 'required', 'preferred', 'responsibilities', 'requirements',
	'qualification', 'qualifications', 'experience', 'year', 'years', 'role', 'job', 'work',
}


def _normalize_text(text: str) -> str:
	return re.sub(r'[^a-z0-9\s+#/-]', ' ', text.lower())


def _tokenize(text: str) -> list[str]:
	normalized = _normalize_text(text)
	return [token.strip('.,:;()[]{}') for token in normalized.split() if token.strip('.,:;()[]{}')]


def _extract_keywords(text: str, max_keywords: int = 70) -> list[str]:
	frequencies: dict[str, int] = {}
	for token in _tokenize(text):
		if token in STOP_WORDS:
			continue
		if len(token) < 3 or token.isdigit():
			continue
		frequencies[token] = frequencies.get(token, 0) + 1

	sorted_items = sorted(frequencies.items(), key=lambda item: (-item[1], item[0]))
	return [word for word, _ in sorted_items[:max_keywords]]


def _extract_key_phrases(text: str, max_phrases: int = 25) -> list[str]:
	tokens = _tokenize(text)
	phrase_counts: dict[str, int] = {}

	for idx in range(len(tokens) - 1):
		first = tokens[idx]
		second = tokens[idx + 1]
		if first in STOP_WORDS or second in STOP_WORDS:
			continue
		if len(first) < 3 or len(second) < 3:
			continue
		phrase = f'{first} {second}'
		phrase_counts[phrase] = phrase_counts.get(phrase, 0) + 1

	sorted_phrases = sorted(phrase_counts.items(), key=lambda item: (-item[1], item[0]))
	return [phrase for phrase, _ in sorted_phrases[:max_phrases]]


def _extract_years(text: str) -> int:
	values = [int(match.group(1)) for match in re.finditer(r'\b(\d{1,2})\+?\s*years?\b', text.lower())]
	return max(values) if values else 0


def _extract_semantic_concepts(text: str) -> set[str]:
	normalized_text = _normalize_text(text)
	tokens = set(_tokenize(text))
	matched: set[str] = set()

	for concept, terms in SEMANTIC_CONCEPTS.items():
		for term in terms:
			normalized_term = term.lower()
			if ' ' in normalized_term or '-' in normalized_term:
				if normalized_term in normalized_text:
					matched.add(concept)
					break
			else:
				if normalized_term in tokens:
					matched.add(concept)
					break

	return matched


def _semantic_similarity_score(job_description: str, resume_text: str) -> tuple[int, list[str]]:
	job_concepts = _extract_semantic_concepts(job_description)
	resume_concepts = _extract_semantic_concepts(resume_text)
	shared = sorted(list(job_concepts.intersection(resume_concepts)))

	if not job_concepts and not resume_concepts:
		return 0, []

	union_size = len(job_concepts.union(resume_concepts))
	base_score = round((len(shared) / union_size) * 100) if union_size else 0

	# Reward strong domain intent overlap (especially useful for analyst/data resumes).
	domain_bonus = 0
	if 'data_analysis' in shared:
		domain_bonus += 15
	if 'machine_learning' in shared:
		domain_bonus += 10
	if {'frontend_engineering', 'backend_engineering', 'devops_cloud'}.intersection(shared):
		domain_bonus += 8

	return min(100, base_score + domain_bonus), shared


def _infer_target_concepts(target_role: str) -> set[str]:
	role_text = (target_role or '').strip().lower()
	if not role_text:
		return set()

	matched: set[str] = set()
	for role_phrase, concepts in ROLE_CONCEPT_HINTS.items():
		if role_phrase in role_text:
			matched.update(concepts)

	# Generic fallback mapping for unseen role names.
	if 'analyst' in role_text:
		matched.add('data_analysis')
	if 'data' in role_text:
		matched.add('data_analysis')
	if 'scientist' in role_text or 'machine learning' in role_text or 'ml' in role_text:
		matched.add('machine_learning')
	if 'frontend' in role_text or 'ui' in role_text:
		matched.add('frontend_engineering')
	if 'backend' in role_text or 'api' in role_text:
		matched.add('backend_engineering')
	if 'devops' in role_text or 'cloud' in role_text:
		matched.add('devops_cloud')
	if 'product' in role_text or 'manager' in role_text:
		matched.add('product_business')

	return matched


def _role_priority_adjustment(target_role: str, job_description: str) -> tuple[int, list[str]]:
	target_concepts = _infer_target_concepts(target_role)
	if not target_concepts:
		return 0, []

	job_concepts = _extract_semantic_concepts(job_description)
	shared = sorted(list(target_concepts.intersection(job_concepts)))

	if not shared:
		return -18, []

	alignment_ratio = len(shared) / len(target_concepts)
	adjustment = min(18, round(alignment_ratio * 18))
	return adjustment, shared


def _build_ats_suggestions(
	missing_keywords: list[str],
	missing_skills: list[str],
	keyword_coverage: int,
	phrase_coverage: int,
	experience_alignment: int,
	semantic_similarity: int,
) -> list[str]:
	suggestions: list[str] = []

	if keyword_coverage < 60 and missing_keywords:
		suggestions.append(
			'Increase job-keyword coverage by naturally adding terms like '
			+ ', '.join(missing_keywords[:6])
			+ ' in your summary and experience bullets.'
		)

	if missing_skills:
		suggestions.append(
			'Add or emphasize relevant skills in a dedicated Skills section: '
			+ ', '.join(missing_skills[:6])
			+ '.'
		)

	if phrase_coverage < 45:
		suggestions.append('Mirror job-description language in bullet points (tools, responsibilities, outcomes) for stronger ATS phrase matching.')

	if experience_alignment < 60:
		suggestions.append('Highlight years of experience near each role title and mention seniority explicitly (for example, 4+ years).')

	if semantic_similarity < 55:
		suggestions.append('Use stronger domain language from the target role (for example analyst, dashboard, SQL, KPI, insights) to improve semantic alignment.')

	if not suggestions:
		suggestions.append('Great alignment. Fine-tune achievement bullets with metrics to maximize recruiter and ATS impact.')

	return suggestions[:6]


def _analyze_ats_match(job_description: str, resume_text: str, target_role: str = '') -> dict:
	job_keywords = _extract_keywords(job_description)
	resume_keywords_set = set(_extract_keywords(resume_text, max_keywords=140))

	matched_keywords = [keyword for keyword in job_keywords if keyword in resume_keywords_set]
	missing_keywords = [keyword for keyword in job_keywords if keyword not in resume_keywords_set]

	jd_skill_set = KEY_SKILLS.intersection(set(_tokenize(job_description)))
	resume_skill_set = KEY_SKILLS.intersection(set(_tokenize(resume_text)))
	matched_skills = sorted(list(jd_skill_set.intersection(resume_skill_set)))
	missing_skills = sorted(list(jd_skill_set - resume_skill_set))

	job_phrases = _extract_key_phrases(job_description)
	resume_normalized = _normalize_text(resume_text)
	matched_phrases = [phrase for phrase in job_phrases if phrase in resume_normalized]
	semantic_similarity, matched_concepts = _semantic_similarity_score(job_description, resume_text)
	role_adjustment, role_matched_concepts = _role_priority_adjustment(target_role, job_description)

	keyword_coverage = round((len(matched_keywords) / len(job_keywords)) * 100) if job_keywords else 0
	skill_coverage = round((len(matched_skills) / len(jd_skill_set)) * 100) if jd_skill_set else 0
	phrase_coverage = round((len(matched_phrases) / len(job_phrases)) * 100) if job_phrases else 0

	required_years = _extract_years(job_description)
	resume_years = _extract_years(resume_text)
	if required_years > 0:
		experience_alignment = round(min(100, (resume_years / required_years) * 100)) if resume_years > 0 else 0
	else:
		experience_alignment = 70

	has_resume = bool(resume_text.strip())
	if has_resume:
		final_score = round(
			(keyword_coverage * 0.32)
			+ (skill_coverage * 0.22)
			+ (phrase_coverage * 0.13)
			+ (experience_alignment * 0.08)
			+ (semantic_similarity * 0.25)
		)
	else:
		final_score = 0

	final_score += role_adjustment

	final_score = max(0, min(100, final_score))

	return {
		'final_score': final_score,
		'resume_score': final_score,
		'keyword_coverage': keyword_coverage,
		'skill_coverage': skill_coverage,
		'phrase_coverage': phrase_coverage,
		'experience_alignment': experience_alignment,
		'semantic_similarity': semantic_similarity,
		'matched_concepts': matched_concepts,
		'role_priority_adjustment': role_adjustment,
		'target_role_matched_concepts': role_matched_concepts,
		'matched_keywords': matched_keywords[:20],
		'missing_keywords': missing_keywords[:20],
		'matched_skills': matched_skills,
		'missing_skills': missing_skills[:12],
		'matched_phrases': matched_phrases[:12],
		'job_keyword_count': len(job_keywords),
		'analysis_mode': 'full' if has_resume else 'job-only',
		'confidence': 'high' if has_resume else 'low',
		'suggestions': _build_ats_suggestions(
			missing_keywords=missing_keywords,
			missing_skills=missing_skills,
			keyword_coverage=keyword_coverage,
			phrase_coverage=phrase_coverage,
			experience_alignment=experience_alignment,
			semantic_similarity=semantic_similarity,
		),
	}


def _build_suggestions(job_description: str, matched_skills: set[str], resume_text: str = '') -> list[str]:
	"""Generate tailored resume improvement suggestions based on job fit."""
	suggestions: list[str] = []
	missing_skills = sorted(KEY_SKILLS - matched_skills)

	# Check job description depth
	if len(job_description) < 180:
		suggestions.append('📋 Expand the job description with core requirements, tools, and expected outcomes for better analysis.')
	
	# Check for experience level expectations
	if not re.search(r'\b\d+\+?\s*years?\b', job_description.lower()):
		suggestions.append('📅 Add experience-level expectations (e.g., 3+ years with React and APIs) to the job description.')
	
	# Show missing critical skills
	if missing_skills:
		critical_skills = [s for s in missing_skills if len(s) > 3][:3]
		if critical_skills:
			suggestions.append(f'🎯 Highlight relevant skills like {", ".join(critical_skills)} in your resume if you have them.')
	
	# Check for soft skills mention
	soft_skills_keywords = ['team', 'collabor', 'leadership', 'communication', 'problem', 'creative']
	has_soft_skills = any(keyword in job_description.lower() for keyword in soft_skills_keywords)
	if not has_soft_skills:
		suggestions.append('💬 Include collaboration and leadership keywords to reflect cross-functional team expectations.')
	
	# Check for methodology keywords
	if not re.search(r'agile|scrum|sprint', job_description.lower()):
		suggestions.append('🔄 Mention your experience with Agile/Scrum methodologies if applicable.')
	
	if not suggestions:
		suggestions.append('✅ Great alignment! Tailor your resume bullets to mirror this job language exactly.')

	return suggestions[:6]


def _build_cover_letter_fallback(resume_text: str, job_description: str, company_name: str) -> str:
	"""Return a deterministic fallback cover letter when AI generation is unavailable."""
	company = company_name.strip() if company_name.strip() else 'Hiring Team'
	resume_snippet = ' '.join([line.strip() for line in resume_text.splitlines() if line.strip()][:3])[:240]
	jd_snippet = ' '.join([line.strip() for line in job_description.splitlines() if line.strip()][:3])[:260]

	return (
		f"Dear {company},\n\n"
		f"I am excited to apply for this opportunity. My background aligns strongly with your requirements, "
		f"and I am confident I can contribute quickly. {resume_snippet}\n\n"
		f"I am especially interested in this role because of the impact described in your job posting: {jd_snippet}. "
		f"I would welcome the chance to bring strong ownership, collaboration, and execution to your team.\n\n"
		"Thank you for your time and consideration. I look forward to the opportunity to discuss how I can add value.\n\n"
		"Sincerely,\n"
		"[Your Name]"
	)


class ResumeCreateView(generics.CreateAPIView):
	queryset = Resume.objects.all()
	serializer_class = ResumeSerializer
	permission_classes = [AllowAny]

	def perform_create(self, serializer):
		user_id = self.request.data.get('user')
		if user_id in (None, ''):
			serializer.save()
			return

		try:
			user = User.objects.get(pk=int(user_id))
			serializer.save(user=user)
		except (ValueError, TypeError, User.DoesNotExist):
			logger.warning('Invalid user id in resume create payload: %s', user_id)
			serializer.save()


class ResumeDetailView(generics.RetrieveUpdateAPIView):
	queryset = Resume.objects.all()
	serializer_class = ResumeSerializer
	permission_classes = [AllowAny]


class GenerateProfessionalTextView(APIView):
	permission_classes = [AllowAny]

	def post(self, request):
		resume_text = (request.data.get('resume_text') or '').strip()
		if not resume_text:
			return Response(
				{'detail': 'resume_text is required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key:
			return Response(
				{'detail': 'OPENAI_API_KEY is not configured on the server.'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		if OpenAI is None:
			return Response(
				{'detail': 'OpenAI package is not installed on the server. Install with: pip install openai'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		client = _build_openai_client(api_key)

		try:
			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=[
					{
						'role': 'system',
						'content': (
							'You are an expert resume writer and career coach. Your task is to refine resume text to be: '
							'1. Professional and polished '
							'2. Action-oriented with strong verbs '
							'3. Concise and impactful '
							'4. Tailored for ATS (Applicant Tracking Systems). '
							'Preserve all factual information. Output only the improved text without explanations.'
						),
					},
					{
						'role': 'user',
						'content': f'Improve this resume text for maximum impact:\n\n{resume_text}',
					},
				],
				max_tokens=1000,
				temperature=0.7,
			)
			improved_text = ai_response.choices[0].message.content.strip()
		except Exception as e:
			error_msg = str(e)
			return Response(
				{'detail': f'OpenAI request failed: {error_msg}'},
				status=status.HTTP_502_BAD_GATEWAY,
			)

		if not improved_text:
			return Response(
				{'detail': 'No content returned from OpenAI.'},
				status=status.HTTP_502_BAD_GATEWAY,
			)

		return Response({'improved_text': improved_text}, status=status.HTTP_200_OK)


class JobMatchView(APIView):
	permission_classes = [AllowAny]

	def _resolve_resume_for_feedback(self, request, resume_text: str):
		resume_id = request.data.get('resume_id')
		if resume_id not in (None, ''):
			try:
				return Resume.objects.get(pk=int(resume_id))
			except (ValueError, TypeError, Resume.DoesNotExist):
				logger.warning('Invalid resume_id passed to job-match: %s', resume_id)

		if resume_text:
			existing_resume = (
				Resume.objects.filter(content=resume_text)
				.order_by('-updated_at')
				.first()
			)
			if existing_resume:
				return existing_resume

		if not resume_text:
			return None

		return Resume.objects.create(
			title='Imported Resume (ATS Scan)',
			content=resume_text,
		)

	def _persist_feedback(self, request, analysis: dict, job_description: str, resume_text: str):
		resume = self._resolve_resume_for_feedback(request, resume_text)
		if not resume:
			return

		ResumeFeedback.objects.create(
			resume=resume,
			job_description=job_description,
			match_score=analysis.get('final_score'),
			suggestions=json.dumps(analysis.get('suggestions', [])),
			matched_skills=json.dumps(analysis.get('matched_skills', [])),
			missing_skills=json.dumps(analysis.get('missing_skills', [])),
		)

	def post(self, request):
		job_description = (request.data.get('job_description') or '').strip()
		resume_text = (request.data.get('resume_text') or '').strip()
		target_role = (request.data.get('target_role') or '').strip()
		
		if not job_description:
			return Response({'detail': 'job_description is required.'}, status=status.HTTP_400_BAD_REQUEST)

		analysis = _analyze_ats_match(job_description, resume_text, target_role=target_role)
		try:
			self._persist_feedback(request, analysis, job_description, resume_text)
		except Exception:
			logger.exception('Failed to persist ATS feedback after job-match analysis')
		return Response(analysis, status=status.HTTP_200_OK)


class JobListingsView(APIView):
	permission_classes = [AllowAny]

	def _ensure_job_table(self):
		table_name = JobListing._meta.db_table
		existing_tables = connection.introspection.table_names()
		if table_name in existing_tables:
			return

		with connection.schema_editor() as schema_editor:
			schema_editor.create_model(JobListing)

	def get(self, request):
		self._ensure_job_table()
		queryset = JobListing.objects.filter(is_active=True)

		location_type = (request.query_params.get('location_type') or '').strip()
		job_type = (request.query_params.get('job_type') or '').strip()
		search_term = (request.query_params.get('q') or '').strip()

		if location_type and location_type.lower() != 'all':
			queryset = queryset.filter(location_type=location_type)

		if job_type and job_type.lower() != 'all':
			queryset = queryset.filter(job_type=job_type)

		if search_term:
			queryset = queryset.filter(Q(title__icontains=search_term) | Q(company__icontains=search_term))

		if not queryset.exists():
			fallback_jobs = [
				{
					'title': 'Senior Frontend Engineer',
					'company': 'Stripe',
					'location': 'San Francisco, CA',
					'location_type': 'Hybrid',
					'job_type': 'Full-time',
					'salary': '$185k - $235k',
					'description': 'Build and scale high-performance web applications with React and TypeScript. Partner with design and backend teams to deliver product features.',
					'skills': 'React, TypeScript, REST, Testing, Accessibility',
				},
				{
					'title': 'Backend Engineer',
					'company': 'Google',
					'location': 'Mountain View, CA',
					'location_type': 'Remote',
					'job_type': 'Full-time',
					'salary': '$200k - $255k',
					'description': 'Design APIs and distributed backend services with Python or Go. Improve scalability and reliability for large systems.',
					'skills': 'Python, Go, APIs, Microservices, Cloud',
				},
				{
					'title': 'DevOps Engineer',
					'company': 'Meta',
					'location': 'Menlo Park, CA',
					'location_type': 'Remote',
					'job_type': 'Full-time',
					'salary': '$175k - $225k',
					'description': 'Own CI/CD, infrastructure automation, and reliability tooling across cloud-native systems.',
					'skills': 'Docker, Kubernetes, AWS, CI/CD, Monitoring',
				},
			]
			for job in fallback_jobs:
				JobListing.objects.create(**job)
			queryset = JobListing.objects.filter(is_active=True)

		serializer = JobListingSerializer(queryset, many=True)
		return Response({'jobs': serializer.data}, status=status.HTTP_200_OK)


class BulletPointImprovementView(APIView):
	"""Generate improved bullet points with strong action verbs and quantifiable results."""
	permission_classes = [AllowAny]

	def post(self, request):
		bullets = request.data.get('bullets', [])
		job_description = request.data.get('job_description', '')
		
		if not bullets or not isinstance(bullets, list):
			return Response(
				{'detail': 'bullets must be a non-empty list.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key:
			return Response(
				{'detail': 'OPENAI_API_KEY is not configured.'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		if OpenAI is None:
			return Response(
				{'detail': 'OpenAI package is not installed on the server. Install with: pip install openai'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		client = _build_openai_client(api_key)
		bullets_text = '\n'.join([f"- {b}" for b in bullets[:10]])

		try:
			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=[
					{
						'role': 'system',
						'content': (
							'You are an expert resume writer. Improve bullet points by: '
							'1. Adding strong action verbs (Spearheaded, Engineered, Optimized, etc.) '
							'2. Including quantifiable metrics (%, improved X by Y, shipped in Z days) '
							'3. Highlighting business impact, not just tasks '
							'4. Making them 1-2 lines max, clear and concise. '
							'Return improved bullets in the same format as input.'
						),
					},
					{
						'role': 'user',
						'content': f'Improve these resume bullets:\n{bullets_text}' + (
							f'\n\nFor this job context: {job_description[:300]}' if job_description else ''
						),
					},
				],
				max_tokens=500,
				temperature=0.7,
			)
			improved = ai_response.choices[0].message.content.strip()
			# Parse the response - it should contain improved bullets
			improved_bullets = [b.strip('- ').strip() for b in improved.split('\n') if b.strip()]
		except Exception as e:
			error_text = str(e).lower()
			if 'invalid_api_key' in error_text or 'incorrect api key' in error_text or '401' in error_text:
				return Response(
					{'detail': 'OpenAI API key is invalid or expired. Update OPENAI_API_KEY in backend/.env and restart the backend server.'},
					status=status.HTTP_502_BAD_GATEWAY,
				)
			return Response(
				{'detail': 'Failed to improve bullets due to an upstream AI service error. Please try again.'},
				status=status.HTTP_502_BAD_GATEWAY,
			)

		return Response({'improved_bullets': improved_bullets}, status=status.HTTP_200_OK)


class GenerateCoverLetterView(APIView):
	"""Generate personalized cover letter snippets based on resume and job. """
	permission_classes = [AllowAny]

	def post(self, request):
		resume_text = request.data.get('resume_text', '').strip()
		job_description = request.data.get('job_description', '').strip()
		company_name = request.data.get('company_name', 'the company').strip()

		if not resume_text or not job_description:
			return Response(
				{'detail': 'resume_text and job_description are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key or OpenAI is None:
			fallback_letter = _build_cover_letter_fallback(resume_text, job_description, company_name)
			reason = 'OPENAI_API_KEY is not configured.' if not api_key else 'OpenAI package is not installed on the server.'
			return Response(
				{
					'cover_letter': fallback_letter,
					'fallback_used': True,
					'detail': f'{reason} Returned fallback cover letter.',
				},
				status=status.HTTP_200_OK,
			)

		client = _build_openai_client(api_key)

		try:
			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=[
					{
						'role': 'system',
						'content': (
							f'You are an expert cover letter writer. Generate a compelling 2-3 paragraph cover letter '
							f'opening for {company_name}. Make it personalized, showing specific knowledge of the role and company. '
							f'Use the resume and job description to identify key alignment points. '
							f'Be professional but authentic. Avoid generic phrases.'
						),
					},
					{
						'role': 'user',
						'content': f'Resume:\n{resume_text}\n\nJob Description:\n{job_description[:500]}',
					},
				],
				max_tokens=600,
				temperature=0.8,
			)
			cover_letter = ai_response.choices[0].message.content.strip()
		except Exception as e:
			fallback_letter = _build_cover_letter_fallback(resume_text, job_description, company_name)
			return Response(
				{
					'cover_letter': fallback_letter,
					'fallback_used': True,
					'detail': f'Failed to generate with OpenAI, returned fallback cover letter: {str(e)}',
				},
				status=status.HTTP_200_OK,
			)

		return Response({'cover_letter': cover_letter, 'fallback_used': False}, status=status.HTTP_200_OK)


class AIChatAssistantView(APIView):
	"""Provide a general-purpose career chat assistant response."""
	permission_classes = [AllowAny]

	def _is_skill_focused_query(self, message: str) -> bool:
		text = (message or '').strip().lower()
		if not text:
			return False
		skill_terms = {
			'skill', 'skills', 'skillset', 'tech stack', 'required skill', 'required skills',
			'what skills', 'which skills', 'must have skills', 'core skills',
			'kaun se skills', 'konsi skills', 'skills chahiye', 'konse skills', 'sirf skills',
		}
		return any(term in text for term in skill_terms)

	def _extract_requested_roles(self, message: str) -> list[str]:
		text = (message or '').strip().lower()
		if not text:
			return []

		matched_roles: list[str] = []
		for role, data in ROLE_SKILL_LIBRARY.items():
			aliases = sorted(data.get('aliases', set()), key=len, reverse=True)
			for alias in aliases:
				if alias in text:
					matched_roles.append(role)
					break

		ordered_unique: list[str] = []
		for role in matched_roles:
			if role not in ordered_unique:
				ordered_unique.append(role)

		return ordered_unique[:2]

	def _build_role_skill_reply(self, roles: list[str]) -> str:
		if not roles:
			return (
				'1. Role mention karo, example: Software Engineer, Data Scientist, Frontend Engineer.\n'
				'2. Main sirf us role ke core aur similar skills list karunga.\n'
				'3. Example query: Data Scientist ke liye required skills batao.'
			)

		lines: list[str] = []
		for role in roles:
			role_data = ROLE_SKILL_LIBRARY.get(role, {})
			core_skills = role_data.get('core', [])
			related_skills = role_data.get('related', [])
			core = ', '.join(core_skills[:6])
			related = ', '.join(related_skills[:6])
			pretty_role = role.title()
			lines.append(f'{pretty_role} core skills: {core}.')
			lines.append(f'{pretty_role} similar skills: {related}.')

			if len(roles) == 1:
				beginner = ', '.join(core_skills[:3])
				intermediate = ', '.join((core_skills[3:5] + related_skills[:1])[:3])
				advanced = ', '.join(related_skills[1:4])

				if beginner:
					lines.append(f'Beginner focus ({pretty_role}): {beginner}.')
				if intermediate:
					lines.append(f'Intermediate focus ({pretty_role}): {intermediate}.')
				if advanced:
					lines.append(f'Advanced focus ({pretty_role}): {advanced}.')

		if len(roles) == 2:
			shared = sorted(
				set(ROLE_SKILL_LIBRARY[roles[0]].get('core', []))
				.intersection(set(ROLE_SKILL_LIBRARY[roles[1]].get('core', [])))
			)
			if shared:
				lines.append(f'Shared skills for both roles: {", ".join(shared[:6])}.')

		lines = lines[:5]
		return '\n'.join(f'{idx}. {line}' for idx, line in enumerate(lines, start=1))

	def _format_reply_text(self, text: str) -> str:
		"""Normalize and enforce compact numbered output (max 5 points)."""
		cleaned = (text or '').replace('**', '').replace('__', '').replace('\r', '\n').strip()
		if not cleaned:
			return ''

		points = []
		for line in cleaned.split('\n'):
			line_text = re.sub(r'^\s*(?:[-*•]+|\d+[.)])\s*', '', line).strip()
			if not line_text:
				continue
			if line_text.lower().startswith('answer:'):
				line_text = line_text[7:].strip()
			points.append(line_text)

		if not points:
			points = [s.strip() for s in re.split(r'(?<=[.!?])\s+', cleaned) if s.strip()]

		points = points[:5]
		return '\n'.join(f'{idx}. {point}' for idx, point in enumerate(points, start=1))

	def _build_fallback_reply(self, user_message: str) -> str:
		text = (user_message or '').strip()
		if not text:
			return (
				"1. I can help with Resume Studio, ATS Job Match, AI Job Matching, Cover Letter AI, LinkedIn Optimizer, Interview Practice, Salary Intelligence, Career Planner, and Job Tracker.\n"
				"2. Ask one specific goal, for example: get software engineering job in 3 months.\n"
				"3. I will give you a clear step-by-step action plan in points."
			)

		lowered = text.lower()
		if 'ats' in lowered or 'job match' in lowered:
			return (
				"1. Open ATS Scanner/Job Match and paste your resume + job description.\n"
				"2. Check match score, matched skills, and missing skills.\n"
				"3. Improve weak bullets using action verbs and measurable impact.\n"
				"4. Re-run scan and compare score improvement."
			)
		if 'cover letter' in lowered:
			return (
				"1. Open Cover Letter AI and add resume text + job description + company name.\n"
				"2. Generate draft and keep it role-specific and concise.\n"
				"3. Customize first paragraph for motivation and final paragraph for call-to-action."
			)
		if 'linkedin' in lowered:
			return (
				"1. Start with LinkedIn Headline Optimizer for a keyword-rich headline.\n"
				"2. Use Summary Optimizer to create a clear value proposition.\n"
				"3. Use Skills Optimizer to align with target role keywords.\n"
				"4. Run Profile Review for final polishing."
			)

		return (
			"1. Live AI service is temporarily unavailable, so I am giving a direct action plan.\n"
			f"2. Your question: {text}\n"
			"3. Define your target role and timeline clearly.\n"
			"4. Add 2 to 3 quantified achievements in your resume for that role.\n"
			"5. Tailor resume bullets and cover letter to job description keywords."
		)

	def post(self, request):
		message = (request.data.get('message') or '').strip()
		history = request.data.get('history') or []
		feature_context = (request.data.get('feature_context') or '').strip()

		if not message:
			return Response({'detail': 'message is required.'}, status=status.HTTP_400_BAD_REQUEST)

		if history and not isinstance(history, list):
			return Response({'detail': 'history must be a list of messages.'}, status=status.HTTP_400_BAD_REQUEST)

		# Deterministic path: when user asks for role-specific skills, return matched skill list directly.
		if self._is_skill_focused_query(message):
			roles = self._extract_requested_roles(message)
			return Response(
				{
					'reply': self._build_role_skill_reply(roles),
					'fallback_used': False,
					'detail': 'Returned deterministic role-skill mapping response.',
				},
				status=status.HTTP_200_OK,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key or OpenAI is None:
			return Response(
				{
					'reply': self._build_fallback_reply(message),
					'fallback_used': True,
					'detail': 'Live AI service is not configured. Returned a local fallback response.',
				},
				status=status.HTTP_200_OK,
			)

		chat_messages = [
			{
				'role': 'system',
				'content': (
					'You are the in-app AI assistant for a Resume and Job Matching platform. '
					'Answer user questions about app features, tool usage, and best workflow. '
					'Respond in the same language as the user message. '
					'Always return only a clean numbered list with 3 to 5 points. '
					'Each point must be one short practical line. '
					'Do not use markdown formatting such as **, *, -, or #. '
					'Do not add intro or conclusion text outside the numbered points. '
					'If user asks for steps, give clear step-by-step points. '
					'If a capability is unavailable, say it clearly and provide the nearest alternative in points.'
				),
			},
		]

		if feature_context:
			chat_messages.append(
				{
					'role': 'system',
					'content': f'Platform feature map:\n{feature_context[:5000]}',
				}
			)

		for item in history[-10:]:
			if not isinstance(item, dict):
				continue
			role = (item.get('role') or '').strip()
			content = (item.get('content') or '').strip()
			if role in {'user', 'assistant'} and content:
				chat_messages.append({'role': role, 'content': content[:2000]})

		chat_messages.append({'role': 'user', 'content': message[:4000]})

		client = _build_openai_client(api_key)

		try:
			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=chat_messages,
				max_tokens=700,
				temperature=0.6,
			)
			reply = self._format_reply_text(ai_response.choices[0].message.content or '')
		except Exception:
			logger.exception('AI chat assistant request failed')
			return Response(
				{
					'reply': self._build_fallback_reply(message),
					'fallback_used': True,
					'detail': 'Upstream AI service failed. Returned a local fallback response.',
				},
				status=status.HTTP_200_OK,
			)

		if not reply:
			return Response(
				{
					'reply': self._build_fallback_reply(message),
					'fallback_used': True,
					'detail': 'AI service returned empty content. Returned a local fallback response.',
				},
				status=status.HTTP_200_OK,
			)

		return Response({'reply': reply, 'fallback_used': False}, status=status.HTTP_200_OK)


class ChatConversationListCreateView(APIView):
	"""Create or list chat conversations for a user."""
	permission_classes = [AllowAny]

	def post(self, request):
		title = (request.data.get('title') or 'New Chat').strip()
		user_id = request.data.get('user_id')

		try:
			conversation = ChatConversation.objects.create(title=title)
			if user_id:
				try:
					user = User.objects.get(pk=int(user_id))
					conversation.user = user
					conversation.save()
				except (ValueError, TypeError, User.DoesNotExist):
					pass

			serializer = ChatConversationSerializer(conversation)
			return Response(serializer.data, status=status.HTTP_201_CREATED)
		except Exception as e:
			logger.exception('Error creating chat conversation')
			return Response(
				{'detail': f'Error creating conversation: {str(e)}'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

	def get(self, request):
		user_id = request.query_params.get('user_id')
		queryset = ChatConversation.objects.all()

		if user_id:
			try:
				queryset = queryset.filter(user_id=int(user_id))
			except (ValueError, TypeError):
				pass

		serializer = ChatConversationSerializer(queryset, many=True)
		return Response({'conversations': serializer.data}, status=status.HTTP_200_OK)


class ChatConversationDetailView(APIView):
	"""Retrieve, update, or delete a single chat conversation."""
	permission_classes = [AllowAny]

	def get(self, request, pk):
		try:
			conversation = ChatConversation.objects.get(pk=pk)
		except ChatConversation.DoesNotExist:
			return Response({'detail': 'Conversation not found.'}, status=status.HTTP_404_NOT_FOUND)

		serializer = ChatConversationSerializer(conversation)
		return Response(serializer.data, status=status.HTTP_200_OK)

	def patch(self, request, pk):
		try:
			conversation = ChatConversation.objects.get(pk=pk)
		except ChatConversation.DoesNotExist:
			return Response({'detail': 'Conversation not found.'}, status=status.HTTP_404_NOT_FOUND)

		title = (request.data.get('title') or '').strip()
		if title:
			conversation.title = title
			conversation.save()

		serializer = ChatConversationSerializer(conversation)
		return Response(serializer.data, status=status.HTTP_200_OK)

	def delete(self, request, pk):
		try:
			conversation = ChatConversation.objects.get(pk=pk)
		except ChatConversation.DoesNotExist:
			return Response({'detail': 'Conversation not found.'}, status=status.HTTP_404_NOT_FOUND)

		conversation.delete()
		return Response({'detail': 'Conversation deleted.'}, status=status.HTTP_204_NO_CONTENT)


class ChatMessageCreateView(APIView):
	"""Add a message to a conversation."""
	permission_classes = [AllowAny]

	def post(self, request, conversation_id):
		role = (request.data.get('role') or 'user').strip()
		content = (request.data.get('content') or '').strip()

		if role not in {'user', 'assistant'}:
			return Response({'detail': 'role must be user or assistant.'}, status=status.HTTP_400_BAD_REQUEST)

		if not content:
			return Response({'detail': 'content is required.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			conversation = ChatConversation.objects.get(pk=conversation_id)
		except ChatConversation.DoesNotExist:
			return Response({'detail': 'Conversation not found.'}, status=status.HTTP_404_NOT_FOUND)

		try:
			message = ChatMessage.objects.create(
				conversation=conversation,
				role=role,
				content=content,
			)
			conversation.save()  # Update updated_at timestamp
			serializer = ChatMessageSerializer(message)
			return Response(serializer.data, status=status.HTTP_201_CREATED)
		except Exception as e:
			logger.exception('Error creating chat message')
			return Response(
				{'detail': f'Error creating message: {str(e)}'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)


class ResumeExportView(APIView):
	"""Export resume in JSON or text format."""
	permission_classes = [AllowAny]

	def post(self, request, pk):
		try:
			resume = Resume.objects.get(pk=pk)
		except Resume.DoesNotExist:
			return Response({'detail': 'Resume not found.'}, status=status.HTTP_404_NOT_FOUND)

		export_format = request.data.get('format', 'json')

		if export_format == 'json':
			# Export as JSON with full structure
			serializer = ResumeSerializer(resume)
			response_data = {
				'success': True,
				'format': 'json',
				'data': serializer.data,
			}
			return Response(response_data, status=status.HTTP_200_OK)

		elif export_format == 'text':
			# Export as plain text
			export_text = f"RESUME: {resume.title}\n"
			export_text += f"Version: {resume.version}\n"
			export_text += f"Last Updated: {resume.updated_at}\n"
			export_text += "=" * 60 + "\n\n"
			export_text += resume.content + "\n"

			return Response(
				{'success': True, 'format': 'text', 'content': export_text}, status=status.HTTP_200_OK
			)

		else:
			return Response(
				{'detail': 'Invalid export format. Use "json" or "text".'},
				status=status.HTTP_400_BAD_REQUEST,
			)


class ResumeListView(generics.ListAPIView):
	"""List all resumes (with optional user filtering)."""
	serializer_class = ResumeSerializer
	permission_classes = [AllowAny]

	def get_queryset(self):
		queryset = Resume.objects.all()
		# Filter by user_id if provided
		user_id = self.request.query_params.get('user_id')
		if user_id:
			queryset = queryset.filter(user_id=user_id)
		return queryset.order_by('-created_at')


class ResumeDuplicateView(APIView):
	"""Create a new version/copy of an existing resume."""
	permission_classes = [AllowAny]

	def post(self, request, pk):
		try:
			original_resume = Resume.objects.get(pk=pk)
		except Resume.DoesNotExist:
			return Response({'detail': 'Resume not found.'}, status=status.HTTP_404_NOT_FOUND)

		# Create a new resume with incremented version
		new_title = f"{original_resume.title} (v{original_resume.version + 1})"
		new_resume = Resume.objects.create(
			title=new_title,
			user=original_resume.user,
			content=original_resume.content,
			version=original_resume.version + 1,
		)

		# Copy related experiences and skills
		for exp in original_resume.experiences.all():
			Experience.objects.create(
				resume=new_resume,
				company=exp.company,
				position=exp.position,
				description=exp.description,
				start_date=exp.start_date,
				end_date=exp.end_date,
			)

		for skill in original_resume.skills.all():
			Skills.objects.create(
				resume=new_resume,
				name=skill.name,
				category=skill.category,
				proficiency=skill.proficiency,
			)

		serializer = ResumeSerializer(new_resume)
		return Response(serializer.data, status=status.HTTP_201_CREATED)


class UserRegistrationView(APIView):
	"""Register a new user."""
	permission_classes = [AllowAny]

	def post(self, request):
		email = request.data.get('email', '').strip().lower()
		password = request.data.get('password', '').strip()
		first_name = request.data.get('first_name', '').strip()
		last_name = request.data.get('last_name', '').strip()

		if not email or not password:
			return Response(
				{'detail': 'Email and password are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		if User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).exists():
			return Response(
				{'detail': 'User with this email already exists.'},
				status=status.HTTP_409_CONFLICT,
			)

		try:
			with transaction.atomic():
				user = User.objects.create_user(
					username=email,
					email=email,
					password=password,
					first_name=first_name,
					last_name=last_name,
				)
				profile, _ = UserProfile.objects.get_or_create(user=user)
				# In development mode, auto-verify the email so testers can sign in immediately.
				if getattr(settings, 'DEBUG', False):
					from django.utils import timezone
					profile.email_verified = True
					profile.email_verified_at = profile.email_verified_at or timezone.now()
					profile.save(update_fields=['email_verified', 'email_verified_at'])
				verification_token = _create_email_verification_token(user)

			try:
				_send_email_verification_email(user, verification_token.token)
			except Exception:
				logger.exception('Failed to send email verification mail for user_id=%s', user.id)

			return Response(
				{
					'success': True,
					'message': 'User registered successfully. Please verify your email before signing in.',
					'user_id': user.id,
					'email': _get_user_email(user),
					'first_name': user.first_name,
					'last_name': user.last_name,
					'role': 'admin' if user.is_superuser else 'user',
					'requires_email_verification': True,
					'profile': UserProfileSerializer(profile, context={'request': request}).data,
					**({'verification_token': verification_token.token} if settings.DEBUG else {}),
				},
				status=status.HTTP_201_CREATED,
			)
		except IntegrityError:
			return Response(
				{'detail': 'User with this email already exists.'},
				status=status.HTTP_409_CONFLICT,
			)
		except Exception as e:
			return Response(
				{'detail': f'Registration failed: {str(e)}'},
				status=status.HTTP_400_BAD_REQUEST,
			)


@method_decorator(ensure_csrf_cookie, name='dispatch')
class CsrfTokenView(APIView):
	"""Set CSRF cookie for SPA clients before unsafe requests."""
	permission_classes = [AllowAny]

	def get(self, request):
		return Response({'detail': 'CSRF cookie set.'}, status=status.HTTP_200_OK)


class VerifyEmailView(APIView):
	"""Verify user email with one-time token."""
	permission_classes = [AllowAny]

	def post(self, request):
		token = (request.data.get('token') or request.query_params.get('token') or '').strip()
		if not token:
			return Response({'detail': 'Verification token is required.'}, status=status.HTTP_400_BAD_REQUEST)

		record = EmailVerificationToken.objects.filter(token=token).select_related('user').first()
		if not record or record.used_at is not None or record.is_expired():
			return Response({'detail': 'Invalid or expired verification link.'}, status=status.HTTP_400_BAD_REQUEST)

		user = record.user
		profile, _ = UserProfile.objects.get_or_create(user=user)
		profile.email_verified = True
		profile.email_verified_at = timezone.now()
		profile.save(update_fields=['email_verified', 'email_verified_at'])

		record.used_at = timezone.now()
		record.save(update_fields=['used_at'])

		return Response(
			{
				'success': True,
				'message': 'Email verified successfully. You can now sign in.',
				'email': _get_user_email(user),
			},
			status=status.HTTP_200_OK,
		)


class UserLoginView(APIView):
	"""Authenticate user and return token (for future token-based auth)."""
	permission_classes = [AllowAny]

	def post(self, request):
		email = request.data.get('email', '').strip().lower()
		password = request.data.get('password', '').strip()

		if not email or not password:
			return Response(
				{'detail': 'Email and password are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		try:
			# Authenticate by email first, then fall back to username for legacy/admin accounts.
			user = None
			target_user = User.objects.filter(email__iexact=email).first()
			if target_user:
				user = authenticate(username=target_user.username, password=password)

			if not user:
				user = authenticate(username=email, password=password)

			if not user:
				return Response(
					{'detail': 'Invalid email or password.'},
					status=status.HTTP_401_UNAUTHORIZED,
				)

			profile, _ = UserProfile.objects.get_or_create(user=user)
			if not user.is_superuser and not profile.email_verified:
				return Response(
					{
						'detail': 'Please verify your email before signing in.',
						'requires_email_verification': True,
					},
					status=status.HTTP_403_FORBIDDEN,
				)

			auth_login(request, user)
			# Keep auth_user.last_login accurate for audit and activity tracking.
			update_last_login(None, user)

			return Response(
				{
					'success': True,
					'message': 'Login successful.',
					'user_id': user.id,
					'email': _get_user_email(user),
					'first_name': user.first_name,
					'last_name': user.last_name,
					'role': 'admin' if user.is_superuser else 'user',
					'last_login': user.last_login,
					'profile': _serialize_profile_data(user, request=request),
				},
				status=status.HTTP_200_OK,
			)
		except Exception as e:
			return Response(
				{'detail': f'Login failed: {str(e)}'},
				status=status.HTTP_400_BAD_REQUEST,
			)


class LogoutAllSessionsView(APIView):
	"""Invalidate all sessions for currently authenticated user."""
	permission_classes = [IsAuthenticated]

	def post(self, request):
		current_session_key = request.session.session_key
		deleted_count = 0

		for session in Session.objects.all():
			data = session.get_decoded()
			if str(data.get('_auth_user_id', '')) != str(request.user.id):
				continue
			if current_session_key and session.session_key == current_session_key:
				continue
			session.delete()
			deleted_count += 1

		auth_logout(request)
		return Response(
			{
				'success': True,
				'message': 'All active sessions were logged out.',
				'invalidated_sessions': deleted_count,
			},
			status=status.HTTP_200_OK,
		)


class AdminUserListView(APIView):
	"""Return the list of all users for admin review."""
	permission_classes = [IsAuthenticated]

	def get(self, request):
		if not request.user.is_superuser:
			return Response(
				{'detail': 'Admin access required.'},
				status=status.HTTP_403_FORBIDDEN,
			)

		users = User.objects.order_by('-date_joined').all()
		payload = []
		for user in users:
			profile = _serialize_profile_data(user, request=request)
			payload.append({
				'id': user.id,
				'email': _get_user_email(user),
				'first_name': user.first_name,
				'last_name': user.last_name,
				'role': 'admin' if user.is_superuser else 'user',
				'is_active': user.is_active,
				'is_staff': user.is_staff,
				'is_superuser': user.is_superuser,
				'date_joined': user.date_joined,
				'last_login': user.last_login,
				'resume_count': user.resumes.count(),
				'profile': profile,
			})

		return Response(
			{
				'count': len(payload),
				'results': payload,
			},
			status=status.HTTP_200_OK,
		)


class UserProfileView(APIView):
	"""Get user profile information."""
	permission_classes = [AllowAny]

	def get(self, request, user_id):
		try:
			user = User.objects.get(id=user_id)
			profile, _ = UserProfile.objects.get_or_create(user=user)
			profile_data = UserProfileSerializer(profile, context={'request': request}).data
			return Response(
				{
					'id': user.id,
					'email': _get_user_email(user),
					'first_name': user.first_name,
					'last_name': user.last_name,
					'date_joined': user.date_joined,
					'last_login': user.last_login,
					'resume_count': user.resumes.count(),
					'profile': profile_data,
					'profile_completeness': _build_profile_completeness(user, profile),
				},
				status=status.HTTP_200_OK,
			)
		except User.DoesNotExist:
			return Response(
				{'detail': 'User not found.'},
				status=status.HTTP_404_NOT_FOUND,
			)

	def patch(self, request, user_id):
		try:
			user = User.objects.get(id=user_id)
		except User.DoesNotExist:
			return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

		profile, _ = UserProfile.objects.get_or_create(user=user)
		remove_profile_photo = str(request.data.get('remove_profile_photo', '')).strip().lower() in {'true', '1', 'yes'}

		first_name = request.data.get('first_name')
		last_name = request.data.get('last_name')
		if first_name is not None:
			user.first_name = str(first_name).strip()
		if last_name is not None:
			user.last_name = str(last_name).strip()
		user.save(update_fields=['first_name', 'last_name'])

		serializer = UserProfileSerializer(profile, data=request.data, partial=True, context={'request': request})
		if not serializer.is_valid():
			return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

		serializer.save()

		if remove_profile_photo and profile.profile_photo:
			profile.profile_photo.delete(save=False)
			profile.profile_photo = None
			profile.save(update_fields=['profile_photo', 'updated_at'])
			serializer = UserProfileSerializer(profile, context={'request': request})

		return Response(
			{
				'success': True,
				'message': 'Profile updated successfully.',
				'id': user.id,
				'email': _get_user_email(user),
				'first_name': user.first_name,
				'last_name': user.last_name,
				'profile': serializer.data,
				'profile_completeness': _build_profile_completeness(user, profile),
			},
			status=status.HTTP_200_OK,
		)


class ForgotPasswordView(APIView):
	"""Generate a password reset link for a registered user."""
	permission_classes = [AllowAny]

	def post(self, request):
		email = (request.data.get('email') or '').strip().lower()
		frontend_reset_base = (request.data.get('frontend_reset_base') or '').strip()

		if not email:
			return Response(
				{'detail': 'Email is required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		generic_message = 'If an account exists for this email, a password reset link has been generated.'

		try:
			user = User.objects.get(email__iexact=email)
		except User.DoesNotExist:
			# Avoid disclosing whether an email is registered.
			return Response({'success': True, 'message': generic_message}, status=status.HTTP_200_OK)

		uid = urlsafe_base64_encode(force_bytes(user.pk))
		token = default_token_generator.make_token(user)

		if frontend_reset_base:
			reset_base = frontend_reset_base
		else:
			reset_base = f"{settings.FRONTEND_BASE_URL.rstrip('/')}/reset-password"

		separator = '&' if '?' in reset_base else '?'
		reset_link = f'{reset_base}{separator}uid={uid}&token={token}'

		email_subject = 'Reset your ResumeAI account password'
		email_message = (
			f'Hi {user.first_name or "there"},\n\n'
			'We received a request to reset your password.\n\n'
			f'Use this link to set a new password:\n{reset_link}\n\n'
			'If you did not request this, you can safely ignore this email.\n'
		)

		try:
			send_mail(
				subject=email_subject,
				message=email_message,
				from_email=settings.DEFAULT_FROM_EMAIL,
				recipient_list=[user.email],
				fail_silently=False,
			)
		except Exception:
			logger.exception('Failed to send password reset email for user_id=%s', user.id)

		response_payload = {
			'success': True,
			'message': generic_message,
		}

		if settings.DEBUG:
			response_payload['reset_link'] = reset_link

		return Response(response_payload, status=status.HTTP_200_OK)


class ResetPasswordConfirmView(APIView):
	"""Set a new password using uid/token pair."""
	permission_classes = [AllowAny]

	def post(self, request):
		uid = (request.data.get('uid') or '').strip()
		token = (request.data.get('token') or '').strip()
		new_password = request.data.get('new_password') or ''

		if not uid or not token or not new_password:
			return Response(
				{'detail': 'uid, token and new_password are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		try:
			user_id = force_str(urlsafe_base64_decode(uid))
			user = User.objects.get(pk=user_id)
		except (TypeError, ValueError, OverflowError, User.DoesNotExist):
			return Response({'detail': 'Invalid or expired reset link.'}, status=status.HTTP_400_BAD_REQUEST)

		if not default_token_generator.check_token(user, token):
			return Response({'detail': 'Invalid or expired reset link.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			validate_password(new_password, user)
		except Exception as e:
			messages = getattr(e, 'messages', [str(e)])
			return Response({'detail': ' '.join(messages)}, status=status.HTTP_400_BAD_REQUEST)

		user.set_password(new_password)
		user.save(update_fields=['password'])

		return Response({'success': True, 'message': 'Password reset successful.'}, status=status.HTTP_200_OK)


class FooterConfigView(APIView):
	"""Provide footer links, social profiles, and contact data for dynamic rendering."""
	permission_classes = [AllowAny]

	def get(self, request):
		data = {
			'brand': {
				'name': 'ResumeAI',
				'tagline': 'AI Career Co-pilot',
				'description': 'Build stronger resumes, match better jobs, and grow your career faster with AI tools designed for results.',
			},
			'quick_links': [
				{'label': 'Home', 'target': 'home'},
				{'label': 'AI Resume Builder', 'target': 'ai-resume-builder'},
				{'label': 'Job Match', 'target': 'job-match'},
				{'label': 'LinkedIn Optimizer', 'target': 'linkedin'},
			],
			'contact': {
				'email': 'support@resumeai.com',
				'phone': '+91 98765 43210',
				'address': 'Bengaluru, India',
			},
			'social': [
				{'name': 'LinkedIn', 'url': 'https://www.linkedin.com', 'icon': 'linkedin'},
				{'name': 'GitHub', 'url': 'https://github.com', 'icon': 'github'},
				{'name': 'X', 'url': 'https://x.com', 'icon': 'x'},
				{'name': 'YouTube', 'url': 'https://www.youtube.com', 'icon': 'youtube'},
			],
		}

		return Response(data, status=status.HTTP_200_OK)


class LinkedInHeadlineOptimizerView(APIView):
	"""Optimize LinkedIn headline for maximum impact."""
	permission_classes = [AllowAny]

	def post(self, request):
		current_headline = request.data.get('current_headline', '').strip()
		job_title = request.data.get('job_title', '').strip()
		skills = request.data.get('skills', '').strip()
		years_experience = request.data.get('years_experience', 0)

		if not current_headline:
			return Response(
				{'detail': 'current_headline is required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key:
			return Response(
				{'detail': 'OPENAI_API_KEY is not configured.'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		client = _build_openai_client(api_key)

		try:
			prompt = f"""Your task is to optimize a LinkedIn headline for maximum recruiter visibility and engagement.

Current Headline: {current_headline}
Job Title: {job_title if job_title else 'Not specified'}
Skills: {skills if skills else 'Not specified'}
Years of Experience: {years_experience if years_experience else 'Not specified'}

Create 3 improved LinkedIn headlines that:
1. Are under 220 characters
2. Include relevant keywords for ATS/search
3. Highlight value proposition
4. Use power words
5. Include metrics or specific achievements if possible

Format your response as:
Headline 1: [headline text]
Why: [brief explanation]

Headline 2: [headline text]
Why: [brief explanation]

Headline 3: [headline text]
Why: [brief explanation]"""

			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=[
					{
						'role': 'system',
						'content': 'You are an expert LinkedIn career coach specializing in profile optimization and recruiter engagement.',
					},
					{
						'role': 'user',
						'content': prompt,
					},
				],
				max_tokens=800,
				temperature=0.7,
			)
			suggestions = ai_response.choices[0].message.content.strip()
		except Exception as e:
			error_msg = str(e)
			if 'insufficient_quota' in error_msg or 'Error code: 429' in error_msg:
				return Response(
					{'detail': 'OpenAI quota exceeded. Please add billing/credits to your OpenAI account and try again.'},
					status=status.HTTP_429_TOO_MANY_REQUESTS,
				)
			if 'invalid_api_key' in error_msg or 'Incorrect API key provided' in error_msg:
				return Response(
					{'detail': 'OpenAI API key is invalid. Update OPENAI_API_KEY in backend .env and restart server.'},
					status=status.HTTP_401_UNAUTHORIZED,
				)
			logger.exception('LinkedIn headline optimization failed: %s', error_msg)
			return Response(
				{'detail': 'Failed to optimize headline due to an AI service error. Please try again shortly.'},
				status=status.HTTP_502_BAD_GATEWAY,
			)

		return Response({
			'original_headline': current_headline,
			'suggestions': suggestions,
		}, status=status.HTTP_200_OK)


class LinkedInSummaryOptimizerView(APIView):
	"""Optimize LinkedIn summary/about section."""
	permission_classes = [AllowAny]

	def post(self, request):
		current_summary = request.data.get('current_summary', '').strip()
		job_title = request.data.get('job_title', '').strip()
		specialties = request.data.get('specialties', '').strip()

		if not current_summary:
			return Response(
				{'detail': 'current_summary is required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key:
			return Response(
				{'detail': 'OPENAI_API_KEY is not configured.'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		client = _build_openai_client(api_key)

		try:
			prompt = f"""Optimize this LinkedIn summary to attract recruiters and showcase professional value.

Current Summary:
{current_summary}

Job Title: {job_title if job_title else 'Not specified'}
Specialties: {specialties if specialties else 'Not specified'}

Provide an improved version that:
1. Opens with a compelling hook (first 2 sentences)
2. Clearly states value proposition
3. Highlights key achievements and metrics
4. Includes relevant keywords for ATS
5. Has clear, scannable structure (short paragraphs/bullet points)
6. Ends with a call-to-action
7. Is 2,000 characters or less
8. Uses "I" or "we" naturally (professional tone)

Format the response as optimized summary directly without extra explanation."""

			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=[
					{
						'role': 'system',
						'content': 'You are an expert LinkedIn profile optimizer who helps professionals attract recruiters.',
					},
					{
						'role': 'user',
						'content': prompt,
					},
				],
				max_tokens=1500,
				temperature=0.7,
			)
			optimized_summary = ai_response.choices[0].message.content.strip()
		except Exception as e:
			return Response(
				{'detail': f'Failed to optimize summary: {str(e)}'},
				status=status.HTTP_502_BAD_GATEWAY,
			)

		return Response({
			'original_summary': current_summary,
			'optimized_summary': optimized_summary,
			'character_count': len(optimized_summary),
		}, status=status.HTTP_200_OK)


class LinkedInSkillsOptimizerView(APIView):
	"""Optimize and reorder LinkedIn skills for maximum visibility."""
	permission_classes = [AllowAny]

	def post(self, request):
		current_skills = request.data.get('current_skills', [])
		job_title = request.data.get('job_title', '').strip()
		target_roles = request.data.get('target_roles', '').strip()

		if not current_skills:
			return Response(
				{'detail': 'current_skills must be a non-empty list.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key:
			return Response(
				{'detail': 'OPENAI_API_KEY is not configured.'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		client = _build_openai_client(api_key)
		skills_text = ', '.join(current_skills[:50])  # Limit to 50 skills

		try:
			prompt = f"""Analyze and optimize this LinkedIn skills list for maximum recruiter visibility.

Current Skills: {skills_text}

Job Title: {job_title if job_title else 'Not specified'}
Target Roles: {target_roles if target_roles else 'Not specified'}

Analysis needed:
1. Which skills should be prioritized (ranked by recruiter demand)?
2. Any skills to remove or consolidate?
3. Any important skills missing for the target roles?
4. Suggested skill order (most valuable first)

Format response as JSON:
{{
  "prioritized_skills": ["skill1", "skill2", ...],
  "skills_to_add": ["skill1", "skill2", ...],
  "skills_to_remove": ["skill1", "skill2", ...],
  "recommendations": "brief recommendations"
}}"""

			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=[
					{
						'role': 'system',
						'content': 'You are a LinkedIn skills optimization expert. Return analysis in valid JSON format.',
					},
					{
						'role': 'user',
						'content': prompt,
					},
				],
				max_tokens=1000,
				temperature=0.7,
			)
			response_text = ai_response.choices[0].message.content.strip()
			
			# Try to parse JSON from response
			try:
				# Extract JSON from the response
				import json
				json_start = response_text.find('{')
				json_end = response_text.rfind('}') + 1
				if json_start >= 0 and json_end > json_start:
					analysis = json.loads(response_text[json_start:json_end])
				else:
					analysis = {
						'prioritized_skills': current_skills,
						'recommendations': response_text,
					}
			except:
				analysis = {
					'prioritized_skills': current_skills,
					'recommendations': response_text,
				}
		except Exception as e:
			return Response(
				{'detail': f'Failed to analyze skills: {str(e)}'},
				status=status.HTTP_502_BAD_GATEWAY,
			)

		return Response({
			'original_skills': current_skills,
			'analysis': analysis,
		}, status=status.HTTP_200_OK)


class LinkedInProfileReviewView(APIView):
	"""Comprehensive LinkedIn profile analysis and optimization recommendations."""
	permission_classes = [AllowAny]

	def post(self, request):
		def _safe_text(value):
			if value is None:
				return ''
			if isinstance(value, str):
				return value.strip()
			if isinstance(value, (list, tuple)):
				return ', '.join(str(item).strip() for item in value if str(item).strip())
			if isinstance(value, dict):
				# Handle accidentally nested payload objects without crashing.
				return ''
			return str(value).strip()

		headline = _safe_text(request.data.get('headline', ''))
		summary = _safe_text(request.data.get('summary', ''))
		skills = request.data.get('skills', [])
		experience = _safe_text(request.data.get('experience', ''))
		target_roles = _safe_text(request.data.get('target_roles', ''))

		if isinstance(skills, str):
			skills = [s.strip() for s in skills.split(',') if s.strip()]
		elif not isinstance(skills, list):
			skills = []

		if not (headline and summary):
			return Response(
				{'detail': 'headline and summary are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		api_key = os.getenv('OPENAI_API_KEY')
		if not api_key:
			return Response(
				{'detail': 'OPENAI_API_KEY is not configured.'},
				status=status.HTTP_500_INTERNAL_SERVER_ERROR,
			)

		client = _build_openai_client(api_key)
		skills_text = ', '.join(skills) if skills else 'Not specified'

		try:
			prompt = f"""Perform a comprehensive LinkedIn profile analysis and provide a recruiter attraction score.

Profile Information:
Headline: {headline}
Summary: {summary[:500]}...
Skills: {skills_text}
Experience: {experience[:300] if experience else 'Not provided'}...
Target Roles: {target_roles if target_roles else 'Not specified'}

Analyze and rate (1-10) the following:
1. Headline effectiveness (SEO, keywords, clarity)
2. Summary quality (engagement, value prop, keywords)
3. Skills optimization (relevance, ordering)
4. Overall recruiter attractiveness

Provide:
- Scores for each section
- Overall "Recruiter Attraction Score" (1-100)
- Top 3 strengths
- Top 3 improvement areas
- Specific action items

Format as JSON:
{{
  "headline_score": 0,
  "summary_score": 0,
  "skills_score": 0,
  "recruiter_attraction_score": 0,
  "strengths": ["strength1", "strength2", "strength3"],
  "improvements": ["improvement1", "improvement2", "improvement3"],
  "action_items": ["action1", "action2", ...],
  "overall_feedback": "detailed feedback"
}}"""

			ai_response = client.chat.completions.create(
				model=_get_chat_model(api_key),
				messages=[
					{
						'role': 'system',
						'content': 'You are a LinkedIn profile analyst. Provide detailed analysis in valid JSON format.',
					},
					{
						'role': 'user',
						'content': prompt,
					},
				],
				max_tokens=1500,
				temperature=0.7,
			)
			response_text = ai_response.choices[0].message.content.strip()
			
			# Parse JSON response
			try:
				import json
				json_start = response_text.find('{')
				json_end = response_text.rfind('}') + 1
				if json_start >= 0 and json_end > json_start:
					analysis = json.loads(response_text[json_start:json_end])
				else:
					analysis = {'feedback': response_text}
			except:
				analysis = {'feedback': response_text}
		except Exception as e:
			return Response(
				{'detail': f'Failed to analyze profile: {str(e)}'},
				status=status.HTTP_502_BAD_GATEWAY,
			)

		return Response(analysis, status=status.HTTP_200_OK)
