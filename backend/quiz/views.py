from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .ai_generator import generate_quiz
from .models import Quiz, Question, Attempt, UserAnswer
from .serializers import UserSerializer, QuizSerializer, AttemptSerializer


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = UserSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    username = request.data.get("username")
    password = request.data.get("password")
    user = authenticate(username=username, password=password)
    if not user:
        return Response({"detail": "Invalid credentials"}, status=status.HTTP_400_BAD_REQUEST)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key})


@api_view(["POST"])
def generate_quiz_view(request):
    topic = request.data.get("topic")
    difficulty = request.data.get("difficulty")
    num_questions = int(request.data.get("num_questions", 5))

    if not topic or not difficulty:
        return Response({"detail": "topic and difficulty are required"}, status=status.HTTP_400_BAD_REQUEST)

    questions_data = generate_quiz(topic, difficulty, num_questions)
    if not questions_data:
        return Response({"detail": "Failed to generate quiz. Please try again."}, status=status.HTTP_502_BAD_GATEWAY)

    quiz = Quiz.objects.create(user=request.user, topic=topic, difficulty=difficulty)

    option_labels = ["A", "B", "C", "D"]
    for q in questions_data:
        options = q.get("options", [])
        if len(options) != 4:
            continue
        answer_label = q.get("answer")
        if answer_label not in option_labels:
            continue
        Question.objects.create(
            quiz=quiz,
            question_text=q.get("question", ""),
            option_a=options[0],
            option_b=options[1],
            option_c=options[2],
            option_d=options[3],
            correct_option=answer_label,
        )

    return Response({"quiz_id": quiz.id}, status=status.HTTP_201_CREATED)


@api_view(["GET"])
def quiz_history(request):
    quizzes = Quiz.objects.filter(user=request.user).order_by("-created_at")
    serializer = QuizSerializer(quizzes, many=True)
    return Response(serializer.data)


@api_view(["GET"])
def quiz_detail(request, pk: int):
    try:
        quiz = Quiz.objects.get(pk=pk, user=request.user)
    except Quiz.DoesNotExist:
        return Response({"detail": "Quiz not found"}, status=status.HTTP_404_NOT_FOUND)
    serializer = QuizSerializer(quiz)
    return Response(serializer.data)


@api_view(["POST"])
def attempt_start(request):
    quiz_id = request.data.get("quiz_id")
    try:
        quiz = Quiz.objects.get(id=quiz_id, user=request.user)
    except Quiz.DoesNotExist:
        return Response({"detail": "Quiz not found"}, status=status.HTTP_404_NOT_FOUND)
    attempt = Attempt.objects.create(user=request.user, quiz=quiz)
    serializer = AttemptSerializer(attempt)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["POST"])
def attempt_submit(request):
    attempt_id = request.data.get("attempt_id")
    answers = request.data.get("answers", [])

    try:
        attempt = Attempt.objects.get(id=attempt_id, user=request.user)
    except Attempt.DoesNotExist:
        return Response({"detail": "Attempt not found"}, status=status.HTTP_404_NOT_FOUND)

    if attempt.completed:
        return Response({"detail": "Attempt already submitted"}, status=status.HTTP_400_BAD_REQUEST)

    question_map = {q.id: q for q in attempt.quiz.questions.all()}
    score = 0

    for ans in answers:
        qid = ans.get("question_id")
        selected = ans.get("selected")
        if qid not in question_map or selected not in ["A", "B", "C", "D"]:
            continue
        question = question_map[qid]
        is_correct = question.correct_option == selected
        if is_correct:
            score += 1
        UserAnswer.objects.create(
            attempt=attempt,
            question=question,
            selected_option=selected,
            is_correct=is_correct,
        )

    attempt.score = score
    attempt.completed = True
    attempt.finished_at = timezone.now()
    attempt.save()

    return Response({"score": score})


@api_view(["GET"])
def attempt_review(request, pk: int):
    try:
        attempt = Attempt.objects.get(id=pk, user=request.user)
    except Attempt.DoesNotExist:
        return Response({"detail": "Attempt not found"}, status=status.HTTP_404_NOT_FOUND)

    answers = attempt.answers.select_related("question").all()
    data = []
    for a in answers:
        q = a.question
        data.append(
            {
                "question": q.question_text,
                "options": {
                    "A": q.option_a,
                    "B": q.option_b,
                    "C": q.option_c,
                    "D": q.option_d,
                },
                "selected": a.selected_option,
                "correct": q.correct_option,
                "is_correct": a.is_correct,
            }
        )
    return Response(
        {
            "attempt_id": attempt.id,
            "quiz": QuizSerializer(attempt.quiz).data,
            "answers": data,
        }
    )

