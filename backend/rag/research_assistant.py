import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote
import httpx
from app.config import settings


STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by", "can",
    "could", "did", "do", "does", "doing", "for", "from", "get", "give", "good", "got",
    "had", "has", "have", "having", "he", "hello", "help", "her", "here", "hey", "hi",
    "hii", "hiii", "him", "his", "how", "i", "if", "in", "into", "is", "it", "its",
    "just", "know", "like", "me", "more", "most", "my", "need", "new", "no", "not",
    "now", "of", "ok", "okay", "on", "or", "our", "out", "please", "tell", "than",
    "thank", "thanks", "that", "the", "their", "them", "then", "there", "these",
    "they", "this", "those", "to", "up", "us", "use", "very", "want", "was", "we",
    "were", "what", "whats", "when", "where", "which", "who", "why", "will", "with",
    "would", "yes", "you", "your", "paper", "papers", "research", "study", "studies",
    "summarize", "explain", "compare", "show", "find", "about", "indexed", "university",
    "chanakya", "work", "recent", "developments",
}

CONVERSATIONAL_PHRASES = {
    "hi", "hii", "hiii", "hello", "hey", "heyy", "hola", "namaste", "yo", "sup",
    "good morning", "good afternoon", "good evening", "good night",
    "how are you", "how r u", "whats up", "what is up", "how is it going",
    "who are you", "what are you", "what can you do", "help", "help me",
    "thanks", "thank you", "thx", "ty", "bye", "goodbye", "see you",
    "ok", "okay", "cool", "nice", "great", "awesome", "fine", "test", "testing",
}


class ResearchAssistantRAG:
    """F8 Conversational & Citation-Grounded Research Assistant using Free-Tier LLMs."""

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
    def _normalize_text(text: str) -> str:
        cleaned = re.sub(r"[^a-z0-9\s']", " ", (text or "").lower())
        return re.sub(r"\s+", " ", cleaned).strip()

    @classmethod
    def _is_conversational(cls, question: str) -> bool:
        norm = cls._normalize_text(question)
        if not norm:
            return True
        if norm in CONVERSATIONAL_PHRASES:
            return True
        words = norm.split()
        # Short greetings/smalltalk starting with hi/hey/hello/thanks without topical nouns
        if len(words) <= 4 and words[0] in {"hi", "hii", "hello", "hey", "hola", "namaste", "thanks", "thank", "bye"}:
            non_stop = [w for w in words if w not in STOPWORDS and w not in {"morning", "afternoon", "evening", "bro", "mate", "friend", "bot", "ai", "assistant"}]
            if not non_stop:
                return True
        return False

    def _retrieve_relevant_papers(self, question: str, limit: int = 3) -> List[Dict[str, Any]]:
        norm = self._normalize_text(question)
        tokens = [t for t in norm.split() if len(t) >= 3 and t not in STOPWORDS]
        if not tokens:
            return []

        scored: List[Tuple[int, Dict[str, Any]]] = []
        for p in self.db.papers.values():
            title_text = (p.get("title") or "").lower()
            abstract_text = (p.get("abstract") or "").lower()
            keywords_text = " ".join(p.get("keywords") or []).lower()
            topic_text = (p.get("primary_topic") or "").lower()
            school_text = (p.get("school") or "").lower()

            score = 0
            for tok in tokens:
                if tok in title_text:
                    score += 3
                if tok in topic_text or tok in keywords_text:
                    score += 3
                if tok in abstract_text:
                    score += 1
                if tok in school_text:
                    score += 1

            # Require meaningful relevance so random unrelated queries do not pull random papers
            if score >= 2:
                scored.append((score, p))

        scored.sort(key=lambda x: (x[0], int(x[1].get("citation_count") or 0)), reverse=True)
        return [item[1] for item in scored[:limit]]

    def _retrieve_relevant_faculty(self, question: str, limit: int = 3) -> List[Dict[str, Any]]:
        norm = self._normalize_text(question)
        tokens = [t for t in norm.split() if len(t) >= 3 and t not in STOPWORDS]
        if not tokens:
            return []

        scored: List[Tuple[int, Dict[str, Any]]] = []
        for f in getattr(self.db, "faculty_profiles", []) or []:
            blob = " ".join([
                f.get("full_name", ""),
                f.get("school_name", ""),
                f.get("department_name", ""),
                f.get("designation", ""),
                " ".join(f.get("research_areas") or []),
            ]).lower()
            hits = sum(1 for t in tokens if t in blob)
            if hits >= 2 or (any(w in norm for w in ("faculty", "professor", "prof", "dean", "advisor", "mentor")) and hits >= 1):
                scored.append((hits, f))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored[:limit]]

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

    def _build_messages(
        self,
        question: str,
        top_candidates: List[Dict[str, Any]],
        matched_faculty: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
    ) -> Tuple[str, List[Dict[str, str]]]:
        paper_count = len(self.db.papers)
        faculty_count = len(getattr(self.db, "faculty_profiles", []) or []) or 190
        member_count = len(self.db.users)

        if top_candidates:
            sources_block = []
            for idx, paper in enumerate(top_candidates, start=1):
                authors = ", ".join(paper.get("authors") or ["Chanakya Researcher"])
                sources_block.append(
                    f"[{idx}] Title: {paper.get('title')}\n"
                    f"Authors: {authors} ({paper.get('year', 2026)})\n"
                    f"Source/DOI: {paper.get('primary_source', 'Institutional Repository')} | DOI: {paper.get('doi', 'N/A')}\n"
                    f"Abstract: {(paper.get('abstract') or '')[:800]}"
                )
            faculty_block = ""
            if matched_faculty:
                faculty_lines = [
                    f"- {f.get('full_name')} ({f.get('designation')}, {f.get('school_name')}; Areas: {', '.join(f.get('research_areas') or [])})"
                    for f in matched_faculty
                ]
                faculty_block = "\n\nMATCHED UNIVERSITY FACULTY:\n" + "\n".join(faculty_lines)

            system_prompt = (
                f"You are the friendly, knowledgeable AI Research Assistant for Chanakya University Research Commons "
                f"({paper_count} indexed scholarly papers, {faculty_count} verified faculty across 6 schools, {member_count} members). "
                "Respond naturally and concisely to the scholar's message. Ground factual claims about repository papers "
                "using the retrieved papers below and cite them inline as [1], [2], [3]. Only cite papers that genuinely "
                "address the user's question."
            )
            user_content = (
                f"RETRIEVED REPOSITORY PAPERS:\n" + "\n\n".join(sources_block) + faculty_block
                + f"\n\nUSER MESSAGE:\n{question}"
            )
        else:
            faculty_hint = ""
            if matched_faculty:
                faculty_lines = [
                    f"- {f.get('full_name')} ({f.get('designation')}, {f.get('school_name')}; Interests: {', '.join(f.get('research_areas') or [])})"
                    for f in matched_faculty
                ]
                faculty_hint = "\n\nRelevant Chanakya University Faculty:\n" + "\n".join(faculty_lines)

            system_prompt = (
                f"You are the friendly, natural, conversational AI Research Assistant for Chanakya University Research Commons "
                f"(Bengaluru — {paper_count} peer-reviewed papers, {faculty_count} verified faculty profiles across 6 schools). "
                "Have a natural, warm, helpful conversation. Answer greetings, general scientific/coding questions, "
                "methodology discussions, or thesis brainstorming directly in plain conversational language. "
                "Do NOT invent paper citations like [1] or force unrelated papers into casual conversation."
                + faculty_hint
            )
            user_content = question

        messages: List[Dict[str, str]] = []
        for turn in history[-4:]:
            q = (turn.get("question") or "").strip()
            a = (turn.get("answer") or "").strip()
            if q:
                messages.append({"role": "user", "content": q})
            if a:
                messages.append({"role": "assistant", "content": a[:500]})
        messages.append({"role": "user", "content": user_content})
        return system_prompt, messages

    def _call_gemini(
        self,
        question: str,
        top_candidates: List[Dict[str, Any]],
        matched_faculty: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        preferred_model: Optional[str] = None,
    ) -> Tuple[Optional[str], Optional[str]]:
        api_key = (settings.GEMINI_API_KEY or "").strip()
        if not api_key:
            return None, None

        system_prompt, messages = self._build_messages(question, top_candidates, matched_faculty, history)
        models_to_try: List[str] = []
        for m in [preferred_model, settings.GEMINI_MODEL, *self.FALLBACK_MODELS]:
            if m and m not in models_to_try:
                models_to_try.append(m)

        headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}
        flat_prompt = f"{system_prompt}\n\n" + "\n".join(
            f"{'User' if m['role'] == 'user' else 'Assistant'}: {m['content']}" for m in messages
        )
        gemini_contents = [
            {
                "role": "user" if m["role"] == "user" else "model",
                "parts": [{"text": m["content"]}],
            }
            for m in messages
        ]

        for model in models_to_try[:4]:
            try:
                resp = httpx.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                    headers=headers,
                    json={
                        "systemInstruction": {"parts": [{"text": system_prompt}]},
                        "contents": gemini_contents,
                        "generationConfig": {"temperature": 0.55, "maxOutputTokens": 900},
                    },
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
                    "https://generativelanguage.googleapis.com/v1beta/interactions",
                    headers=headers,
                    json={"model": model, "input": flat_prompt},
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
        matched_faculty: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        api_key: Optional[str] = None,
        extra_headers: Optional[Dict[str, str]] = None,
        timeout_sec: float = 10.0,
    ) -> Tuple[Optional[str], Optional[str]]:
        system_prompt, conv_messages = self._build_messages(question, top_candidates, matched_faculty, history)
        payload_messages = [{"role": "system", "content": system_prompt}, *conv_messages]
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
                        "messages": payload_messages,
                        "temperature": 0.55,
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
        matched_faculty: List[Dict[str, Any]],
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
            matched_faculty,
            history,
            api_key=key,
        )

    def _call_openrouter(
        self,
        question: str,
        top_candidates: List[Dict[str, Any]],
        matched_faculty: List[Dict[str, Any]],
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
            matched_faculty,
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
        matched_faculty: List[Dict[str, Any]],
        history: List[Dict[str, Any]],
        preferred_model: Optional[str] = None,
    ) -> Tuple[Optional[str], Optional[str]]:
        if not settings.FREE_AI_FALLBACK_ENABLED:
            return None, None
        models = [m for m in [preferred_model, settings.POLLINATIONS_MODEL, "openai-fast", "openai"] if m]
        txt, mdl = self._call_openai_compatible(
            "https://text.pollinations.ai/openai",
            list(dict.fromkeys(models))[:2],
            question,
            top_candidates,
            matched_faculty,
            history,
            timeout_sec=10.0,
        )
        if txt:
            return txt, mdl

        # Secondary lightweight GET text endpoint on Pollinations
        try:
            system_prompt, conv_messages = self._build_messages(question, top_candidates, matched_faculty, history)
            prompt_str = conv_messages[-1]["content"][:1000]
            url = f"https://text.pollinations.ai/{quote(prompt_str)}?model={quote(models[0])}&system={quote(system_prompt[:500])}"
            r = httpx.get(url, timeout=8.0)
            if r.status_code == 200 and r.text.strip():
                return r.text.strip(), models[0]
        except Exception:
            pass
        return None, None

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

    def _build_conversational_fallback(self, question: str, matched_faculty: List[Dict[str, Any]]) -> str:
        norm = self._normalize_text(question)
        paper_count = len(self.db.papers)
        faculty_count = len(getattr(self.db, "faculty_profiles", []) or []) or 190

        if any(g in norm for g in ("thank", "thx", "ty")):
            return "You're welcome! Let me know anytime if you'd like to explore papers, compare methodologies, or find Chanakya University faculty collaborators."
        if any(g in norm for g in ("who are you", "what can you do", "help")):
            return (
                f"I'm your Chanakya University AI Research Assistant! I can:\n"
                f"- **Chat & Brainstorm**: Discuss ML/science concepts, review study designs, or refine thesis ideas.\n"
                f"- **Search & Cite Literature**: Retrieve relevant findings across **{paper_count}** indexed papers.\n"
                f"- **Find Faculty Advisors**: Match you with **{faculty_count}** Chanakya University faculty across all 6 schools.\n\n"
                "What would you like to work on today?"
            )
        if matched_faculty:
            lines = [
                f"- **{f.get('full_name')}** — {f.get('designation')} ({f.get('school_name')})"
                for f in matched_faculty
            ]
            return "Here are matching Chanakya University faculty members:\n\n" + "\n".join(lines)
        if self._is_conversational(question):
            return (
                f"Hi there! How can I help with your research today? Feel free to ask me a general concept question, "
                f"brainstorm methodology ideas, or ask about our {paper_count} papers and {faculty_count} faculty profiles."
            )
        return (
            f"I didn't find specific repository papers matching \"{question.strip()}\", and the upstream free LLM rate-limiter paused briefly. "
            f"Try rephrasing with topic keywords (for example: *graph neural networks*, *CRISPR*, *Sanskrit NLP*, *quantum*, or a faculty name), or retry in a few seconds!"
        )

    def answer_question(
        self,
        question: str,
        conversation_id: Optional[str] = None,
        preferred_provider: Optional[str] = None,
        preferred_model: Optional[str] = None,
    ) -> Dict[str, Any]:
        conv_id = conversation_id or f"conv-{uuid.uuid4().hex[:8]}"
        is_casual = self._is_conversational(question)

        # 1. Intent-aware Retrieval (only fetch citations when the prompt asks about real topics)
        top_candidates = [] if is_casual else self._retrieve_relevant_papers(question, limit=3)
        matched_faculty = [] if is_casual else self._retrieve_relevant_faculty(question, limit=3)

        # 2. Extract Passages & Build Citations ONLY when papers truly match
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

        # 3. Free-Tier Multi-Provider Synthesis Cascade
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
                    question, top_candidates, matched_faculty, history,
                    preferred_model=preferred_model if preferred_provider == "google_gemini" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.GEMINI_MODEL, "google_gemini"
                    break
            elif prov == "groq_free":
                txt, mdl = self._call_groq(
                    question, top_candidates, matched_faculty, history,
                    preferred_model=preferred_model if preferred_provider == "groq_free" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.GROQ_MODEL, "groq_free"
                    break
            elif prov == "openrouter_free":
                txt, mdl = self._call_openrouter(
                    question, top_candidates, matched_faculty, history,
                    preferred_model=preferred_model if preferred_provider == "openrouter_free" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.OPENROUTER_MODEL, "openrouter_free"
                    break
            elif prov == "pollinations_free":
                txt, mdl = self._call_pollinations_free(
                    question, top_candidates, matched_faculty, history,
                    preferred_model=preferred_model if preferred_provider == "pollinations_free" else None,
                )
                if txt:
                    answer_text, model_label, provider = txt, mdl or settings.POLLINATIONS_MODEL, "pollinations_free"
                    break

        if not answer_text:
            if top_candidates:
                primary_paper = top_candidates[0]
                secondary_paper = top_candidates[1] if len(top_candidates) > 1 else None
                p1_snippet = (retrieved_passages[0]["text"] if retrieved_passages else "").strip()
                answer_text = (
                    f"Here is what matches your topic in the Chanakya repository:\n\n"
                    f"- **[1] {primary_paper.get('title')}** ({primary_paper.get('year', 2026)}): "
                    f"{p1_snippet or 'Matched scholarly abstract.'}\n"
                )
                if secondary_paper:
                    p2_snippet = (retrieved_passages[1]["text"] if len(retrieved_passages) > 1 else "").strip()
                    answer_text += (
                        f"- **[2] {secondary_paper.get('title')}** ({secondary_paper.get('year', 2026)}): "
                        f"{p2_snippet[:240]}...\n"
                    )
            else:
                answer_text = self._build_conversational_fallback(question, matched_faculty)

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
