from django.apps import AppConfig


class PublicuseraccessConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'publicuseraccess'

    def ready(self):
        import publicuseraccess.signals
