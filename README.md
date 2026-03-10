# NLP Marketing Intelligence Dashboard

A **full-stack NLP analytics platform** that turns raw CSV text data (customer reviews, support tickets, survey responses) into structured intelligence — with zero ML training required.

![Dashboard](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi)
![HuggingFace](https://img.shields.io/badge/HuggingFace-Transformers-orange?style=flat-square&logo=huggingface)

---

## ✨ Features

### 🤖 NLP / ML Capabilities
| Feature | Model | Description |
|---|---|---|
| **Zero-Shot Classification** | `valhalla/distilbart-mnli-12-3` | Classifies each text row into user-defined categories — no training needed |
| **Sentiment Analysis** | `distilbert-base-uncased-finetuned-sst-2-english` | Labels each text POSITIVE / NEGATIVE / NEUTRAL |
| **Keyword Extraction** | `TF-IDF (scikit-learn)` | Extracts top single-word and phrase keywords with relative importance scores |

### 📊 Dashboard
- **Overview Tab** — category donut chart, sentiment breakdown, corpus statistics
- **Row Results Tab** — sortable, filterable per-row table with category + confidence + sentiment per text
- **Keywords Tab** — horizontal bar chart, proportional keyword pill cloud, and full keyword table
- **Animated stat cards** with smooth number transitions
- **Demo mode** — one-click to load 20 sample customer feedback rows without uploading a file

### 🖥 Frontend
- Built with **Next.js 16** (App Router) + **TypeScript**
- Styled with **Tailwind CSS v4**
- Charts powered by **Recharts**
- Animated hero with typewriter cycling through data types
- Responsive: works on mobile, tablet, and desktop

### ⚡ Backend
- Built with **FastAPI** + **Pydantic v2**
- Smart text-column auto-detection (prefers columns named `text`, `review`, `feedback`, etc.)
- Configurable ignore words list for TF-IDF
- Row cap (default 200) to keep inference fast
- Full structured JSON response with confidence scores

---

## 🚀 Getting Started

### Prerequisites
- **Python 3.10+** and **Node.js 18+**
- Git

### 1. Clone and set up the backend

```bash
cd d:/antigravity/backend
python -m venv venv
.\venv\Scripts\Activate.ps1          # Windows
pip install -r requirements.txt

# Start the server (models download on first startup — ~1GB)
uvicorn main:app --reload --port 8000
```

### 2. Set up and run the frontend

```bash
cd d:/antigravity/frontend
npm install
npm run dev
```

### 3. Open the dashboard

Navigate to **http://localhost:3000** in your browser.

Click **"Try Demo"** or upload your own CSV file to get started.

---

## 📁 CSV Format

Upload any UTF-8 encoded CSV. The backend automatically detects your text column by:
1. Looking for columns named: `text`, `review`, `feedback`, `comment`, `description`, `message`
2. Falling back to the string column with the longest average entry

**Example:**
```csv
id,text
1,"The pricing is too high for what's offered."
2,"Support team resolved my issue instantly — very happy!"
```

---

## ⚙️ API Reference

### `POST /api/analyze`
| Field | Type | Description |
|---|---|---|
| `file` | `File` | CSV file upload |
| `categories` | `string` | Comma-separated labels, e.g. `"Pricing, Quality, Support"` |
| `ignore_words` | `string` | Words to exclude from keyword extraction |
| `text_column_override` | `string` | Force a specific column name |
| `max_rows` | `int` | Row cap (default: 200) |

**Response shape:**
```json
{
  "textStats":             { "totalTexts": 20, "totalWords": 312, "vocabularySize": 189, ... },
  "categoryDistribution":  [{ "name": "Pricing", "value": 5, "percentage": 25.0, "confidence": 0.87 }],
  "sentimentBreakdown":    { "positive": 12, "negative": 6, "neutral": 2, ... },
  "topKeywords":           [{ "text": "customer support", "value": 0.42, "isPhrase": true }],
  "rowResults":            [{ "id": 1, "text": "...", "category": "Pricing", "sentiment": "NEGATIVE" }],
  "avgConfidence":         0.82
}
```

---

## ⚠️ Known Limitations

| Limitation | Details |
|---|---|
| **Inference speed** | Zero-shot + sentiment models run ~0.5–2s per row on CPU. 200 rows ≈ 3–6 minutes. Use GPU for production. |
| **Model accuracy** | Zero-shot classification accuracy is ~70–80% on short social/feedback text. Adding more context to category names improves it. |
| **Language** | Both models are English-only. Non-English text will produce unreliable results. |
| **Row cap** | Default maximum is 200 rows per analysis to keep server responsive. Increase `max_rows` in the API call for larger datasets. |
| **CSV encoding** | UTF-8 only. Files with Windows-1252 encoding may need conversion. |
| **Neutral sentiment** | The DistilBERT model has no native "neutral" class. Texts with score < 75% confidence on either polarity are classified as NEUTRAL. |
| **No persistence** | Results are not saved. Each analysis is stateless. |

---

## 🗂 Project Structure

```
d:/antigravity/
├── backend/
│   ├── main.py               # FastAPI app, models, endpoints
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── layout.tsx        # Root layout + font
│   │   ├── page.tsx          # Hero + main layout
│   │   └── globals.css
│   └── components/
│       ├── UploadForm.tsx    # File upload + config
│       ├── Dashboard.tsx     # Tabbed results dashboard
│       ├── AnimatedCounter.tsx
│       └── TypewriterWords.tsx
└── sample_marketing_data.csv # Test dataset (20 rows)
```

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS v4 |
| Charts | Recharts |
| Backend | FastAPI, Uvicorn, Pydantic v2 |
| NLP / ML | Hugging Face Transformers, PyTorch |
| Text Analysis | scikit-learn (TF-IDF) |
| Data | Pandas, NumPy |

---

## 📄 License

MIT — feel free to fork and extend.
