"""
ChainVerify AI - Flask API for Certificate Forgery Detection
"""

import os
import sys
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
import tempfile
import hashlib
from dotenv import load_dotenv

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.detection.forgery_detector import ForgeryDetector
from src.ocr.text_extractor import TextExtractor
from src.utils.hash_generator import generate_certificate_hash
from src.utils.file_handler import allowed_file, get_file_type

load_dotenv()

app = Flask(__name__)
CORS(app)

# Configuration
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
app.config['UPLOAD_FOLDER'] = tempfile.gettempdir()
ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'tiff', 'bmp'}

# Initialize modules
forgery_detector = ForgeryDetector()
text_extractor = TextExtractor()


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'ChainVerify AI - Forgery Detection Module',
        'version': '1.0.0'
    })


@app.route('/api/analyze', methods=['POST'])
def analyze_certificate():
    """
    Analyze a certificate for forgery/manipulation
    
    Expects: multipart/form-data with 'certificate' file
    Returns: Analysis results with confidence score
    """
    if 'certificate' not in request.files:
        return jsonify({
            'success': False,
            'error': 'No certificate file provided'
        }), 400
    
    file = request.files['certificate']
    
    if file.filename == '':
        return jsonify({
            'success': False,
            'error': 'No file selected'
        }), 400
    
    if not allowed_file(file.filename, ALLOWED_EXTENSIONS):
        return jsonify({
            'success': False,
            'error': f'Invalid file type. Allowed types: {", ".join(ALLOWED_EXTENSIONS)}'
        }), 400
    
    try:
        # Save file temporarily
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Get file type
        file_type = get_file_type(filename)
        
        # Perform forgery analysis
        analysis_result = forgery_detector.analyze(filepath, file_type)
        
        # Generate certificate hash
        cert_hash = generate_certificate_hash(filepath)
        
        # Clean up temp file
        os.remove(filepath)
        
        return jsonify({
            'success': True,
            'result': {
                'isAuthentic': analysis_result['is_authentic'],
                'confidenceScore': analysis_result['confidence_score'],
                'overallRisk': analysis_result['overall_risk'],
                'certificateHash': cert_hash,
                'analysis': {
                    'metadataCheck': analysis_result['metadata_analysis'],
                    'imageIntegrity': analysis_result['image_integrity'],
                    'textConsistency': analysis_result['text_consistency'],
                    'patternAnalysis': analysis_result['pattern_analysis'],
                    'manipulationIndicators': analysis_result['manipulation_indicators']
                },
                'recommendations': analysis_result['recommendations']
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/ocr', methods=['POST'])
def extract_text():
    """
    Extract text from certificate using OCR
    
    Expects: multipart/form-data with 'certificate' file
    Returns: Extracted text and structured data
    """
    if 'certificate' not in request.files:
        return jsonify({
            'success': False,
            'error': 'No certificate file provided'
        }), 400
    
    file = request.files['certificate']
    
    if file.filename == '':
        return jsonify({
            'success': False,
            'error': 'No file selected'
        }), 400
    
    if not allowed_file(file.filename, ALLOWED_EXTENSIONS):
        return jsonify({
            'success': False,
            'error': f'Invalid file type. Allowed types: {", ".join(ALLOWED_EXTENSIONS)}'
        }), 400
    
    try:
        # Save file temporarily
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Extract text
        extraction_result = text_extractor.extract(filepath)
        
        # Clean up temp file
        os.remove(filepath)
        
        return jsonify({
            'success': True,
            'result': {
                'rawText': extraction_result['raw_text'],
                'structuredData': extraction_result['structured_data'],
                'confidence': extraction_result['confidence'],
                'language': extraction_result['language']
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/hash', methods=['POST'])
def generate_hash():
    """
    Generate SHA-256 hash of a certificate
    
    Expects: multipart/form-data with 'certificate' file
    Returns: Certificate hash
    """
    if 'certificate' not in request.files:
        return jsonify({
            'success': False,
            'error': 'No certificate file provided'
        }), 400
    
    file = request.files['certificate']
    
    if file.filename == '':
        return jsonify({
            'success': False,
            'error': 'No file selected'
        }), 400
    
    try:
        # Save file temporarily
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Generate hash
        cert_hash = generate_certificate_hash(filepath)
        
        # Clean up temp file
        os.remove(filepath)
        
        return jsonify({
            'success': True,
            'hash': cert_hash,
            'algorithm': 'SHA-256'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/compare', methods=['POST'])
def compare_certificates():
    """
    Compare two certificates for similarity
    
    Expects: multipart/form-data with 'original' and 'compare' files
    Returns: Similarity analysis
    """
    if 'original' not in request.files or 'compare' not in request.files:
        return jsonify({
            'success': False,
            'error': 'Both original and compare files are required'
        }), 400
    
    original_file = request.files['original']
    compare_file = request.files['compare']
    
    try:
        # Save files temporarily
        original_filename = secure_filename(original_file.filename)
        compare_filename = secure_filename(compare_file.filename)
        
        original_path = os.path.join(app.config['UPLOAD_FOLDER'], f"orig_{original_filename}")
        compare_path = os.path.join(app.config['UPLOAD_FOLDER'], f"comp_{compare_filename}")
        
        original_file.save(original_path)
        compare_file.save(compare_path)
        
        # Compare certificates
        comparison_result = forgery_detector.compare(original_path, compare_path)
        
        # Clean up temp files
        os.remove(original_path)
        os.remove(compare_path)
        
        return jsonify({
            'success': True,
            'result': {
                'areSimilar': comparison_result['are_similar'],
                'similarityScore': comparison_result['similarity_score'],
                'hashMatch': comparison_result['hash_match'],
                'differences': comparison_result['differences']
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.errorhandler(413)
def request_entity_too_large(error):
    return jsonify({
        'success': False,
        'error': 'File too large. Maximum size is 16MB.'
    }), 413


@app.errorhandler(500)
def internal_server_error(error):
    return jsonify({
        'success': False,
        'error': 'Internal server error'
    }), 500


if __name__ == '__main__':
    port = int(os.getenv('AI_MODULE_PORT', 5001))
    debug = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    
    print(f"🤖 Starting ChainVerify AI - Forgery Detection Module")
    print(f"📍 Running on http://localhost:{port}")
    
    app.run(host='0.0.0.0', port=port, debug=debug)
