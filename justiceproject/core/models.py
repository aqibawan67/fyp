from django_mongodb_backend.fields import ObjectIdAutoField
from django.db import models

class CustomUser(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    cnic = models.BigIntegerField(unique=True, null=True)
    email = models.EmailField(unique=True)
    username = models.CharField(max_length=150)
    password = models.CharField(max_length=128)
    police_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    # Define roles with choices
    ROLE_CHOICES = [
        ("superadmin", "Super Admin"),
        ("usermanager", "User Manager"),
        ("casecreator", "Case Creator"),
        ("investigator", "Investigator"),
        ("forensic", "Forensic"),
        ("prosecutor", "Prosecutor")
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="investigator")
    
    otp = models.CharField(max_length=6, blank=True, null=True)
    otp_verified = models.BooleanField(default=False)
    city = models.CharField(max_length=100, blank=True, null=True)
    police_station = models.CharField(max_length=100, blank=True, null=True)
    towns = models.JSONField(default=list, blank=True, null=True)

    def __str__(self):
        return f"{self.username} ({self.role})"
