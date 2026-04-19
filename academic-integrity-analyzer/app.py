"""
Academic Integrity Analyzer – Flask Application
Serves the frontend and provides API endpoints for document analysis.
"""

import os
import uuid
import logging
from pathlib import Path

# Load .env file if present
try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent / '.env')
except ImportError:
    pass  # python-dotenv not installed; use system env vars

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename

from analyzer import generate_report, search_arxiv

# ─── Configuration ─────────────────────────────────────────────────────────────

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / 'uploads'
UPLOAD_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {'pdf'}
MAX_CONTENT_LENGTH = 50 * 1024 * 1024  # 50 MB

app = Flask(
    __name__,
    static_folder=str(BASE_DIR / 'static'),
    template_folder=str(BASE_DIR / 'templates'),
)
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LENGTH
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def _allowed(filename: str) -> bool:
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


# ─── Routes: Frontend ─────────────────────────────────────────────────────────

@app.route('/')
@app.route('/login')
@app.route('/logout')
def index():
    return send_from_directory(str(BASE_DIR / 'templates'), 'index.html')


@app.route('/static/<path:path>')
def serve_static(path):
    return send_from_directory(str(BASE_DIR / 'static'), path)


# ─── Routes: API ──────────────────────────────────────────────────────────────

@app.route('/api/analyze', methods=['POST'])
def analyze():
    """Upload a PDF and receive a forensic analysis report."""
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided.'}), 400

    file = request.files['file']
    if file.filename == '' or not _allowed(file.filename):
        return jsonify({'error': 'Invalid file. Please upload a PDF.'}), 400

    # Save with a unique name to avoid collisions
    safe_name = secure_filename(file.filename)
    unique_name = f"{uuid.uuid4().hex}_{safe_name}"
    save_path = UPLOAD_DIR / unique_name

    try:
        file.save(str(save_path))
        logger.info("Saved upload: %s", save_path)

        report = generate_report(str(save_path))
        return jsonify(report)

    except ValueError as exc:
        logger.exception("Analysis value error")
        return jsonify({'error': str(exc)}), 422

    except Exception as exc:
        logger.exception("Unexpected analysis error")
        return jsonify({'error': f'Analysis failed: {exc}'}), 500

    finally:
        # Clean up the uploaded file
        try:
            save_path.unlink(missing_ok=True)
        except OSError:
            pass


@app.route('/api/search-sources', methods=['POST'])
def search_sources():
    """Search arXiv for papers similar to the provided text."""
    data = request.get_json(silent=True)
    if not data or 'text' not in data:
        return jsonify({'error': 'Missing "text" field.'}), 400

    text = data['text'][:2000]  # Cap input length
    max_results = min(int(data.get('max_results', 5)), 10)

    results = search_arxiv(text, max_results=max_results)
    return jsonify({'results': results})


@app.route('/api/health')
def health():
    return jsonify({'status': 'ok'})


@app.route('/api/config')
def config():
    """Return public frontend configuration (safe to expose)."""
    return jsonify({
        'googleClientId': os.environ.get('GOOGLE_CLIENT_ID', ''),
    })


# ─── Entry point ───────────────────────────────────────────────────────────────

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
