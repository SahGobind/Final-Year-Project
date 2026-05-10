from django.apps import AppConfig


class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'

    def ready(self):
        # Ensure profile records stay in sync with auth users.
        from . import signals  # noqa: F401
