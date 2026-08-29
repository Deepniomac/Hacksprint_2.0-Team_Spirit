from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase


class AuthenticationAPITests(APITestCase):
    def test_register_me_refresh_and_logout_flow(self):
        register = self.client.post(
            '/api/auth/register/',
            {
                'name': 'Asha Rao',
                'email': 'asha@example.com',
                'password': 'safe-password-123',
                'preferredLanguage': 'te',
            },
            format='json',
        )
        self.assertEqual(register.status_code, status.HTTP_201_CREATED)
        self.assertTrue(register.data['access'])
        self.assertTrue(register.data['refresh'])

        user = User.objects.get(email='asha@example.com')
        self.assertTrue(user.check_password('safe-password-123'))
        self.assertNotEqual(user.password, 'safe-password-123')
        self.assertEqual(user.profile.name, 'Asha Rao')
        self.assertEqual(user.profile.preferred_language, 'te')

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {register.data['access']}")
        me = self.client.get('/api/auth/me/')
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data['profile']['name'], 'Asha Rao')

        refresh = self.client.post('/api/auth/refresh/', {'refresh': register.data['refresh']}, format='json')
        self.assertEqual(refresh.status_code, status.HTTP_200_OK)

        logout = self.client.post('/api/auth/logout/', {'refresh': refresh.data['refresh']}, format='json')
        self.assertEqual(logout.status_code, status.HTTP_200_OK)
        revoked = self.client.post('/api/auth/refresh/', {'refresh': refresh.data['refresh']}, format='json')
        self.assertEqual(revoked.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_protected_endpoint_rejects_anonymous_requests(self):
        response = self.client.get('/api/records/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
