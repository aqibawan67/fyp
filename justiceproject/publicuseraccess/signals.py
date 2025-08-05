from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.mail import send_mail
from caseadmin.models import CASES
from .models import PublicUser, UserCase

@receiver(post_save, sender=CASES)
def auto_link_user_case(sender, instance, created, **kwargs):
    # Only link if the case has a CNIC
    if instance.cnic:
        try:
            user = PublicUser.objects.get(cnic=instance.cnic)
            # Create the link if it doesn't exist
            obj, created_link = UserCase.objects.get_or_create(user=user, case=instance)
            if created_link:
                # Send email notification
                print(user.email)  # Debugging line to check email
                send_mail(
                    subject="New Case Linked to Your CNIC",
                    message="A new case has been registered against your CNIC. Please check your portal. Thank you, Evidence Signal System.",
                    from_email="artclasses@comradehusnain.art",  # Use your sender email
                    recipient_list=[user.email],
                    fail_silently=True,  # Set to False for debugging
                )
        except PublicUser.DoesNotExist:
            pass  # No user with this CNIC, do nothing