from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import UserProfile


class UserLoginViewTests(APITestCase):
	def setUp(self):
		self.password = 'StrongPass123!'
		self.user = User.objects.create_user(
			username='industry@example.com',
			email='industry@example.com',
			password=self.password,
			first_name='Industry',
			last_name='User',
		)
		profile, _ = UserProfile.objects.get_or_create(user=self.user)
		profile.email_verified = True
		profile.save(update_fields=['email_verified'])

	def test_login_updates_last_login_and_returns_it(self):
		self.assertIsNone(self.user.last_login)

		response = self.client.post(
			reverse('user-login'),
			{'email': 'industry@example.com', 'password': self.password},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.user.refresh_from_db()
		self.assertIsNotNone(self.user.last_login)
		self.assertIsNotNone(response.data.get('last_login'))

	def test_profile_includes_last_login_field(self):
		self.client.post(
			reverse('user-login'),
			{'email': 'industry@example.com', 'password': self.password},
			format='json',
		)

		response = self.client.get(reverse('user-profile', kwargs={'user_id': self.user.id}))
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertIn('last_login', response.data)
		self.assertIn('profile', response.data)

	def test_profile_patch_updates_profile_and_name(self):
		photo = SimpleUploadedFile('avatar.jpg', b'photo-bytes', content_type='image/jpeg')
		response = self.client.patch(
			reverse('user-profile', kwargs={'user_id': self.user.id}),
			{
				'first_name': 'Updated',
				'last_name': 'Candidate',
				'phone': '+91-9876543210',
				'location': 'Bengaluru',
				'headline': 'Frontend Engineer',
				'profile_photo': photo,
			},
			format='multipart',
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.user.refresh_from_db()
		self.assertEqual(self.user.first_name, 'Updated')
		self.assertEqual(self.user.last_name, 'Candidate')
		self.assertEqual(response.data['profile']['phone'], '+91-9876543210')
		self.assertEqual(response.data['profile']['location'], 'Bengaluru')
		self.assertTrue(response.data['profile']['profile_photo_url'])

	def test_profile_patch_removes_existing_photo(self):
		photo = SimpleUploadedFile('avatar.jpg', b'photo-bytes', content_type='image/jpeg')
		self.client.patch(
			reverse('user-profile', kwargs={'user_id': self.user.id}),
			{'profile_photo': photo},
			format='multipart',
		)

		remove_response = self.client.patch(
			reverse('user-profile', kwargs={'user_id': self.user.id}),
			{'remove_profile_photo': 'true'},
			format='multipart',
		)

		self.assertEqual(remove_response.status_code, status.HTTP_200_OK)
		self.assertEqual(remove_response.data['profile']['profile_photo_url'], '')

	def test_profile_uses_username_when_email_is_blank(self):
		legacy_user = User.objects.create_user(
			username='legacy@example.com',
			email='',
			password='LegacyPass123!',
		)

		response = self.client.get(reverse('user-profile', kwargs={'user_id': legacy_user.id}))
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['email'], 'legacy@example.com')
