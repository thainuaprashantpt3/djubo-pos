
from django.db import migrations, models


def migrate_name_data(apps, schema_editor):
    User = apps.get_model("accounts", "User")

    for user in User.objects.all().iterator():
        first_name = user.first_name or ""
        last_name = user.last_name or ""

        full_name = f"{first_name} {last_name}".strip()

        if not full_name:
            full_name = user.username

        user.name = full_name
        user.save(update_fields=["name"])


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0002_revokedaccesstoken"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="name",
            field=models.CharField(max_length=150, null=True, blank=True),
        ),
        migrations.RunPython(
            migrate_name_data,
            migrations.RunPython.noop,
        ),
        migrations.AlterField(
            model_name="user",
            name="name",
            field=models.CharField(max_length=150),
        ),
        migrations.RemoveField(
            model_name="user",
            name="first_name",
        ),
        migrations.RemoveField(
            model_name="user",
            name="last_name",
        ),
    ]
