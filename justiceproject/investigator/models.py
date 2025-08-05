from django.db import models
from django_mongodb_backend.fields import ObjectIdAutoField

# Create your models here.

class InvestigatorEvidence(models.Model):
    id = ObjectIdAutoField(primary_key=True)  # <-- Add this line
    case_id = models.CharField(max_length=100)  # or models.ForeignKey if you use a case model
    complainer_name = models.CharField(max_length=255)
    complainer_detail = models.TextField()
    accused_name = models.CharField(max_length=255)
    accused_detail = models.TextField()
    description = models.TextField()
    document = models.FileField(upload_to='investigator_evidence/', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    uploaded_by = models.CharField(max_length=100)  # store username or custom user id

    def __str__(self):
        return f"Evidence for Case {self.case_id} by {self.uploaded_by}"

class EvidenceRequest(models.Model):
    id = ObjectIdAutoField(primary_key=True)  # <-- Add this line
    case_id = models.CharField(max_length=100)
    investigator_id = models.CharField(max_length=100)
    forensic_user_id = models.CharField(max_length=100, null=True, blank=True)
    case_number = models.CharField(max_length=100, blank=True, null=True)
    case_detail = models.TextField(blank=True, null=True)
    
    status = models.CharField(
        max_length=50, 
        choices=[
            ('pending', 'Pending'),
            ('approved', 'Approved'),
            ('delayed', 'Delayed'),
            ('need_more_time', 'Need More Time'),
            ('completed', 'Completed'),
        ],
        default='pending'
    )
    request_details = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'evidence_requests'

    def __str__(self):
        return f"Request {self.id} - Case {self.case_id}"

class InvestigatorCaseAssignment(models.Model):
    id = ObjectIdAutoField(primary_key=True)  # Unique ID for the assignment
    investigator_id = models.ForeignKey('core.CustomUser', on_delete=models.CASCADE)
    case_id = models.ForeignKey('caseadmin.CASES', on_delete=models.CASCADE)
    assigned_by = models.CharField(max_length=100)
    status = models.CharField(max_length=30, choices=[  # Changed from 20 to 30
        ('active', 'Active Investigation'),
        ('completed', 'Investigation Completed'),
        ('sent_to_prosecutor', 'Sent to Prosecutor'),
        ('accepted_by_prosecutor', 'Accepted by Prosecutor'),
        ('rejected_by_prosecutor', 'Rejected by Prosecutor'),
        ('needs_improvement', 'Needs Improvement'),
    ], default='active')
    assigned_date = models.DateTimeField(auto_now_add=True, blank=True, null=True)
    uploaded_by = models.CharField(max_length=100, blank=True, null=True)  # Store username or custom user id

    def __str__(self):
        return f"Assignment {self.id} - Case {self.case_id}"

class ProsecutorRequest(models.Model):
    """Model for investigator requests to prosecutor"""
    id = ObjectIdAutoField(primary_key=True)
    case_assignment = models.ForeignKey(InvestigatorCaseAssignment, on_delete=models.CASCADE)
    case_id = models.CharField(max_length=100)
    case_number = models.CharField(max_length=100)
    investigator_id = models.CharField(max_length=100)
    
    # Investigation summary and evidence
    investigation_summary = models.TextField()
    evidence_collected = models.TextField(null=True, blank=True)
    investigation_report = models.FileField(upload_to='investigation_reports/', null=True, blank=True)
    
    status = models.CharField(max_length=30, choices=[  # Changed from 20 to 30
        ('pending', 'Pending Prosecutor Review'),
        ('accepted', 'Accepted by Prosecutor'),
        ('rejected', 'Rejected by Prosecutor'),
        ('need_improvement', 'Need Improvement'),
        ('sent_to_judge', 'Sent to Judge'),
    ], default='pending')
    
    # Prosecutor response
    prosecutor_id = models.CharField(max_length=100, null=True, blank=True)
    prosecutor_comments = models.TextField(null=True, blank=True)
    
    requested_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'prosecutor_request'
        ordering = ['-requested_at']

    def __str__(self):
        return f"Prosecutor Request: Case {self.case_number} - {self.status}"

class ProsecutorJurisdiction(models.Model):
    """Model to define prosecutor jurisdictions"""
    id = ObjectIdAutoField(primary_key=True)
    prosecutor_id = models.ForeignKey('core.CustomUser', on_delete=models.CASCADE)
    city = models.CharField(max_length=100, blank=True, null=True)
    police_station = models.CharField(max_length=100, blank=True, null=True)
    district = models.CharField(max_length=100, blank=True, null=True)
    is_primary = models.BooleanField(default=False)  # Primary prosecutor for this jurisdiction
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'prosecutor_jurisdiction'
        unique_together = ('prosecutor_id', 'city', 'police_station')
    
    def __str__(self):
        return f"Prosecutor {self.prosecutor_id.username} - {self.city}/{self.police_station}"

class ProsecutorWorkload(models.Model):
    """Track prosecutor workload for load balancing"""
    id = ObjectIdAutoField(primary_key=True)
    prosecutor_id = models.ForeignKey('core.CustomUser', on_delete=models.CASCADE)
    pending_cases = models.IntegerField(default=0)
    total_cases = models.IntegerField(default=0)
    last_assigned = models.DateTimeField(null=True, blank=True)
    is_available = models.BooleanField(default=True)
    max_capacity = models.IntegerField(default=20)  # Maximum cases at once
    
    class Meta:
        db_table = 'prosecutor_workload'
    
    def __str__(self):
        return f"Workload for {self.prosecutor_id.username}: {self.pending_cases}/{self.max_capacity}"
    

# Add this to your investigator/models.py file

class InvestigatorNotification(models.Model):
    """Notifications for investigators"""
    id = ObjectIdAutoField(primary_key=True)
    investigator_id = models.CharField(max_length=100, null=True, blank=True)  # Null means for all investigators
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=30, choices=[
        ('new_case', 'New Case Assignment'),
        ('case_update', 'Case Update'),
        ('judge_report_request', 'Judge Report Request'),
        ('prosecutor_feedback', 'Prosecutor Feedback'),
        ('evidence_request', 'Evidence Request'),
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
        db_table = 'investigator_notification'
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification: {self.title} for Investigator {self.investigator_id}"