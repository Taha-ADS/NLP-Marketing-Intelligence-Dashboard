from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import pandas as pd
from transformers import pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from collections import Counter
import numpy as np
import io
import re
import math

# ─────────────────────────────────────────────────────────────────────────────
# App init
# ─────────────────────────────────────────────────────────────────────────────
app = FastAPI(title="NLP Marketing Intelligence API v2", version="2.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────────────────────────
# Models (loaded ONCE at startup)
# ─────────────────────────────────────────────────────────────────────────────
_classifier = None
_sentiment = None


@app.on_event("startup")
def load_models():
    global _classifier, _sentiment
    _classifier = pipeline("zero-shot-classification", model="valhalla/distilbart-mnli-12-3")
    _sentiment = pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english",
                          truncation=True, max_length=512)


# ─────────────────────────────────────────────────────────────────────────────
# Pydantic schemas
# ─────────────────────────────────────────────────────────────────────────────
class CategoryResult(BaseModel):
    name: str
    value: int
    percentage: float
    confidence: float

class SentimentBreakdown(BaseModel):
    positive: int
    negative: int
    neutral: int
    positivePercent: float
    negativePercent: float
    neutralPercent: float

class KeywordResult(BaseModel):
    text: str
    value: float
    isPhrase: bool           # True if bigram

class RowResult(BaseModel):
    id: int
    text: str                # truncated preview
    category: str
    categoryConfidence: float
    sentiment: str           # POSITIVE | NEGATIVE | NEUTRAL
    sentimentScore: float
    wordCount: int

class TextStats(BaseModel):
    totalTexts: int
    totalWords: int
    avgWordsPerText: float
    vocabularySize: int
    avgSentenceLength: float
    detectedColumn: str

class AnalyzeResponse(BaseModel):
    textStats: TextStats
    categoryDistribution: List[CategoryResult]
    sentimentBreakdown: SentimentBreakdown
    topKeywords: List[KeywordResult]
    rowResults: List[RowResult]
    avgConfidence: float


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────
def _find_text_col(df: pd.DataFrame) -> Optional[str]:
    str_cols = [c for c in df.columns if pd.api.types.is_string_dtype(df[c])]
    if not str_cols:
        return None
    preferred = {"text", "review", "feedback", "comment", "description", "message", "body", "content"}
    for col in str_cols:
        if col.lower() in preferred:
            return col
    return max(str_cols, key=lambda c: df[c].dropna().astype(str).str.len().mean())


def _word_count(text: str) -> int:
    return len(text.split())


def _vocabulary_size(texts: List[str]) -> int:
    words: set = set()
    for t in texts:
        words.update(re.findall(r"\b[a-z]{2,}\b", t.lower()))
    return len(words)


def _extract_keywords(texts: List[str], ignore_words: List[str], top_n: int = 20) -> List[KeywordResult]:
    base_stops = {
        "the","and","or","a","an","in","on","at","to","for","is","it","its","of","be",
        "was","are","with","this","that","by","as","from","have","had","has","do","does",
        "did","been","but","not","so","if","no","my","we","our","you","your","they","their",
        "i","me","he","she","him","her","us","will","would","could","should","can","just",
        "also","there","then","than","when","who","what","which","how","all","very","more",
        "some","one","two","about","up","out","into","after","before","now","only","even",
        "any","each","most","other","such","same","too","get","got","got","new","s","t"
    }
    stop_words = list(base_stops | set(w.lower() for w in ignore_words))

    results: List[KeywordResult] = []
    for ngram in [(1, 1), (1, 2)]:
        try:
            vec = TfidfVectorizer(
                stop_words=stop_words, max_features=top_n,
                ngram_range=ngram, min_df=1,
                token_pattern=r"\b[a-z][a-z]+\b",
            )
            X = vec.fit_transform(texts)
            names = vec.get_feature_names_out()
            scores = np.asarray(X.sum(axis=0)).flatten()
            is_phrase = ngram == (1, 2)
            for name, score in zip(names, scores):
                if is_phrase and " " not in name:
                    continue
                results.append(KeywordResult(text=name, value=round(float(score), 4), isPhrase=is_phrase))
        except ValueError:
            pass

    # Deduplicate and sort
    seen = set()
    unique = []
    for kw in sorted(results, key=lambda k: k.value, reverse=True):
        if kw.text not in seen:
            seen.add(kw.text)
            unique.append(kw)
    return unique[:top_n]


# ─────────────────────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/")
def health():
    return {"status": "ok", "version": "2.1.0", "models": ["valhalla/distilbart-mnli-12-3", "distilbert-sst2"]}


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze(
    file: UploadFile = File(...),
    categories: str = Form("Pricing, Quality, Support"),
    ignore_words: str = Form(""),
    text_column_override: Optional[str] = Form(None),
    max_rows: int = Form(200),          # hard cap to keep inference fast
):
    # ── Parse CSV ────────────────────────────────────────────────────────────
    try:
        df = pd.read_csv(io.BytesIO(file.file.read()))
    except Exception as e:
        raise HTTPException(422, f"Failed to parse CSV: {e}")

    if df.empty:
        raise HTTPException(422, "CSV is empty.")

    col = text_column_override or _find_text_col(df)
    if not col or col not in df.columns:
        raise HTTPException(422, {
            "message": "No text column detected. Try passing text_column_override.",
            "columns": [{"name": c, "dtype": str(df[c].dtype)} for c in df.columns],
        })

    texts_raw: List[str] = df[col].dropna().astype(str).str.strip().tolist()
    texts_raw = [t for t in texts_raw if len(t) > 3]
    if not texts_raw:
        raise HTTPException(422, "Text column has no usable content.")

    # Cap rows
    texts = texts_raw[:max_rows]
    was_capped = len(texts) < len(texts_raw)

    # ── Parse inputs ─────────────────────────────────────────────────────────
    category_list = [c.strip() for c in categories.split(",") if c.strip()]
    if len(category_list) < 2:
        raise HTTPException(422, "Provide at least 2 comma-separated categories.")
    ignore_list = [w.strip().lower() for w in ignore_words.split(",") if w.strip()]

    # ── Text stats ───────────────────────────────────────────────────────────
    word_counts = [_word_count(t) for t in texts]
    all_words_flat = " ".join(texts).lower().split()
    avg_sentence_length = round(np.mean([
        np.mean([len(s.split()) for s in re.split(r"[.!?]+", t) if s.strip()]) or 0
        for t in texts
    ]), 1)

    text_stats = TextStats(
        totalTexts=len(texts),
        totalWords=sum(word_counts),
        avgWordsPerText=round(float(np.mean(word_counts)), 1),
        vocabularySize=_vocabulary_size(texts),
        avgSentenceLength=avg_sentence_length,
        detectedColumn=col,
    )

    # ── Zero-shot classification ─────────────────────────────────────────────
    category_counts = {c: 0 for c in category_list}
    category_conf: dict[str, list] = {c: [] for c in category_list}
    row_categories: List[tuple] = []  # (label, confidence)

    for text in texts:
        out = _classifier(text, category_list, multi_label=False)
        label, conf = out["labels"][0], float(out["scores"][0])
        category_counts[label] += 1
        category_conf[label].append(conf)
        row_categories.append((label, conf))

    total = len(texts)
    category_distribution = sorted([
        CategoryResult(
            name=name,
            value=cnt,
            percentage=round(cnt / total * 100, 1),
            confidence=round(float(np.mean(category_conf[name])), 3) if category_conf[name] else 0.0,
        )
        for name, cnt in category_counts.items()
    ], key=lambda x: x.value, reverse=True)

    avg_conf = round(float(np.mean([c for _, c in row_categories])), 3)

    # ── Sentiment analysis ───────────────────────────────────────────────────
    sent_counts = {"POSITIVE": 0, "NEGATIVE": 0, "NEUTRAL": 0}
    row_sentiments: List[tuple] = []  # (label, score)

    for text in texts:
        out = _sentiment(text[:512])[0]
        label = out["label"]   # POSITIVE / NEGATIVE
        score = float(out["score"])
        # Make NEUTRAL: high-score predictions only; ambiguous → NEUTRAL
        effective_label = label if score >= 0.75 else "NEUTRAL"
        sent_counts[effective_label] += 1
        row_sentiments.append((effective_label, score))

    sentiment_breakdown = SentimentBreakdown(
        positive=sent_counts["POSITIVE"],
        negative=sent_counts["NEGATIVE"],
        neutral=sent_counts["NEUTRAL"],
        positivePercent=round(sent_counts["POSITIVE"] / total * 100, 1),
        negativePercent=round(sent_counts["NEGATIVE"] / total * 100, 1),
        neutralPercent=round(sent_counts["NEUTRAL"] / total * 100, 1),
    )

    # ── Per-row results ───────────────────────────────────────────────────────
    row_results = [
        RowResult(
            id=i + 1,
            text=texts[i][:140] + ("…" if len(texts[i]) > 140 else ""),
            category=row_categories[i][0],
            categoryConfidence=round(row_categories[i][1], 3),
            sentiment=row_sentiments[i][0],
            sentimentScore=round(row_sentiments[i][1], 3),
            wordCount=word_counts[i],
        )
        for i in range(total)
    ]

    # ── TF-IDF keywords ──────────────────────────────────────────────────────
    top_keywords = _extract_keywords(texts, ignore_list)

    return AnalyzeResponse(
        textStats=text_stats,
        categoryDistribution=category_distribution,
        sentimentBreakdown=sentiment_breakdown,
        topKeywords=top_keywords,
        rowResults=row_results,
        avgConfidence=avg_conf,
    )
