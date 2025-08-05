# Add this migration for the missing field
# Create forensic/migrations/0004_add_blockchain_id.py

from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [
        ('forensic', '0003_blockchainevidence'),
    ]

    operations = [
        migrations.AddField(
            model_name='blockchainevidence',
            name='evidence_blockchain_id',
            field=models.IntegerField(blank=True, null=True),
        ),
    ]