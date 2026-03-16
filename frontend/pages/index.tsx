import { useEffect } from "react";
import { useRouter } from "next/router";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/login");
  }, [router]);

  return (
    <div className="layout">
      <main className="container">
        <h1>AI Quiz App</h1>
        <p>Redirecting you to the login page...</p>
      </main>
    </div>
  );
}

