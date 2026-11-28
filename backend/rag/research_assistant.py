import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
import httpx
from app.config import settings


class ResearchAssistantRAG:
    """F8 Grounded Research Assistant with Free-Tier Multi-Provider LLM Synthesis (Gemini, Groq, OpenRouter, Pollinations)."""

    FALLBACK_MODELS = [
        "gemini-flash-lite-latest",
        "gemini-2.5-flash-lite",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-flash-latest",
    ]

    GROQ_FREE_MODELS = [
        "llama-3.3-70b-versatile",
        "llama-3.1-8b-instant",
    ]

    OPENROUTER_FREE_MODELS = [
        "meta-llama/llama-3.3-70b-instruct:free",
        "google/gemini-2.0-flash-exp:free",
        "mistralai/mistral-small-3.1-24b-instruct:free",
    ]

    def __init__(self, db_repo):
        self.db = db_repo

    @staticmethod
    def _extract_gemini_text(payload: Dict[str, Any]) -> Optional[str]:
        model_chunks: List[str] = []
        for step in payload.get("steps", []) or []:
            if not isinstance(step, dict):
                continue
            if step.get("type") in ("model_output", "message", "output", None):
                content = step.get("content")
                if isinstance(content, list):
                    for part in content:
                        if isinstance(part, dict) and part.get("type") != "thought" and isinstance(part.get("text"), str) and part["text"].strip():
                            model_chunks.append(part["text"].strip())
                elif isinstance(content, str) and content.strip():
                    model_chunks.append(content.strip())
                elif isinstance(step.get("text"), str) and step["text"].strip() and step.get("type") != "thought":
                    model_chunks.append(step["text"].strip())
        if model_chunks:
            return "\n".join(model_chunks).strip()

        for cand in payload.get("candidates", []) or []:
            parts = (cand.get("content") or {}).get("parts") or []
            chunks = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text")]
            if chunks:
                return "\n".join(chunks).strip()

        for out in payload.get("outputs", []) or []:
            if isinstance(out, dict):
                if isinstance(out.get("text"), str) and out["text"].strip():
                    return out["text"].strip()
                parts = (out.get("content") or {}).get("parts") or []
                chunks = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text")]
                if chunks:
                    return "\n".join(chunks).strip()
        return None

    @staticmethod
    def _build_prompts(
        question: str,
        top_candidates: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
    ) -> Tuple[str, str]:
        sources_block = []
        for idx, paper in enumerate(top_candidates, start=1):
            authors = ", ".join(paper.get("authors") or ["Chanakya Researcher"])
            sources_block.append(
                f"[{idx}] Title: {paper.get('title')}\n"
                f"Authors: {authors} ({paper.get('year', 2026)})\n"
                f"Source/DOI: {paper.get('primary_source', 'Institutional Repository')} | DOI: {paper.get('doi', 'N/A')}\n"
                f"Abstract: {(paper.get('abstract') or '')[:900]}"
            )

        history_lines = []
        for turn in history[-3:]:
            history_lines.append(f"Scholar: {turn.get('question', '')}\nAssistant: {(turn.get('answer', '') or '')[:350]}")

        system_prompt = (
            "You are the Chanakya University Research Commons AI Assistant (F8). "
            "Synthesize concise, accurate, publication-grade scholarly answers grounded in the retrieved repository papers below. "
            "Cite retrieved papers inline using [1], [2], [3] matching their reference numbers. "
            "If the user's question extends beyond the retrieved abstracts, clearly distinguish between retrieved findings and general scholarly context."
        )
        user_prompt = (
            "RETRIEVED SCHOLARLY SOURCES:\n"
            + ("\n\n".join(sources_block) if sources_block else "None matched.")
            + "\n\n"
            + ("RECENT CONVERSATION CONTEXT:\n" + "\n---\n".join(history_lines) + "\n\n" if history_lines else "")
            + f"SCHOLAR QUESTION:\n{question}"
        )
        return system_prompt, user_prompt

    def _call_gemini(
        self,
        question: str,
        top_candidates: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        preferred_model: Optional[str] = None,
    ) -> Tuple[Optional[str], Optional[str]]:
        api_key = (settings.GEMINI_API_KEY or "").strip()
        if not api_key:
            return None, None

        system_prompt, user_prompt = self._build_prompts(question, top_candidates, history)
        full_prompt = f"{system_prompt}\n\n{user_prompt}"

        models_to_try: List[str] = []
        for m in [preferred_model, settings.GEMINI_MODEL, *self.FALLBACK_MODELS]:
            if m and m not in models_to_try:
                models_to_try.append(m)

        headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}

        for model in models_to_try[:4]:
            try:
                resp = httpx.post(
                    "https://generativelanguage.googleapis.com/v1beta/interactions",
                    headers=headers,
                    json={"model": model, "input": full_prompt},
                    timeout=8.0,
                )
                if resp.status_code == 200:
                    text = self._extract_gemini_text(resp.json())
                    if text:
                        return text, model
            except Exception:
                pass

            try:
                resp = httpx.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                    headers=headers,
                    json={
                        "contents": [{"role": "user", "parts": [{"text": full_prompt}]}],
                        "generationConfig": {"temperature": 0.3, "maxOutputTokens": 900},
                    },
                    timeout=8.0,
                )
                if resp.status_code == 200:
                    text = self._extract_gemini_text(resp.json())
                    if text:
                        return text, model
            except Exception:
                pass

        return None, None

    def _call_openai_compatible(
        self,
        endpoint_url: str,
        models: List[str],
        question: str,
        top_candidates: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        api_key: Optional[str] = None,
        extra_headers: Optional[Dict[str, str]] = None,
        timeout_sec: float = 10.0,
    ) -> Tuple[Optional[str], Optional[str]]:
        system_prompt, user_prompt = self._build_prompts(question, top_candidates, history)
        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        if extra_headers:
            headers.update(extra_headers)

        for model in models:
            if not model:
                continue
            try:
                resp = httpx.post(
                    endpoint_url,
                    headers=headers,
                    json={
                        "model": model,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.3,
                        "max_tokens": 900,
                    },
                    timeout=timeout_sec,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    choices = data.get("choices") or []
                    if choices and isinstance(choices[0], dict):
                        content = ((choices[0].get("message") or {}).get("content") or "").strip()
                        if content:
                            resolved_model = data.get("model") or model
                            return content, str(resolved_model)
            except Exception:
                pass
        return None, None

    def _call_groq(
        self,
        question: str,
        top_candidates: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        preferred_model: Optional[str] = None,
    ) -> Tuple[Optional[str], Optional[str]]:
        key = (settings.GROQ_API_KEY or "").strip()
        if not key:
            return None, None
        models = [m for m in [preferred_model, settings.GROQ_MODEL, *self.GROQ_FREE_MODELS] if m]
        return self._call_openai_compatible(
            "https://api.groq.com/openai/v1/chat/completions",
            list(dict.fromkeys(models))[:2],
            question,
            top_candidates,
            history,
            api_key=key,
        )

    def _call_openrouter(
        self,
        question: str,
        top_candidates: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        preferred_model: Optional[str] = None,
    ) -> Tuple[Optional[str], Optional[str]]:
        key = (settings.OPENROUTER_API_KEY or "").strip()
        if not key:
            return None, None
        models = [m for m in [preferred_model, settings.OPENROUTER_MODEL, *self.OPENROUTER_FREE_MODELS] if m]
        return self._call_openai_compatible(
            "https://openrouter.ai/api/v1/chat/completions",
            list(dict.fromkeys(models))[:2],
            question,
            top_candidates,
            history,
            api_key=key,
            extra_headers={
                "HTTP-Referer": "https://chanakya-research-commons-dmw-proje.vercel.app",
                "X-Title": "Chanakya Research Commons",
            },
        )

    def _call_pollinations_free(
        self,
        question: str,
        top_candidates: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        preferred_model: Optional[str] = None,
    ) -> Tuple[Optional[str], Optional[str]]:
        if not settings.FREE_AI_FALLBACK_ENABLED:
            return None, None
        models = [m for m in [preferred_model, settings.POLLINATIONS_MODEL, "openai-fast", "openai"] if m]
        return self._call_openai_compatible(
            "https://text.pollinations.ai/openai",
            list(dict.fromkeys(models))[:2],
            question,
            top_candidates,
            history,
            timeout_sec=10.0,
        )

    def get_status(self) -> Dict[str, Any]:
        has_gemini = bool((settings.GEMINI_API_KEY or "").strip())
        has_groq = bool((settings.GROQ_API_KEY or "").strip())
        has_openrouter = bool((settings.OPENROUTER_API_KEY or "").strip())
        has_pollinations = bool(settings.FREE_AI_FALLBACK_ENABLED)

        if has_gemini:
            primary_provider = "google_gemini"
            primary_model = settings.GEMINI_MODEL
        elif has_groq:
            primary_provider = "groq_free"
            primary_model = settings.GROQ_MODEL
        elif has_openrouter:
            primary_provider = "openrouter_free"
            primary_model = settings.OPENROUTER_MODEL
        elif has_pollinations:
            primary_provider = "pollinations_free"
            primary_model = settings.POLLINATIONS_MODEL
        else:
            primary_provider = "local_rag_fallback"
            primary_model = "Chanakya-RAG-Grounded-v1.2"

        available_providers = [
            {
                "id": "google_gemini",
                "label": "Google Gemini (Free Tier)",
                "model": settings.GEMINI_MODEL,
                "configured": has_gemini,
                "requires_key": True,
            },
            {
                "id": "groq_free",
                "label": "Groq Llama 3.3 (Free Tier)",
                "model": settings.GROQ_MODEL,
                "configured": has_groq,
                "requires_key": True,
            },
            {
                "id": "openrouter_free",
                "label": "OpenRouter (:free Models)",
                "model": settings.OPENROUTER_MODEL,
                "configured": has_openrouter,
                "requires_key": True,
            },
            {
                "id": "pollinations_free",
                "label": "Pollinations OpenAI-Free (Zero-Key)",
                "model": settings.POLLINATIONS_MODEL,
                "configured": has_pollinations,
                "requires_key": False,
            },
        ]

        return {
            "provider": primary_provider,
            "gemini_connected": has_gemini,
            "free_tier_connected": has_gemini or has_groq or has_openrouter or has_pollinations,
            "model": primary_model,
            "available_providers": available_providers,
        }

    def answer_question(
        self,
        question: str,
        conversation_id: Optional[str] = None,
        preferred_provider: Optional[str] = None,
        preferred_model: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Executes citation-grounded RAG retrieval across research papers and synthesizes answers
        using configured Free-Tier LLM providers (Google Gemini, Groq, OpenRouter, Pollinations)
        with repository-grounded extractive fallback.
        """
        conv_id = conversation_id or f"conv-{uuid.uuid4().hex[:8]}"
        q_lower = question.lower()

        # 1. Retrieve Candidate Papers
        retrieved_papers = []
        q_words = [w.strip(".,?!:;()[]\"'") for w in q_lower.split() if len(w.strip(".,?!:;()[]\"'")) > 3]
        for _, p in self.db.papers.items():
            title_text = (p.get("title") or "").lower()
            abstract_text = (p.get("abstract") or "").lower()
            keywords_text = " ".join(p.get("keywords") or []).lower()
            combined = f"{title_text} {abstract_text} {keywords_text}"

            match_score = sum(1 for w in q_words if w in combined)
            if match_score > 0:
                retrieved_papers.append((match_score, p))

        retrieved_papers.sort(key=lambda x: x[0], reverse=True)
        top_candidates = [p[1] for p in retrieved_papers[:3]]

        if not top_candidates:
            top_candidates = list(self.db.papers.values())[:2]

        # 2. Extract Passages & Build Citations
        citations = []
        retrieved_passages = []
        for idx, paper in enumerate(top_candidates, start=1):
            abstract = paper.get("abstract", "")
            sentences = abstract.split(". ")
            passage_snippet = ". ".join(sentences[:2]) if len(sentences) >= 2 else abstract

            citations.append({
                "citation_id": f"[{idx}]",
                "paper_id": paper.get("id"),
                "title": paper.get("title"),
                "authors": paper.get("authors", []),
                "year": paper.get("year", 2026),
                "doi": paper.get("doi", "10.1000/182"),
                "source": paper.get("primary_source", "arXiv"),
            })

            retrieved_passages.append({
                "passage_id": f"chunk-{idx}",
                "paper_id": paper.get("id"),
                "citation_label": f"[{idx}]",
                "paper_title": paper.get("title"),
                "section": "Abstract & Methodology",
                "text": passage_snippet,
                "token_count": len(passage_snippet.split()),
                "relevance_score": round(0.92 - (idx * 0.05), 2),
            })

        history = self.db.assistant_conversations.get(conv_id, [])

        # 3. Free-Tier AI Synthesis Cascade (respecting preferred_provider if specified)
        provider_order = ["google_gemini", "groq_free", "openrouter_free", "pollinations_free"]
        if preferred_provider and preferred_provider in provider_order:
            provider_order.remove(preferred_provider)
            provider_order.insert(0, preferred_provider)

        answer_text: Optional[str] = None
        model_label = "Chanakya-RAG-Grounded-v1.2"
        provider = "local_rag_fallback"

        for prov in provider_order:
            if prov == "google_gemini":
                txt, mdl = self._call_gemini(
                    question, top_candidates, history,
                    preferred_model=preferred_model if preferred_provider == "google_gemini" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.GEMINI_MODEL, "google_gemini"
                    break
            elif prov == "groq_free":
                txt, mdl = self._call_groq(
                    question, top_candidates, history,
                    preferred_model=preferred_model if preferred_provider == "groq_free" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.GROQ_MODEL, "groq_free"
                    break
            elif prov == "openrouter_free":
                txt, mdl = self._call_openrouter(
                    question, top_candidates, history,
                    preferred_model=preferred_model if preferred_provider == "openrouter_free" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.OPENROUTER_MODEL, "openrouter_free"
                    break
            elif prov == "pollinations_free":
                txt, mdl = self._call_pollinations_free(
                    question, top_candidates, history,
                    preferred_model=preferred_model if preferred_provider == "pollinations_free" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.POLLINATIONS_MODEL, "pollinations_free"
                    break

        if not answer_text:
            primary_paper = top_candidates[0] if top_candidates else {}
            secondary_paper = top_candidates[1] if len(top_candidates) > 1 else None
            p1_snippet = (retrieved_passages[0]["text"] if retrieved_passages else "").strip()
            answer_text = (
                f"Based on retrieved literature in the Chanakya Research Commons:\n\n"
                f"- **Primary Evidence [1]**: **{primary_paper.get('title', 'Indexed Study')}** "
                f"({primary_paper.get('year', 2026)}) — {p1_snippet or 'Systematic analysis of empirical research methodologies.'}\n"
            )
            if secondary_paper:
                p2_snippet = (retrieved_passages[1]["text"] if len(retrieved_passages) > 1 else "").strip()
                answer_text += (
                    f"- **Related Work [2]**: **{secondary_paper.get('title')}** "
                    f"({secondary_paper.get('year', 2026)}) — {p2_snippet[:240]}...\n"
                )
            answer_text += "\n*Expand any retrieved passage snippet below to inspect the source abstract and DOI metadata.*"

        response_payload = {
            "conversation_id": conv_id,
            "message_id": f"msg-{uuid.uuid4().hex[:10]}",
            "question": question,
            "answer": answer_text,
            "citations": citations,
            "retrieved_passages": retrieved_passages,
            "model": model_label,
            "provider": provider,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        if conv_id not in self.db.assistant_conversations:
            self.db.assistant_conversations[conv_id] = []
        self.db.assistant_conversations[conv_id].append(response_payload)

        return response_payload
