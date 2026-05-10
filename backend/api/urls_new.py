from django.urls import path

from .views import (
	GenerateProfessionalTextView,
	JobMatchView,
	ResumeCreateView,
	ResumeDetailView,
	BulletPointImprovementView,
	GenerateCoverLetterView,
	AIChatAssistantView,
	ChatConversationListCreateView,
	ChatConversationDetailView,
	ChatMessageCreateView,
	ResumeExportView,
	ResumeListView,
	ResumeDuplicateView,
	UserRegistrationView,
	UserLoginView,
	UserProfileView,
	LinkedInHeadlineOptimizerView,
	LinkedInSummaryOptimizerView,
	LinkedInSkillsOptimizerView,
	LinkedInProfileReviewView,
)

urlpatterns = [
	# Authentication
	path('auth/register/', UserRegistrationView.as_view(), name='user-register'),
	path('auth/login/', UserLoginView.as_view(), name='user-login'),
	path('auth/profile/<int:user_id>/', UserProfileView.as_view(), name='user-profile'),
	
	# Resume CRUD
	path('resumes/', ResumeListView.as_view(), name='resumes-list'),
	path('resume/', ResumeCreateView.as_view(), name='resume-create'),
	path('resume/<int:pk>/', ResumeDetailView.as_view(), name='resume-detail'),
	path('resume/<int:pk>/export/', ResumeExportView.as_view(), name='resume-export'),
	path('resume/<int:pk>/duplicate/', ResumeDuplicateView.as_view(), name='resume-duplicate'),
	
	# AI Features
	path('ai/', GenerateProfessionalTextView.as_view(), name='ai-improve-resume'),
	path('job-match/', JobMatchView.as_view(), name='job-match'),
	path('ai/bullets/', BulletPointImprovementView.as_view(), name='ai-bullets'),
	path('ai/cover-letter/', GenerateCoverLetterView.as_view(), name='ai-cover-letter'),
	path('ai/chat/', AIChatAssistantView.as_view(), name='ai-chat-assistant'),

	# Chat Conversations
	path('chat/conversations/', ChatConversationListCreateView.as_view(), name='chat-conversations-list'),
	path('chat/conversations/<int:pk>/', ChatConversationDetailView.as_view(), name='chat-conversation-detail'),
	path('chat/conversations/<int:conversation_id>/messages/', ChatMessageCreateView.as_view(), name='chat-message-create'),

	# LinkedIn Optimizer
	path('linkedin/headline/', LinkedInHeadlineOptimizerView.as_view(), name='linkedin-headline'),
	path('linkedin/summary/', LinkedInSummaryOptimizerView.as_view(), name='linkedin-summary'),
	path('linkedin/skills/', LinkedInSkillsOptimizerView.as_view(), name='linkedin-skills'),
	path('linkedin/review/', LinkedInProfileReviewView.as_view(), name='linkedin-review'),

	# Backward-compatible aliases
	path('resumes-legacy/', ResumeCreateView.as_view(), name='resumes-create-legacy'),
	path('resumes/<int:pk>-legacy/', ResumeDetailView.as_view(), name='resumes-detail-legacy'),
	path('ai/improve-resume/', GenerateProfessionalTextView.as_view(), name='ai-improve-resume-legacy'),
]
