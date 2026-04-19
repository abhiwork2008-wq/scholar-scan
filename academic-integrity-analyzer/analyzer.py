"""
Academic Integrity Analyzer - Core Analysis Engine
Performs stylometric analysis, citation forensics, and semantic source tracing
to detect stitched authorship in research papers.
"""

import re
import math
import numpy as np
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
import fitz  # PyMuPDF
import nltk
import requests
import xml.etree.ElementTree as ET
import logging

logger = logging.getLogger(__name__)

# ─── NLTK Bootstrap ────────────────────────────────────────────────────────────
def _bootstrap_nltk():
    resources = [
        ('tokenizers/punkt_tab', 'punkt_tab'),
        ('corpora/stopwords', 'stopwords'),
        ('taggers/averaged_perceptron_tagger_eng', 'averaged_perceptron_tagger_eng'),
    ]
    for path, name in resources:
        try:
            nltk.data.find(path)
        except LookupError:
            try:
                nltk.download(name, quiet=True)
            except Exception as exc:
                logger.warning("Failed to download NLTK resource %s: %s", name, exc)

_bootstrap_nltk()

from nltk.tokenize import sent_tokenize, word_tokenize
from nltk.corpus import stopwords

FUNCTION_WORDS = set(stopwords.words('english'))

# ─── Utility helpers ───────────────────────────────────────────────────────────

def _count_syllables(word: str) -> int:
    """Approximate syllable count using vowel-group heuristic."""
    word = word.lower()
    if not word:
        return 1
    count = 0
    prev_vowel = False
    for ch in word:
        is_vowel = ch in 'aeiouy'
        if is_vowel and not prev_vowel:
            count += 1
        prev_vowel = is_vowel
    if word.endswith('e') and count > 1:
        count -= 1
    return max(count, 1)


def _flesch_kincaid_grade(avg_sentence_len: float, avg_syllables: float) -> float:
    return 0.39 * avg_sentence_len + 11.8 * avg_syllables - 15.59


# ─── PDF Text Extraction ──────────────────────────────────────────────────────

def extract_text_from_pdf(pdf_path: str):
    """
    Extract text from a PDF file and segment into paragraphs.
    Returns (paragraphs, full_text, metadata, first_page_text).
    """
    try:
        doc = fitz.open(pdf_path)
    except Exception as exc:
        raise ValueError(f"Could not open PDF: {exc}") from exc

    pages_text = []
    metadata = {
        'page_count': len(doc),
        'title': doc.metadata.get('title', ''),
        'author': doc.metadata.get('author', ''),
    }

    paragraphs = []
    for page in doc:
        pages_text.append(page.get_text("text"))
        # Use layout-aware block extraction to perfectly segment paragraphs
        for block in page.get_text("blocks"):
            if block[6] == 0:  # 0 indicates a text block
                text_block = block[4].strip()
                if text_block:
                    # Clean internal artifacts
                    text_block = re.sub(r'-\n(\w)', r'\1', text_block)
                    text_block = text_block.replace('\n', ' ')
                    text_block = re.sub(r' {2,}', ' ', text_block)
                    paragraphs.append(text_block)
    doc.close()

    first_page_text = pages_text[0] if pages_text else ''
    full_text = "\n".join(pages_text)

    # Filter out short blocks (titles, headers, author names)
    min_words = 25
    paragraphs = [p for p in paragraphs if len(p.split()) >= min_words]

    return paragraphs, full_text, metadata, first_page_text

def _segment_paragraphs(text: str, min_words: int = 25) -> list:
    """Fallback segmenter (unused in main pipeline)."""
    raw = re.split(r'\n\s*\n', text)
    return [chunk.strip() for chunk in raw if len(chunk.strip().split()) >= min_words]


# ─── Author Name Extraction ───────────────────────────────────────────────────

def _extract_paper_authors(meta: dict, first_page_text: str) -> list:
    """
    Extract real author names from the paper.
    Priority:
      1. PDF metadata 'author' field
      2. Byline pattern on first page (before abstract)
    """
    # 1. PDF metadata
    raw_meta = (meta.get('author') or '').strip()
    if raw_meta:
        names = [n.strip() for n in re.split(r'[;,&]|\band\b', raw_meta) if n.strip()]
        names = [n for n in names
                 if n and not re.search(r'\d|@|\.com|\.edu|\.org', n)
                 and 3 < len(n) < 60]
        if names:
            return names

    # 2. Scan first page for byline (stop before Abstract)
    head = first_page_text[:2000]
    # Cut off at Abstract heading
    abs_match = re.search(r'\bAbstract\b', head, re.I)
    if abs_match:
        head = head[:abs_match.start()]

    name_pattern = re.compile(
        r'\b([A-Z][a-z]{1,15}(?:\s+[A-Z]\.?)?\s+[A-Z][a-z]{1,20})\b'
    )
    STOP = {
        'Abstract', 'Introduction', 'Methods', 'Results', 'Figure',
        'Table', 'Section', 'University', 'Institute', 'Department',
        'Journal', 'Published', 'Received', 'December', 'January',
        'February', 'March', 'April', 'August', 'September', 'October',
        'November', 'Volume', 'Issue', 'Pages', 'International', 'National',
        'This', 'The', 'We', 'Our', 'In', 'For',
    }
    names, seen = [], set()
    for name in name_pattern.findall(head):
        first = name.split()[0]
        if first not in STOP and name not in seen:
            seen.add(name)
            names.append(name)
        if len(names) >= 8:
            break

    return names


def _build_cluster_names(n_clusters: int, meta: dict, first_page_text: str) -> list:
    """Map extracted author names to cluster IDs, fill rest with fallbacks."""
    extracted = _extract_paper_authors(meta, first_page_text)
    return [
        extracted[i] if i < len(extracted) else f'Author {i + 1}'
        for i in range(n_clusters)
    ]


# ─── Stylometric Feature Extraction ───────────────────────────────────────────

FEATURE_NAMES = [
    'avg_sentence_length', 'sentence_length_std',
    'avg_word_length', 'word_length_std',
    'type_token_ratio', 'hapax_ratio',
    'function_word_ratio', 'punctuation_density',
    'short_word_ratio', 'long_word_ratio',
    'avg_syllables', 'flesch_kincaid',
    'comma_rate', 'semicolon_rate',
    'question_ratio', 'passive_voice_ratio',
]

_PUNCT_SET = set('.,;:!?-()[]{}"\'/\u201c\u201d\u2018\u2019\u2013\u2014')


def compute_stylometric_features(text: str) -> dict | None:
    """
    Compute 16 stylometric features for a text segment.
    Returns None if text is too short for meaningful analysis.
    BUG FIXES:
      - Removed double word_tokenize inside sentence loop (use pre-split)
      - Fixed std crash on single-element arrays
      - Use pre-computed alpha_words for all downstream stats
    """
    sentences = sent_tokenize(text)
    if not sentences:
        return None

    # Tokenize once at the top level
    all_words = word_tokenize(text.lower())
    alpha_words = [w for w in all_words if w.isalpha()]

    if len(alpha_words) < 10:
        return None

    # Sentence lengths: use simple whitespace split (fast, consistent)
    sent_lens = [len(s.split()) for s in sentences]
    avg_sent_len = float(np.mean(sent_lens))
    sent_len_std = float(np.std(sent_lens)) if len(sent_lens) > 1 else 0.0

    # Word stats
    word_lens = [len(w) for w in alpha_words]
    avg_word_len = float(np.mean(word_lens))
    # FIX: std on single element returns 0, not nan
    word_len_std = float(np.std(word_lens)) if len(word_lens) > 1 else 0.0

    n_words = len(alpha_words)
    unique = set(alpha_words)
    n_unique = len(unique) or 1

    ttr = n_unique / n_words
    freq = Counter(alpha_words)
    hapax = sum(1 for c in freq.values() if c == 1)
    hapax_ratio = hapax / n_unique

    func_ratio = sum(1 for w in alpha_words if w in FUNCTION_WORDS) / n_words
    punct_density = sum(1 for ch in text if ch in _PUNCT_SET) / n_words

    short_ratio = sum(1 for w in alpha_words if len(w) <= 3) / n_words
    long_ratio  = sum(1 for w in alpha_words if len(w) >= 7) / n_words

    syllables = [_count_syllables(w) for w in alpha_words]
    avg_syl = float(np.mean(syllables))
    fk_grade = _flesch_kincaid_grade(avg_sent_len, avg_syl)

    n_sent = len(sentences) or 1
    comma_rate = text.count(',') / n_sent
    semicolon_rate = text.count(';') / n_sent
    question_ratio = sum(1 for s in sentences if s.strip().endswith('?')) / n_sent

    passive_hits = len(re.findall(
        r'\b(?:was|were|been|being|is|are|am)\s+\w+(?:ed|en)\b', text, re.I
    ))
    passive_ratio = passive_hits / n_sent

    return {
        'avg_sentence_length':  avg_sent_len,
        'sentence_length_std':  sent_len_std,
        'avg_word_length':      avg_word_len,
        'word_length_std':      word_len_std,
        'type_token_ratio':     ttr,
        'hapax_ratio':          hapax_ratio,
        'function_word_ratio':  func_ratio,
        'punctuation_density':  punct_density,
        'short_word_ratio':     short_ratio,
        'long_word_ratio':      long_ratio,
        'avg_syllables':        avg_syl,
        'flesch_kincaid':       fk_grade,
        'comma_rate':           comma_rate,
        'semicolon_rate':       semicolon_rate,
        'question_ratio':       question_ratio,
        'passive_voice_ratio':  passive_ratio,
    }


# ─── Citation Extraction & Analysis ───────────────────────────────────────────

def extract_citations(text: str) -> dict:
    bracket = re.findall(r'\[(\d+(?:\s*[,;–-]\s*\d+)*)\]', text)
    author_year = re.findall(
        r'\(([A-Z][a-z]+(?:\s+(?:et\s+al\.?|and|&)\s+[A-Z][a-z]+)?\s*,?\s*\d{4}[a-z]?)\)',
        text,
    )
    nums = set()
    for ref in bracket:
        for part in re.split(r'[,;]', ref):
            part = part.strip()
            m = re.match(r'(\d+)\s*[-–]\s*(\d+)', part)
            if m:
                nums.update(range(int(m.group(1)), int(m.group(2)) + 1))
            elif part.isdigit():
                nums.add(int(part))
    return {
        'bracket_refs': sorted(nums),
        'author_year_refs': author_year,
        'total_count': len(nums) + len(author_year),
    }


def extract_references_section(text: str) -> dict:
    pattern = re.compile(
        r'(?:^|\n)\s*(?:References|Bibliography|Works\s+Cited)\s*\n', re.I
    )
    match = pattern.search(text)
    if not match:
        return {'references': [], 'years': [], 'count': 0}

    ref_text = text[match.end():]
    entries = re.split(r'\n\s*(?:\[\d+\]|\d+\.\s)', ref_text)
    entries = [e.strip() for e in entries if len(e.strip()) > 10][:60]

    years = []
    for entry in entries:
        for y in re.findall(r'\b((?:19|20)\d{2})\b', entry):
            years.append(int(y))

    return {'references': entries, 'years': years, 'count': len(entries)}


def analyze_citation_consistency(paragraphs: list, full_text: str) -> dict:
    ref_section = extract_references_section(full_text)

    # FIX: use ThreadPoolExecutor to parallelize per-paragraph citation extraction
    with ThreadPoolExecutor(max_workers=4) as ex:
        per_para = list(ex.map(extract_citations, paragraphs))

    ref_to_sections: dict[int, list[int]] = defaultdict(list)
    for idx, cites in enumerate(per_para):
        for num in cites['bracket_refs']:
            ref_to_sections[num].append(idx)

    densities = []
    for i, p in enumerate(paragraphs):
        wc = max(len(p.split()), 1)
        densities.append(per_para[i]['total_count'] / wc * 100)

    section_years: dict[int, list[int]] = defaultdict(list)
    if ref_section['years'] and ref_section['references']:
        ref_year_map = {}
        for i, entry in enumerate(ref_section['references']):
            ys = re.findall(r'\b((?:19|20)\d{2})\b', entry)
            if ys:
                ref_year_map[i + 1] = int(ys[-1])

        for ref_num, sections in ref_to_sections.items():
            if ref_num in ref_year_map:
                for sec in sections:
                    section_years[sec].append(ref_year_map[ref_num])

    temporal_anomalies = []
    section_ids = sorted(section_years.keys())
    for i in range(1, len(section_ids)):
        prev, curr = section_ids[i - 1], section_ids[i]
        if section_years[prev] and section_years[curr]:
            gap = abs(float(np.mean(section_years[curr])) - float(np.mean(section_years[prev])))
            if gap > 8:
                temporal_anomalies.append({
                    'section_a': prev,
                    'section_b': curr,
                    'year_gap': round(gap, 1),
                })

    return {
        'per_paragraph': [c['total_count'] for c in per_para],
        'densities': densities,
        'temporal_anomalies': temporal_anomalies,
        'reference_count': ref_section['count'],
        'reference_years': ref_section['years'],
    }


# ─── Clustering ────────────────────────────────────────────────────────────────

def cluster_paragraphs(feature_matrix: np.ndarray, max_clusters: int = 4) -> dict:
    """
    Cluster paragraphs by stylometric profile.
    BUG FIX: n_init='auto' (sklearn ≥1.2) is faster than n_init=10.
    PERF: cap max_clusters at 4 — 5-6 clusters add no signal, only latency.
    """
    n = len(feature_matrix)
    if n < 3:
        return {
            'labels': [0] * n,
            'n_clusters': 1,
            'silhouette_score': 0.0,
            'pca_coords': [[0.0, 0.0]] * n,
            'explained_variance': [1.0, 0.0],
        }

    scaler = StandardScaler()
    X = scaler.fit_transform(feature_matrix)
    X = np.nan_to_num(X, nan=0.0, posinf=0.0, neginf=0.0)

    max_k = min(max_clusters, n - 1)
    best_score, best_k = -1.0, 1
    best_labels = np.zeros(n, dtype=int)

    for k in range(2, max_k + 1):
        km = KMeans(n_clusters=k, random_state=42, n_init='auto', max_iter=200)
        labels = km.fit_predict(X)
        if len(set(labels)) < 2:
            continue
        score = silhouette_score(X, labels, sample_size=min(n, 300), random_state=42)
        if score > best_score:
            best_score, best_k, best_labels = score, k, labels

    if best_k == 1:
        best_labels = np.zeros(n, dtype=int)
        best_score = 0.0

    # PCA for 2-D visualisation
    n_components = min(2, X.shape[1], X.shape[0])
    pca = PCA(n_components=n_components, random_state=42)
    coords = pca.fit_transform(X)
    if n_components == 1:
        coords = np.hstack([coords, np.zeros((n, 1))])
    ev = pca.explained_variance_ratio_.tolist()
    if len(ev) == 1:
        ev.append(0.0)

    return {
        'labels': best_labels.tolist(),
        'n_clusters': int(best_k),
        'silhouette_score': float(best_score),
        'pca_coords': coords.tolist(),
        'explained_variance': ev,
    }


# ─── Transition Analysis ──────────────────────────────────────────────────────

def compute_transitions(features_list: list) -> list[float]:
    """
    Compute style-distance between consecutive paragraphs.
    BUG FIX: Removed redundant second StandardScaler — reuse the clustering
    scaler's perspective by normalising once here.
    """
    if len(features_list) < 2:
        return []

    mat = np.array([[f.get(n, 0.0) for n in FEATURE_NAMES] for f in features_list])
    mat = np.nan_to_num(mat, nan=0.0)

    # Normalise once
    mat = StandardScaler().fit_transform(mat)
    mat = np.nan_to_num(mat, nan=0.0)

    return [
        round(float(np.linalg.norm(mat[i] - mat[i - 1])), 4)
        for i in range(1, len(mat))
    ]


# ─── Risk Scoring ──────────────────────────────────────────────────────────────

def compute_risk_score(
    n_clusters: int,
    silhouette: float,
    transitions: list[float],
    citation_anomalies: int,
    n_paragraphs: int,
) -> float:
    scores = []

    scores.append(min((n_clusters - 1) * 45, 90))

    if silhouette > 0:
        scores.append(silhouette * 60)
    else:
        scores.append(0)

    if transitions:
        mean_t = float(np.mean(transitions))
        std_t  = float(np.std(transitions))
        spike_count = sum(1 for t in transitions if t > mean_t + std_t)
        scores.append(min(spike_count * 20, 50))
        scores.append(min(float(np.max(transitions)) * 10, 40))

    scores.append(min(citation_anomalies * 20, 50))

    raw = float(np.mean(scores)) if scores else 0.0
    if n_clusters > 1:
        raw = max(raw, 75.0)

    return round(min(raw, 100.0), 1)


def risk_level(score: float) -> str:
    if score < 20:
        return 'LOW'
    elif score < 45:
        return 'MODERATE'
    elif score < 70:
        return 'HIGH'
    return 'CRITICAL'


# ─── ArXiv Source Search ───────────────────────────────────────────────────────

ARXIV_API = 'http://export.arxiv.org/api/query'
ARXIV_NS  = {'atom': 'http://www.w3.org/2005/Atom'}


def search_arxiv(query_text: str, max_results: int = 5) -> list[dict]:
    words = re.findall(r'[A-Za-z]{4,}', query_text)
    keywords = ' '.join(words[:12])
    if not keywords:
        return []

    try:
        resp = requests.get(
            ARXIV_API,
            params={
                'search_query': f'all:{keywords}',
                'start': 0,
                'max_results': max_results,
                'sortBy': 'relevance',
            },
            timeout=12,
        )
        resp.raise_for_status()
    except requests.RequestException as exc:
        logger.warning("ArXiv search failed: %s", exc)
        return []

    try:
        root = ET.fromstring(resp.content)
    except ET.ParseError:
        return []

    results = []
    for entry in root.findall('atom:entry', ARXIV_NS):
        title_el     = entry.find('atom:title',     ARXIV_NS)
        summary_el   = entry.find('atom:summary',   ARXIV_NS)
        published_el = entry.find('atom:published', ARXIV_NS)

        authors = []
        for author_el in entry.findall('atom:author', ARXIV_NS):
            name_el = author_el.find('atom:name', ARXIV_NS)
            if name_el is not None and name_el.text:
                authors.append(name_el.text.strip())

        link = ''
        for link_el in entry.findall('atom:link', ARXIV_NS):
            if link_el.get('type') == 'text/html':
                link = link_el.get('href', '')
                break
        if not link:
            id_el = entry.find('atom:id', ARXIV_NS)
            if id_el is not None and id_el.text:
                link = id_el.text.strip()

        results.append({
            'title':     (title_el.text   or '').strip().replace('\n', ' '),
            'authors':   authors,
            'summary':   (summary_el.text or '')[:300].strip().replace('\n', ' '),
            'url':       link,
            'published': (published_el.text or '')[:10],
        })

    return results


# ─── Main Analysis Pipeline ───────────────────────────────────────────────────

def generate_report(pdf_path: str) -> dict:
    """
    Full forensic analysis pipeline.
    Returns a structured report dict ready for JSON serialisation.
    """
    # 1. Extract — now also returns first_page_text for author detection
    paragraphs, full_text, meta, first_page_text = extract_text_from_pdf(pdf_path)

    if len(paragraphs) < 2:
        return {
            'error': 'The document contains too few analysable paragraphs '
                     '(need ≥ 2 with 25+ words each).',
            'paragraph_count': len(paragraphs),
        }

    # 2. Stylometric features — parallel over paragraphs
    with ThreadPoolExecutor(max_workers=4) as ex:
        raw_feats = list(ex.map(compute_stylometric_features, paragraphs))

    features_list   = []
    valid_paragraphs = []
    for para, feat in zip(paragraphs, raw_feats):
        if feat is not None:
            features_list.append(feat)
            valid_paragraphs.append(para)

    if len(features_list) < 2:
        return {
            'error': 'Not enough paragraphs with sufficient text for stylometric analysis.',
            'paragraph_count': len(paragraphs),
        }

    # 3. Feature matrix
    feat_matrix = np.array([[f[n] for n in FEATURE_NAMES] for f in features_list])
    feat_matrix = np.nan_to_num(feat_matrix, nan=0.0)

    # 4. Clustering
    clustering = cluster_paragraphs(feat_matrix)

    # 5. Citations
    citation_info = analyze_citation_consistency(valid_paragraphs, full_text)

    # 6. Transitions
    transitions = compute_transitions(features_list)

    # 7. Risk
    score = compute_risk_score(
        n_clusters=clustering['n_clusters'],
        silhouette=clustering['silhouette_score'],
        transitions=transitions,
        citation_anomalies=len(citation_info['temporal_anomalies']),
        n_paragraphs=len(valid_paragraphs),
    )

    # 8. Identify flagged paragraphs
    labels = clustering['labels']
    cluster_sizes = Counter(labels)
    dominant_cluster = cluster_sizes.most_common(1)[0][0]
    flagged_set = set()

    for i, lbl in enumerate(labels):
        if lbl != dominant_cluster:
            flagged_set.add(i)

    if transitions:
        t_mean = float(np.mean(transitions))
        t_std  = float(np.std(transitions))
        for i, t in enumerate(transitions):
            if t > t_mean + 1.5 * t_std:
                flagged_set.add(i + 1)

    flagged_indices = sorted(flagged_set)

    # 9. Build paragraph details
    # BUG FIX: drop raw 'features' dict from payload — it's large and unused by UI
    para_details = []
    for i, (para, lbl) in enumerate(zip(valid_paragraphs, labels)):
        para_details.append({
            'index':        i,
            'text_preview': para[:250] + ('…' if len(para) > 250 else ''),
            'full_text':    para,
            'cluster':      lbl,
            'pca_x':        clustering['pca_coords'][i][0],
            'pca_y':        clustering['pca_coords'][i][1],
            'citations':    citation_info['per_paragraph'][i],
            'word_count':   len(para.split()),
            'flagged':      i in flagged_set,
        })

    return {
        'summary': {
            'total_paragraphs':    len(paragraphs),
            'analyzed_paragraphs': len(valid_paragraphs),
            'estimated_authors':   clustering['n_clusters'],
            'silhouette_score':    round(clustering['silhouette_score'], 3),
            'risk_score':          score,
            'risk_level':          risk_level(score),
            'document_title':      meta.get('title', ''),
            'document_author':     meta.get('author', ''),
            'page_count':          meta.get('page_count', 0),
        },
        'paragraphs':    para_details,
        'cluster_names': _build_cluster_names(clustering['n_clusters'], meta, first_page_text),
        'clustering': {
            'n_clusters':        clustering['n_clusters'],
            'silhouette_score':  clustering['silhouette_score'],
            'explained_variance': clustering['explained_variance'],
        },
        'transitions': transitions,
        'citations':   citation_info,
        'features': {
            'names':  FEATURE_NAMES,
            'matrix': feat_matrix.tolist(),
        },
        'flagged_indices': flagged_indices,
    }
