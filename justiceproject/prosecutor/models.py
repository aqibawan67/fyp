from django.db import models
from django_mongodb_backend.fields import ObjectIdAutoField

class ProsecutorCaseRequest(models.Model):
    """Main model for handling cases from investigators"""
    id = ObjectIdAutoField(primary_key=True)
    case_id = models.CharField(max_length=100)
    case_number = models.CharField(max_length=100)
    case_detail = models.TextField()
    investigator_id = models.CharField(max_length=100)
    investigator_name = models.CharField(max_length=255, null=True, blank=True)
    prosecutor_id = models.CharField(max_length=100, null=True, blank=True)  # Assigned prosecutor
    evidence_summary = models.TextField(null=True, blank=True)  # Summary of evidence
    investigation_report = models.FileField(upload_to='investigation_reports/', null=True, blank=True)
    
    status = models.CharField(max_length=30, choices=[
        ('pending', 'Pending Review'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
        ('need_improvement', 'Need Improvement'),
        ('resubmitted', 'Resubmitted'),  # Add this new status
        ('sent_to_judge', 'Sent to Judge'),
    ], default='pending')
    
    # Prosecutor response fields
    prosecutor_comments = models.TextField(null=True, blank=True)
    rejection_reason = models.TextField(null=True, blank=True)
    improvement_suggestions = models.TextField(null=True, blank=True)
    
    # Timestamps
    requested_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Judge assignment (when case is sent to judge)
    judge_id = models.CharField(max_length=100, null=True, blank=True)
    sent_to_judge_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'prosecutor_case_request'
        ordering = ['-requested_at']

    def __str__(self):
        return f"Case {self.case_number} - {self.status}"

class JudgeCaseAssignment(models.Model):
    """Model for cases sent to judge by prosecutor"""
    id = ObjectIdAutoField(primary_key=True)
    case_id = models.CharField(max_length=100)
    case_number = models.CharField(max_length=100)
    case_detail = models.TextField()
    prosecutor_id = models.CharField(max_length=100)
    prosecutor_name = models.CharField(max_length=255, null=True, blank=True)
    judge_id = models.CharField(max_length=100, null=True, blank=True)
    judge_name = models.CharField(max_length=255, null=True, blank=True)
    
    # Case documents and evidence
    prosecution_case_file = models.FileField(upload_to='prosecution_files/', null=True, blank=True)
    evidence_documents = models.TextField(null=True, blank=True)  # JSON field or comma-separated file paths
    
    status = models.CharField(max_length=30, choices=[
        ('pending_assignment', 'Pending Judge Assignment'),
        ('assigned', 'Assigned to Judge'),
        ('under_review', 'Under Judicial Review'),
        ('hearing_scheduled', 'Hearing Scheduled'),
        ('completed', 'Case Completed'),
    ], default='pending_assignment')
    
    # Priority and case type
    priority = models.CharField(max_length=10, choices=[
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ], default='medium')
    
    case_type = models.CharField(max_length=50, null=True, blank=True)  # Criminal, Civil, etc.
    
    # Timestamps
    sent_to_judge_at = models.DateTimeField(auto_now_add=True)
    assigned_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Prosecutor notes for judge
    prosecutor_notes = models.TextField(null=True, blank=True)
    recommended_action = models.CharField(max_length=100, null=True, blank=True)

    class Meta:
        db_table = 'judge_case_assignment'
        ordering = ['-sent_to_judge_at']

    def __str__(self):
        return f"Judge Case: {self.case_number} - {self.status}"

class ProsecutorProfile(models.Model):
    """Prosecutor profile model"""
    id = ObjectIdAutoField(primary_key=True)
    user_id = models.CharField(max_length=100, unique=True)  # Reference to CustomUser
    name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=20, null=True, blank=True)
    license_number = models.CharField(max_length=100, unique=True)
    experience_years = models.IntegerField(default=0)
    specialization = models.CharField(max_length=255, null=True, blank=True)
    office_address = models.TextField(null=True, blank=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'prosecutor_profile'

    def __str__(self):
        return f"Prosecutor: {self.name} ({self.license_number})"

# Add this to your prosecutor/models.py file

class ProsecutorNotification(models.Model):
    """Notifications for prosecutors"""
    id = ObjectIdAutoField(primary_key=True)
    prosecutor_id = models.CharField(max_length=100, null=True, blank=True)  # Null means for all prosecutors
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=30, choices=[
        ('new_case', 'New Case Assignment'),
        ('case_update', 'Case Update'),
        ('judge_report_request', 'Judge Report Request'),
        ('evidence_update', 'Evidence Update'),
        ('system_update', 'System Update'),
    ])
    is_read = models.BooleanField(default=False)
    priority = models.CharField(max_length=10, choices=[
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ], default='medium')
    
    related_case_id = models.CharField(max_length=100, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'prosecutor_notification'
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification: {self.title} for Prosecutor {self.prosecutor_id}"