"""
Detection module initialization
"""

from .forgery_detector import ForgeryDetector
from .ela_detector import ELADetector
from .metadata_analyzer import MetadataAnalyzer
from .pattern_detector import PatternDetector

__all__ = [
    'ForgeryDetector',
    'ELADetector',
    'MetadataAnalyzer',
    'PatternDetector'
]
