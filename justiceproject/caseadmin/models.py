from django_mongodb_backend.fields import ObjectIdAutoField
from django.db import models
from .fields import MongoJSONField  # Import our custom field

class CASES(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    case_number = models.IntegerField(unique=True, null=True, blank=True)
    phone = models.CharField(max_length=11, default="00000000000")
    case_detail = models.TextField(null=True, blank=True, default="No details provided")
    date = models.DateField()
    fir_number = models.CharField(max_length=20, unique=True, null=True, blank=True)
    fir_upload = models.FileField(upload_to='fir_uploads/', null=True, blank=True)
    cnic = models.CharField(max_length=15, null=True, blank=True)
    cnic_against = models.CharField(max_length=15, null=True, blank=True)
    nameofcomplainer= models.CharField(max_length=255, null=True, blank=True)
    nameofaccused = models.CharField(max_length=255, null=True, blank=True)
    phone_against = models.CharField(max_length=11, null=True, blank=True)
    fir_time = models.TimeField(null=True, blank=True)
    case_type = models.CharField(max_length=100, null=True, blank=True)
    forensic_needed = models.BooleanField(default=False)
    location = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    town = models.CharField(max_length=100)
    police_station = models.CharField(max_length=100)
    assigned_lawyer_id = models.CharField(max_length=50, null=True, blank=True)  # Store lawyer ObjectId as string

    assigned_to = MongoJSONField(default=list)  # Using our custom field instead
    status = models.CharField(
        max_length=20,
        choices=[("pending", "Pending"), ("active", "Active"), ("complete", "Complete")],
        default="pending"
    )

    def __str__(self):
        return f"Case {self.id} - {self.case_detail[:30]}"

    def save(self, *args, **kwargs):
        if not self.case_number:
            last = CASES.objects.order_by('-case_number').first()
            self.case_number = (last.case_number + 1) if last and last.case_number else 1
        
        # Ensure any ObjectIds in assigned_to are converted to strings before saving
        if self.assigned_to:
            self.assigned_to = [str(user_id) for user_id in self.assigned_to]
            
        super().save(*args, **kwargs)

