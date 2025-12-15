"""
ChainVerify AI - Source Module Initialization
"""

from .detection import ForgeryDetector, ELADetector, MetadataAnalyzer, PatternDetector
from .ocr import TextExtractor
from .utils import (
    generate_certificate_hash,
    ImageProcessor,
    allowed_file,
    get_file_type
)

__all__ = [
    'ForgeryDetector',
    'ELADetector',
    'MetadataAnalyzer',
    'PatternDetector',
    'TextExtractor',
    'generate_certificate_hash',
    'ImageProcessor',
    'allowed_file',
    'get_file_type'
]

__version__ = '1.0.0'
