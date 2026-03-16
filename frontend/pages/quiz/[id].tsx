import { useRouter } from "next/router";
import Link from "next/link";
import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

interface Question {
  id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
}

interface Quiz {
  id: number;
  topic: string;
  difficulty: string;
  questions: Question[];
}

export default function QuizPage() {
  const router = useRouter();
  const { id } = router.query;
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    async function load() {
      try {
        const resQuiz = await fetch(`${API_BASE}/quiz/${id}`, {
          headers: { Authorization: `Token ${token}` },
        });
        const dataQuiz = await resQuiz.json().catch(() => ({}));
        if (!resQuiz.ok) {
          throw new Error(dataQuiz.detail || "Failed to load quiz");
        }
        setQuiz(dataQuiz);

        const resAttempt = await fetch(`${API_BASE}/attempt/start`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify({ quiz_id: id }),
        });
        const dataAttempt = await resAttempt.json().catch(() => ({}));
        if (!resAttempt.ok) {
          throw new Error(dataAttempt.detail || "Failed to start attempt");
        }
        setAttemptId(dataAttempt.id);
      } catch (err: any) {
        setError(err.message || "Error loading quiz");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  function selectOption(questionId: number, option: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  }

  async function handleSubmit() {
    if (!attemptId || !quiz) return;
    setSubmitting(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login again.");
      const payload = {
        attempt_id: attemptId,
        answers: quiz.questions.map((q) => ({
          question_id: q.id,
          selected: answers[q.id] || "",
        })),
      };
      const res = await fetch(`${API_BASE}/attempt/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Failed to submit attempt");
      }
      router.push(`/result/${attemptId}`);
    } catch (err: any) {
      setError(err.message || "Error submitting quiz");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="layout">
        <nav className="nav">
          <div>AI Quiz</div>
          <div className="nav-links">
            <Link href="/dashboard">Dashboard</Link>
          </div>
        </nav>
        <main className="container">
          <p>Loading quiz...</p>
        </main>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="layout">
        <nav className="nav">
          <div>AI Quiz</div>
          <div className="nav-links">
            <Link href="/dashboard">Dashboard</Link>
          </div>
        </nav>
        <main className="container">
          <p>Quiz not found.</p>
        </main>
      </div>
    );
  }

  const question = quiz.questions[currentIndex];
  const selected = answers[question.id];
  const total = quiz.questions.length;

  return (
    <div className="layout">
      <nav className="nav">
        <div>AI Quiz</div>
        <div className="nav-links">
          <Link href="/dashboard">Dashboard</Link>
        </div>
      </nav>
      <main className="container">
        <h1>{quiz.topic}</h1>
        <div className="progress">
          Question {currentIndex + 1} of {total} • Difficulty: {quiz.difficulty}
        </div>
        {error && <div className="error">{error}</div>}
        <div className="question">
          <p>{question.question_text}</p>
        </div>
        <div className="options">
          {[
            ["A", question.option_a],
            ["B", question.option_b],
            ["C", question.option_c],
            ["D", question.option_d],
          ].map(([key, text]) => (
            <button
              key={key}
              className={`option-btn ${selected === key ? "selected" : ""}`}
              onClick={() => selectOption(question.id, key)}
            >
              <strong>{key}.</strong> {text}
            </button>
          ))}
        </div>
        <div style={{ marginTop: "1rem", display: "flex", justifyContent: "space-between" }}>
          <button
            className="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          >
            Previous
          </button>
          {currentIndex < total - 1 ? (
            <button
              className="button"
              onClick={() => setCurrentIndex((i) => Math.min(total - 1, i + 1))}
            >
              Next
            </button>
          ) : (
            <button className="button" disabled={submitting} onClick={handleSubmit}>
              {submitting ? "Submitting..." : "Submit Quiz"}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

