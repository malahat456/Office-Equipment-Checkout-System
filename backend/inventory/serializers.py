from rest_framework import serializers
from .models import Equipment


class EquipmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Equipment
        fields = '__all__'
        # Status only changes through the dedicated actions (retire,
        # maintenance, approve, ...), which enforce the workflow rules.
        read_only_fields = ['status']

    def validate_asset_tag(self, value):
        matches = Equipment.objects.filter(asset_tag__iexact=value)

        if self.instance:
            matches = matches.exclude(pk=self.instance.pk)

        if matches.exists():
            raise serializers.ValidationError(
                "Another item already uses this asset tag."
            )

        return value
