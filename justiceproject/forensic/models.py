from django.db import models
from django_mongodb_backend.fields import ObjectIdAutoField
from core.models import CustomUser
from caseadmin.models import CASES

class UserCaseAssignment(models.Model):
    id = ObjectIdAutoField(primary_key=True)  # Unique ID for the assignment
    user_id = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name="user_assignments")  # Link to the user
    case_id = models.ForeignKey(CASES, on_delete=models.CASCADE, related_name="case_assignments")  # Link to the case
    assigned_by = models.CharField(max_length=255)  # Name or ID of the admin who assigned the case
    assigned_date = models.DateTimeField(auto_now_add=True)  # Date and time of assignment
    status = models.CharField(
        max_length=20,
        choices=[("pending", "Pending"), ("active", "Active"), ("completed", "Completed")],
        default="pending"
    )  # Status of the assignment

    def __str__(self):
        return f"Case {self.case_id.id} assigned to {self.user_id.username}"

# Create your models here.

class ForensicEvidence(models.Model):
    id = ObjectIdAutoField(primary_key=True)  # Use ObjectIdAutoField for MongoDB compatibility
    case_id = models.ForeignKey(CASES, on_delete=models.CASCADE, related_name="evidence")
    evidence_type = models.CharField(max_length=255)
    description = models.TextField()
    hash_value = models.CharField(max_length=255)
    image = models.ImageField(upload_to="forensic_evidence/", null=True, blank=True)
    video = models.FileField(upload_to="forensic_evidence/", null=True, blank=True)
    audio = models.FileField(upload_to="forensic_evidence/", null=True, blank=True)
    collected_by = models.CharField(max_length=255)
    collection_date = models.DateTimeField(auto_now_add=True)
    location = models.CharField(max_length=255)
    status = models.CharField(
        max_length=20,
        choices=[("pending", "Pending"), ("active", "Active"), ("completed", "Completed")],
        default="pending"
    )  # Status of the evidence

    def __str__(self):
        return f"{self.evidence_type} for Case {self.case_id}"

class SharedForensicEvidence(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    evidence = models.ForeignKey(ForensicEvidence, on_delete=models.CASCADE, related_name="shared_links")
    investigator_id = models.CharField(max_length=100)  # Or ForeignKey if you want
    case_id = models.CharField(max_length=100)
    shared_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Evidence {self.evidence.id} shared with {self.investigator_id} for case {self.case_id}"
    
# Add this to your forensic/models.py file

class ForensicNotification(models.Model):
    """Notifications for forensic team"""
    id = ObjectIdAutoField(primary_key=True)
    forensic_id = models.CharField(max_length=100, null=True, blank=True)  # Null means for all forensic staff
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=30, choices=[
        ('new_case', 'New Case Assignment'),
        ('evidence_analysis', 'Evidence Analysis Request'),
        ('judge_report_request', 'Judge Report Request'),
        ('urgent_analysis', 'Urgent Analysis Required'),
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
        db_table = 'forensic_notification'
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification: {self.title} for Forensic {self.forensic_id}"
    
# Add to forensic/models.py (keep your existing ForensicEvidence model unchanged)

class BlockchainEvidence(models.Model):
    id = ObjectIdAutoField(primary_key=True)
    evidence = models.ForeignKey(ForensicEvidence, on_delete=models.CASCADE, related_name="blockchain_records")
    
    # Blockchain data
    ipfs_hash = models.CharField(max_length=255)  # Store the IPFS hash
    blockchain_tx_hash = models.CharField(max_length=66, null=True, blank=True)  # Transaction hash
    blockchain_block = models.BigIntegerField(null=True, blank=True)  # Block number
    gas_used = models.BigIntegerField(null=True, blank=True)  # Gas used
    
    # Status tracking
    blockchain_status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('uploading', 'Uploading'),
        ('uploaded', 'Uploaded'),
        ('failed', 'Failed'),
    ], default='pending')
    
    # Error tracking
    blockchain_error = models.TextField(null=True, blank=True)
    
    # Timestamps
    upload_started_at = models.DateTimeField(auto_now_add=True)
    upload_completed_at = models.DateTimeField(null=True, blank=True)
    
    def upload_to_blockchain(self):
        """Upload this evidence hash to blockchain"""
        from .blockchain_utils import BlockchainUploader
        from django.utils import timezone
        
        self.blockchain_status = 'uploading'
        self.save()
        
        try:
            blockchain = BlockchainUploader()
            result = blockchain.store_evidence_hash(
                case_id=str(self.evidence.case_id.id),
                evidence_id=str(self.evidence.id),
                ipfs_hash=self.ipfs_hash,
                evidence_type=self.evidence.evidence_type
            )
            
            if result['success']:
                self.blockchain_tx_hash = result['tx_hash']
                self.blockchain_block = result['block_number']
                self.gas_used = result['gas_used']
                self.blockchain_status = 'uploaded'
                self.upload_completed_at = timezone.now()
                self.blockchain_error = None
                if not blockchain.use_mock:
                    evidence_count = blockchain.get_evidence_count()
                    self.evidence_blockchain_id = evidence_count - 1  # Latest evidence ID
            
            else:
                self.blockchain_status = 'failed'
                self.blockchain_error = result['error']
                
        except Exception as e:
            self.blockchain_status = 'failed'
            self.blockchain_error = str(e)
        
        self.save()
        return self.blockchain_status == 'uploaded'
    
    def get_blockchain_url(self):
        """Get blockchain explorer URL"""
        if self.blockchain_tx_hash:
            return f"https://sepolia.etherscan.io/tx/{self.blockchain_tx_hash}"
        return None
    
    def __str__(self):
        return f"Blockchain record for Evidence {self.evidence.id} - Status: {self.blockchain_status}"