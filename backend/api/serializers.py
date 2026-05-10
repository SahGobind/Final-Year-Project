from rest_framework import serializers
from .models import Experience, Resume, Skills, ResumeFeedback, JobListing, ChatConversation, ChatMessage, UserProfile



class ExperienceSerializer(serializers.ModelSerializer):
	class Meta:
		model = Experience
		fields = ['id', 'resume', 'company', 'position', 'description', 'start_date', 'end_date', 'created_at']
		read_only_fields = ['id', 'created_at']


class SkillsSerializer(serializers.ModelSerializer):
	class Meta:
		model = Skills
		fields = ['id', 'resume', 'name', 'category', 'proficiency', 'created_at']
		read_only_fields = ['id', 'created_at']


class ResumeFeedbackSerializer(serializers.ModelSerializer):
	class Meta:
		model = ResumeFeedback
		fields = ['id', 'resume', 'job_description', 'match_score', 'suggestions', 
				  'matched_skills', 'missing_skills', 'created_at']
		read_only_fields = ['id', 'created_at']


class ResumeSerializer(serializers.ModelSerializer):
	experiences = ExperienceSerializer(many=True, read_only=True)
	skills = SkillsSerializer(many=True, read_only=True)
	feedback = ResumeFeedbackSerializer(many=True, read_only=True)

	class Meta:
		model = Resume
		fields = ['id', 'title', 'user', 'content', 'file', 'created_at', 'updated_at', 
				  'version', 'is_primary', 'experiences', 'skills', 'feedback']
		read_only_fields = ['id', 'created_at', 'updated_at']


class JobListingSerializer(serializers.ModelSerializer):
	skills_list = serializers.SerializerMethodField()

	class Meta:
		model = JobListing
		fields = [
			'id',
			'title',
			'company',
			'location',
			'location_type',
			'job_type',
			'salary',
			'description',
			'skills',
			'skills_list',
			'is_active',
			'created_at',
		]
		read_only_fields = ['id', 'created_at']

	def get_skills_list(self, obj):
		return [skill.strip() for skill in (obj.skills or '').split(',') if skill.strip()]


class ChatMessageSerializer(serializers.ModelSerializer):
	class Meta:
		model = ChatMessage
		fields = ['id', 'role', 'content', 'created_at']
		read_only_fields = ['id', 'created_at']


class ChatConversationSerializer(serializers.ModelSerializer):
	messages = ChatMessageSerializer(many=True, read_only=True)

	class Meta:
		model = ChatConversation
		fields = ['id', 'user', 'title', 'messages', 'created_at', 'updated_at']
		read_only_fields = ['id', 'created_at', 'updated_at']


class UserProfileSerializer(serializers.ModelSerializer):
	profile_photo_url = serializers.SerializerMethodField()

	class Meta:
		model = UserProfile
		fields = [
			'email_verified',
			'email_verified_at',
			'profile_photo',
			'profile_photo_url',
			'phone',
			'location',
			'headline',
			'bio',
			'linkedin_url',
			'website_url',
			'updated_at',
		]
		read_only_fields = ['updated_at']

	def get_profile_photo_url(self, obj):
		if not obj.profile_photo:
			return ''
		request = self.context.get('request') if self.context else None
		if request:
			return request.build_absolute_uri(obj.profile_photo.url)
		return obj.profile_photo.url