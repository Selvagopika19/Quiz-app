import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

export default function CreateQuizPage() {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("easy");
  const [numQuestions, setNumQuestions] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Please login first.");
      }
      const res = await fetch(`${API_BASE}/quiz/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({ topic, difficulty, num_questions: numQuestions }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Failed to generate quiz");
      }
      router.push(`/quiz/${data.quiz_id}`);
    } catch (err: any) {
      setError(err.message || "Error generating quiz");
    } finally {
      setLoading(false);
    }
  }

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
        <h1>Create Quiz</h1>
        <form onSubmit={handleSubmit}>
          <label>
            Topic
            <input
              className="input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              required
            />
          </label>
          <label>
            Difficulty
            <select
              className="select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
          <label>
            Number of questions
            <input
              className="input"
              type="number"
              min={1}
              max={20}
              value={numQuestions}
              onChange={(e) => setNumQuestions(parseInt(e.target.value || "1", 10))}
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="button" disabled={loading}>
            {loading ? "Generating..." : "Generate Quiz"}
          </button>
        </form>
      </main>
    </div>
  );
}

