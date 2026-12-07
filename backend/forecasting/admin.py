from django.contrib import admin
from .models import MLModel, ModelEvaluationResult, PredictionBatch, PredictionRecord

admin.site.register(MLModel)
admin.site.register(ModelEvaluationResult)
admin.site.register(PredictionBatch)
admin.site.register(PredictionRecord)
