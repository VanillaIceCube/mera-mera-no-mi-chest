from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("feeders", "0002_feeder_connection_url"),
    ]

    operations = [
        migrations.RenameField(
            model_name="feeder",
            old_name="last_demo_snack",
            new_name="last_snack_at",
        ),
    ]
