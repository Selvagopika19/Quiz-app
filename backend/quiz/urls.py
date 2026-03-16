from django.urls import path

from . import views

urlpatterns = [
    path("register", views.register, name="register"),
    path("login", views.login, name="login"),
    path("quiz/generate", views.generate_quiz_view, name="quiz-generate"),
    path("quiz/history", views.quiz_history, name="quiz-history"),
    path("quiz/<int:pk>", views.quiz_detail, name="quiz-detail"),
    path("attempt/start", views.attempt_start, name="attempt-start"),
    path("attempt/submit", views.attempt_submit, name="attempt-submit"),
    path("attempt/<int:pk>/review", views.attempt_review, name="attempt-review"),
]

