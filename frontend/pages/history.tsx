import Link from "next/link";
import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

interface Quiz {
  id: number;
  topic: string;
  difficulty: string;
  created_at: string;
}

export default function HistoryPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch(`${API_BASE}/quiz/history`, {
      headers: { Authorization: `Token ${token}` },
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.detail || "Failed to load history");
        }
        return body;
      })
      .then(setQuizzes)
      .catch((err) => setError(err.message || "Error loading history"));
  }, []);

  return (
    <div className="layout">
      <nav className="nav">
        <div>AI Quiz</div>
        <div className="nav-links">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/create-quiz">Create Quiz</Link>
        </div>
      </nav>
      <main className="container">
        <h1>Quiz History</h1>
        {error && <div className="error">{error}</div>}
        <div className="card-list">
          {quizzes.map((q) => (
            <Link key={q.id} href={`/quiz/${q.id}`} className="card">
              <div>
                <div>{q.topic}</div>
                <div className="progress">
                  Difficulty: {q.difficulty} • {new Date(q.created_at).toLocaleString()}
                </div>
              </div>
              <span className="pill">Open</span>
            </Link>
          ))}
          {quizzes.length === 0 && <p>No history yet.</p>}
        </div>
      </main>
    </div>
  );
}

