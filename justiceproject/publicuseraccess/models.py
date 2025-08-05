from django.db import models
from django_mongodb_backend.fields import ObjectIdAutoField
from caseadmin.models import CASES

# Create your models here.
class Message(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    case = models.ForeignKey('caseadmin.CASES', on_delete=models.CASCADE)
    sender_user = models.ForeignKey('PublicUser', on_delete=models.CASCADE, null=True, blank=True)
    receiver_lawyer = models.ForeignKey('lawyer.LAWYER', on_delete=models.CASCADE, null=True, blank=True)
    text = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    
class PublicUser(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    name = models.CharField(max_length=100)
    cnic = models.CharField(max_length=15, unique=True, null=True, blank=True,default=None)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15)
    address = models.CharField(max_length=255, blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    town = models.CharField(max_length=100, blank=True, null=True)
    join_date = models.DateField(auto_now_add=True)

    def __str__(self):
        return self.name

class UserCase(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    user = models.ForeignKey(PublicUser, on_delete=models.CASCADE, related_name='user_cases')
    case = models.ForeignKey(CASES, on_delete=models.CASCADE, related_name='case_users')
    linked_at = models.DateTimeField(auto_now_add=True)