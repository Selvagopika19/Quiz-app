import Link from "next/link";
import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

interface Quiz {
  id: number;
  topic: string;
  difficulty: string;
  created_at: string;
}

export default function DashboardPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(`${API_BASE}/quiz/history`, {
      headers: { Authorization: `Token ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.detail || "Failed to load history");
        }
        return res.json();
      })
      .then(setQuizzes)
      .catch((err) => setError(err.message || "Error loading history"));
  }, []);

  return (
    <div className="layout">
      <nav className="nav">
        <div>AI Quiz</div>
        <div className="nav-links">
          <Link href="/create-quiz">Create Quiz</Link>
          <Link href="/history">History</Link>
        </div>
      </nav>
      <main className="container">
        <h1>Dashboard</h1>
        <p>Welcome back! Generate a new quiz or continue with your history.</p>
        <div style={{ marginTop: "1rem" }}>
          <Link href="/create-quiz" className="button">
            Generate New Quiz
          </Link>
        </div>
        <h2 style={{ marginTop: "2rem" }}>Recent Quizzes</h2>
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
              <span className="pill">View</span>
            </Link>
          ))}
          {quizzes.length === 0 && <p>No quizzes yet. Create your first one!</p>}
        </div>
      </main>
    </div>
  );
}

