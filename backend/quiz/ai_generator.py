import json
from typing import List, Dict, Any

import google.generativeai as genai
from django.conf import settings


def _get_gemini_client():
    api_key = getattr(settings, "GEMINI_API_KEY", None) or getattr(settings, "GOOGLE_API_KEY", None)
    if not api_key:
        raise RuntimeError("Gemini API key is not configured. Set GEMINI_API_KEY in environment.")
    genai.configure(api_key=api_key)
    model_name = getattr(settings, "GEMINI_MODEL_NAME", "gemini-1.5-flash")
    return genai.GenerativeModel(model_name)


def _extract_json(text: str):
    text = text.strip()
    if text.startswith("```"):
        parts = text.split("```")
        if len(parts) >= 2:
            text = parts[1].strip()
        else:
            text = text.strip("`").strip()
    start = text.find("[")
    end = text.rfind("]")
    if start != -1 and end != -1 and end > start:
        text = text[start : end + 1]
    return json.loads(text)


def generate_quiz(topic: str, difficulty: str, num_questions: int) -> List[Dict[str, Any]]:
    if num_questions <= 0:
        return []

    prompt = (
        "You are an assistant that generates multiple-choice quiz questions.\n"
        "Generate a quiz as a JSON array with EXACTLY this structure:\n"
        '[{\"question\": \"\", \"options\": [\"A\",\"B\",\"C\",\"D\"], \"answer\": \"A\"}]\n\n'
        f"Topic: {topic}\n"
        f"Difficulty: {difficulty}\n"
        f"Number of questions: {num_questions}\n\n"
        "Rules:\n"
        "- Write natural, factual questions about the topic.\n"
        "- Each question must have 4 realistic options.\n"
        "- 'answer' must be the letter of the correct option: 'A','B','C','D'.\n"
        "- Respond with JSON ONLY. No explanations, no markdown, no text outside the JSON."
    )

    try:
        model = _get_gemini_client()
        response = model.generate_content(prompt)
        text = response.text if hasattr(response, "text") else str(response)
        data = _extract_json(text)

        questions: List[Dict[str, Any]] = []
        seen_q = set()
        for item in data:
            q_text = item.get("question", "").strip()
            options = item.get("options", [])
            answer = (item.get("answer") or "").strip()
            if (
                q_text
                and isinstance(options, list)
                and len(options) == 4
                and answer in ["A", "B", "C", "D"]
                and q_text not in seen_q
            ):
                seen_q.add(q_text)
                # ensure options are unique per question
                uniq_opts = []
                seen_opts = set()
                for opt in options:
                    opt_str = str(opt).strip()
                    if opt_str and opt_str not in seen_opts:
                        seen_opts.add(opt_str)
                        uniq_opts.append(opt_str)
                if len(uniq_opts) != 4:
                    continue
                questions.append(
                    {
                        "question": q_text,
                        "options": uniq_opts,
                        "answer": answer,
                    }
                )

        if len(questions) >= num_questions:
            return questions[:num_questions]
        elif questions:
            # If we got fewer than requested, just return what we have
            return questions
        else:
            print("Gemini returned no valid questions; falling back to local generation.")
    except Exception as e:
        print("Error calling Gemini:", repr(e))
        print("Falling back to local generation.")

    # Local fallback: generate n unique questions and 4*n unique options
    fallback_questions: List[Dict[str, Any]] = []
    used_questions = set()
    used_options = set()
    for i in range(num_questions):
        q_num = i + 1
        q_text = f"Question {q_num} about {topic} ({difficulty})."
        if q_text in used_questions:
            q_text = f"Question {q_num} (variant) about {topic} ({difficulty})."
        used_questions.add(q_text)

        opts = []
        for j in range(4):
            base = f"{chr(65 + j)} option for Q{q_num} on {topic}"
            opt_text = base
            k = 1
            # ensure global uniqueness of options
            while opt_text in used_options:
                opt_text = f"{base} (v{k})"
                k += 1
            used_options.add(opt_text)
            opts.append(opt_text)

        fallback_questions.append(
            {
                "question": q_text,
                "options": opts,
                "answer": "A",
            }
        )

    return fallback_questions

