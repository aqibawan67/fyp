from django.db import models
from django_mongodb_backend.fields import ObjectIdAutoField

class JudgeProfile(models.Model):
    """Extended profile for judges"""
    id = ObjectIdAutoField(primary_key=True)
    judge_id = models.CharField(max_length=100, unique=True)
    specialization = models.CharField(max_length=100, null=True, blank=True)
    experience_years = models.IntegerField(default=0)
    court_location = models.CharField(max_length=255, null=True, blank=True)
    contact_number = models.CharField(max_length=20, null=True, blank=True)
    email_notifications = models.BooleanField(default=True)
    sms_notifications = models.BooleanField(default=False)
    case_load_limit = models.IntegerField(default=50)
    bio = models.TextField(null=True, blank=True)
    profile_picture = models.FileField(upload_to='judge_profiles/', null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'judge_profile'

    def __str__(self):
        return f"Judge Profile: {self.judge_id}"

class JudgeCaseUpdate(models.Model):
    """Model for judge's updates and decisions on cases"""
    id = ObjectIdAutoField(primary_key=True)
    case_id = models.CharField(max_length=100)
    case_number = models.CharField(max_length=100)
    judge_id = models.CharField(max_length=100)
    
    # Judge's actions and decisions
    status = models.CharField(max_length=30, choices=[
        ('pending_review', 'Pending Review'),
        ('under_review', 'Under Review'),
        ('evidence_requested', 'Evidence Requested'),
        ('hearing_scheduled', 'Hearing Scheduled'),
        ('case_decided', 'Case Decided'),
        ('case_closed', 'Case Closed'),
    ], default='pending_review')
    
    judge_remarks = models.TextField(null=True, blank=True)
    judge_decision = models.CharField(max_length=30, choices=[
        ('pending', 'Pending Decision'),
        ('guilty', 'Guilty'),
        ('not_guilty', 'Not Guilty'),
        ('case_dismissed', 'Case Dismissed'),
        ('more_evidence_needed', 'More Evidence Needed'),
    ], default='pending')
    
    # Hearing details
    hearing_date = models.DateTimeField(null=True, blank=True)
    hearing_location = models.CharField(max_length=255, null=True, blank=True)
    hearing_notes = models.TextField(null=True, blank=True)
    
    # Case priority and verdict
    priority_level = models.CharField(max_length=10, choices=[
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ], default='medium')
    
    verdict = models.TextField(null=True, blank=True)
    final_decision = models.TextField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'judge_case_update'
        ordering = ['-updated_at']

    def __str__(self):
        return f"Judge Update: Case {self.case_number} - {self.status}"

class CaseEvidence(models.Model):
    """Model for case evidence that judges can review"""
    id = ObjectIdAutoField(primary_key=True)
    case_id = models.CharField(max_length=100)
    case_number = models.CharField(max_length=100)
    evidence_type = models.CharField(max_length=50, choices=[
        ('forensic', 'Forensic Evidence'),
        ('witness', 'Witness Statement'),
        ('document', 'Document'),
        ('photo', 'Photograph'),
        ('video', 'Video'),
        ('audio', 'Audio'),
        ('other', 'Other'),
    ])
    evidence_title = models.CharField(max_length=255)
    evidence_description = models.TextField()
    evidence_file = models.FileField(upload_to='case_evidence/', null=True, blank=True)
    submitted_by = models.CharField(max_length=100)  # investigator_id or forensic_id
    submitted_by_name = models.CharField(max_length=255, null=True, blank=True)
    
    # Judge review
    judge_reviewed = models.BooleanField(default=False)
    judge_comments = models.TextField(null=True, blank=True)
    evidence_weight = models.CharField(max_length=20, choices=[
        ('critical', 'Critical'),
        ('important', 'Important'),
        ('supporting', 'Supporting'),
        ('minor', 'Minor'),
    ], null=True, blank=True)
    
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'case_evidence'
        ordering = ['-submitted_at']

    def __str__(self):
        return f"Evidence: {self.evidence_title} for Case {self.case_number}"

class JudgeNotification(models.Model):
    """Notifications for judges"""
    id = ObjectIdAutoField(primary_key=True)
    judge_id = models.CharField(max_length=100)
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=30, choices=[
        ('new_case', 'New Case Assignment'),
        ('evidence_update', 'Evidence Update'),
        ('hearing_reminder', 'Hearing Reminder'),
        ('system_update', 'System Update'),
        ('case_update', 'Case Update'),
    ])
    is_read = models.BooleanField(default=False)
    priority = models.CharField(max_length=10, choices=[
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    ], default='medium')
    
    related_case_id = models.CharField(max_length=100, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'judge_notification'
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification: {self.title} for Judge {self.judge_id}"

class CaseReportRequest(models.Model):
    """Case reports requested by judges"""
    id = ObjectIdAutoField(primary_key=True)
    case_id = models.CharField(max_length=100)
    case_number = models.CharField(max_length=100)
    judge_id = models.CharField(max_length=100)
    
    report_type = models.CharField(max_length=30, choices=[
        ('investigation', 'Investigation Report'),
        ('forensic', 'Forensic Report'),
        ('witness', 'Witness Report'),
        ('evidence_summary', 'Evidence Summary'),
        ('case_timeline', 'Case Timeline'),
        ('expert_opinion', 'Expert Opinion'),
    ])
    
    request_reason = models.TextField()
    request_details = models.TextField(null=True, blank=True)
    requested_from = models.CharField(max_length=100)  # investigator_id, forensic_id, etc.
    requested_from_name = models.CharField(max_length=255, null=True, blank=True)
    due_date = models.DateTimeField(null=True, blank=True)  # This exists, deadline was the issue

    status = models.CharField(max_length=20, choices=[
        ('requested', 'Requested'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
    ], default='requested')
    
    urgency = models.CharField(max_length=10, choices=[
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ], default='medium')
    
    report_file = models.FileField(upload_to='case_reports/', null=True, blank=True)
    response_notes = models.TextField(null=True, blank=True)
    
    requested_at = models.DateTimeField(auto_now_add=True)
    due_date = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'case_report_request'
        ordering = ['-requested_at']

    def __str__(self):
        return f"Report Request: {self.report_type} for Case {self.case_number}"

class JudgeWorkSchedule(models.Model):
    """Judge's work schedule and availability"""
    id = ObjectIdAutoField(primary_key=True)
    judge_id = models.CharField(max_length=100)
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_available = models.BooleanField(default=True)
    court_room = models.CharField(max_length=50, null=True, blank=True)
    notes = models.TextField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'judge_work_schedule'
        unique_together = ['judge_id', 'date', 'start_time']
        ordering = ['date', 'start_time']

    def __str__(self):
        return f"Schedule: Judge {self.judge_id} on {self.date}"
