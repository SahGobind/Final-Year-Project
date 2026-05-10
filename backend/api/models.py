from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class Resume(models.Model):
	"""Model for storing user resumes with version control."""
	title = models.CharField(max_length=255)
	user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='resumes', null=True, blank=True)
	content = models.TextField(blank=True, help_text="Full resume content in text format")
	file = models.FileField(upload_to='resumes/', null=True, blank=True, help_text="Uploaded resume file (PDF, DOCX)")
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)
	version = models.IntegerField(default=1, help_text="Version number for tracking changes")
	is_primary = models.BooleanField(default=False, help_text="Mark as primary resume")

	class Meta:
		ordering = ['-created_at']

	def __str__(self):
		return f"{self.title} (v{self.version})"


class Experience(models.Model):
	"""Model for storing work experience entries."""
	resume = models.ForeignKey(Resume, on_delete=models.CASCADE, related_name='experiences')
	company = models.CharField(max_length=255)
	position = models.CharField(max_length=255, blank=True)
	description = models.TextField()
	start_date = models.CharField(max_length=10, blank=True, help_text="YYYY-MM format")
	end_date = models.CharField(max_length=10, blank=True, help_text="YYYY-MM format or 'Present'")
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-created_at']

	def __str__(self):
		return f'{self.company} - {self.resume.title}'


class Skills(models.Model):
	"""Model for storing individual skills."""
	resume = models.ForeignKey(Resume, on_delete=models.CASCADE, related_name='skills')
	name = models.CharField(max_length=120)
	category = models.CharField(
		max_length=50,
		choices=[
			('frontend', 'Frontend'),
			('backend', 'Backend'),
			('database', 'Database'),
			('devops', 'DevOps'),
			('soft', 'Soft Skills'),
			('other', 'Other'),
		],
		default='other',
	)
	proficiency = models.CharField(
		max_length=20,
		choices=[('beginner', 'Beginner'), ('intermediate', 'Intermediate'), ('expert', 'Expert')],
		default='intermediate',
	)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['category', 'name']

	def __str__(self):
		return f"{self.name} ({self.get_category_display()})"


class ResumeFeedback(models.Model):
	"""Model for storing AI feedback and suggestions for resumes."""
	resume = models.ForeignKey(Resume, on_delete=models.CASCADE, related_name='feedback')
	job_description = models.TextField(blank=True, help_text="Job description used for analysis")
	match_score = models.IntegerField(null=True, blank=True, help_text="Match score 0-100")
	suggestions = models.TextField(help_text="JSON formatted suggestions")
	matched_skills = models.TextField(blank=True, help_text="JSON list of matched skills")
	missing_skills = models.TextField(blank=True, help_text="JSON list of missing skills")
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-created_at']

	def __str__(self):
		return f"Feedback for {self.resume.title} (Score: {self.match_score}%)"


class JobListing(models.Model):
	"""Database-backed job listing used by AI job matching."""
	title = models.CharField(max_length=255)
	company = models.CharField(max_length=255)
	location = models.CharField(max_length=255, blank=True)
	location_type = models.CharField(
		max_length=20,
		choices=[('Remote', 'Remote'), ('Hybrid', 'Hybrid'), ('On-site', 'On-site')],
		default='Remote',
	)
	job_type = models.CharField(
		max_length=20,
		choices=[('Full-time', 'Full-time'), ('Part-time', 'Part-time'), ('Contract', 'Contract')],
		default='Full-time',
	)
	salary = models.CharField(max_length=120, blank=True)
	description = models.TextField()
	skills = models.TextField(blank=True, help_text='Comma-separated skills list')
	is_active = models.BooleanField(default=True)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ['-created_at']

	def __str__(self):
		return f'{self.title} @ {self.company}'


class ChatConversation(models.Model):
	"""Model for storing AI chat assistant conversations."""
	user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_conversations', null=True, blank=True)
	title = models.CharField(max_length=255, default='New Chat')
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ['-updated_at']

	def __str__(self):
		return f'{self.title} (Created: {self.created_at})'


class ChatMessage(models.Model):
	"""Model for storing individual chat messages in a conversation."""
	conversation = models.ForeignKey(ChatConversation, on_delete=models.CASCADE, related_name='messages')
	role = models.CharField(
		max_length=20,
		choices=[('user', 'User'), ('assistant', 'Assistant')],
		default='user'
	)
	content = models.TextField()
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['created_at']

	def __str__(self):
		return f'{self.role}: {self.content[:50]}'


class UserProfile(models.Model):
	"""Additional profile fields for a user."""
	user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
	email_verified = models.BooleanField(default=False)
	email_verified_at = models.DateTimeField(blank=True, null=True)
	profile_photo = models.FileField(upload_to='profile_photos/', blank=True, null=True)
	phone = models.CharField(max_length=20, blank=True)
	location = models.CharField(max_length=120, blank=True)
	headline = models.CharField(max_length=160, blank=True)
	bio = models.TextField(blank=True)
	linkedin_url = models.URLField(blank=True)
	website_url = models.URLField(blank=True)
	updated_at = models.DateTimeField(auto_now=True)

	def __str__(self):
		return f'Profile: {self.user.email}'


class EmailVerificationToken(models.Model):
	"""One-time token for email verification flow."""
	user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='email_verification_tokens')
	token = models.CharField(max_length=64, unique=True, db_index=True)
	expires_at = models.DateTimeField()
	used_at = models.DateTimeField(blank=True, null=True)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-created_at']

	def is_expired(self):
		return timezone.now() >= self.expires_at

	def __str__(self):
		return f'EmailVerificationToken(user_id={self.user_id}, used={bool(self.used_at)})'
