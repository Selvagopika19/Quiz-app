import { useRouter } from "next/router";
import Link from "next/link";
import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

interface ReviewAnswer {
  question: string;
  options: Record<string, string>;
  selected: string;
  correct: string;
  is_correct: boolean;
}

interface ReviewData {
  attempt_id: number;
  quiz: { topic: string; difficulty: string };
  answers: ReviewAnswer[];
}

export default function ResultPage() {
  const router = useRouter();
  const { attemptId } = router.query;
  const [data, setData] = useState<ReviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch(`${API_BASE}/attempt/${attemptId}/review`, {
      headers: { Authorization: `Token ${token}` },
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.detail || "Failed to load review");
        }
        return body;
      })
      .then(setData)
      .catch((err) => setError(err.message || "Error loading review"));
  }, [attemptId]);

  if (!data) {
    return (
      <div className="layout">
        <nav className="nav">
          <div>AI Quiz</div>
          <div className="nav-links">
            <Link href="/dashboard">Dashboard</Link>
          </div>
        </nav>
        <main className="container">
          {error ? <div className="error">{error}</div> : <p>Loading result...</p>}
        </main>
      </div>
    );
  }

  const total = data.answers.length;
  const correctCount = data.answers.filter((a) => a.is_correct).length;

  return (
    <div className="layout">
      <nav className="nav">
        <div>AI Quiz</div>
        <div className="nav-links">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/history">History</Link>
        </div>
      </nav>
      <main className="container">
        <h1>Result</h1>
        <p>
          Topic: {data.quiz.topic} • Difficulty: {data.quiz.difficulty}
        </p>
        <h2 style={{ marginTop: "1rem" }}>
          Score: {correctCount} / {total}
        </h2>
        <h3 style={{ marginTop: "1.5rem" }}>Answer Review</h3>
        <div className="card-list">
          {data.answers.map((a, idx) => (
            <div key={idx} className="card" style={{ flexDirection: "column", alignItems: "flex-start" }}>
              <div style={{ marginBottom: "0.5rem" }}>
                <strong>Q{idx + 1}.</strong> {a.question}
              </div>
              <div style={{ fontSize: "0.875rem" }}>
                <div>Selected: {a.selected || "No answer"}</div>
                <div>Correct: {a.correct}</div>
                <div style={{ color: a.is_correct ? "#22c55e" : "#f97373" }}>
                  {a.is_correct ? "Correct" : "Incorrect"}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

