from django_mongodb_backend.fields import ObjectIdAutoField
from django.db import models
from caseadmin.fields import MongoJSONField  # Use your existing custom field


class LAWYER(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=11, default="00000000000")
    cnic = models.CharField(max_length=15, unique=True, null=True, blank=True)
    lawyer_id = models.CharField(max_length=30, unique=True)  # Unique lawyer ID
    address = models.CharField(max_length=255, null=True, blank=True)
    rank_id = models.IntegerField(null=True, blank=True)
    position = models.CharField(
        max_length=50,
        choices=[
            ("intern", "Intern"),
            ("junior", "Junior Advocate"),
            ("high_court", "Advocate High Court"),
            ("supreme_court", "Advocate Supreme Court"),
            ("senior", "Senior Advocate"),
            ("barrister", "Barrister"),
            ("attorney_general", "Attorney General"),
        ],
        default="junior"
    )
    specialization = models.CharField(max_length=255, null=True, blank=True)
    court_access = MongoJSONField(default=list)  # e.g. ["Civil", "Criminal", "Family"]
    profile_image = models.ImageField(upload_to='lawyer_profiles/', null=True, blank=True)
    status = models.CharField(
        max_length=10,
        choices=[("active", "Active"), ("inactive", "Inactive")],
        default="active"
    )
    join_date = models.DateField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.get_position_display()}"

    def save(self, *args, **kwargs):
        if not self.rank_id:
            position_rank_map = {
                "intern": 1,
                "junior": 2,
                "high_court": 3,
                "supreme_court": 4,
                "senior": 5,
                "barrister": 6,
                "attorney_general": 7
            }
            self.rank_id = position_rank_map.get(self.position, 2)
        super().save(*args, **kwargs)
