"""
ChainVerify AI - Text Extractor (OCR Module)
Extracts and analyzes text from certificate images
"""

import cv2
import numpy as np
from PIL import Image
import re
from typing import Dict, Any, List, Optional, Tuple
import os

try:
    import pytesseract
    TESSERACT_AVAILABLE = True
except ImportError:
    TESSERACT_AVAILABLE = False


class TextExtractor:
    """
    Extracts text from certificate images using OCR
    and structures the extracted data.
    """
    
    # Common certificate fields patterns
    FIELD_PATTERNS = {
        'name': [
            r'(?:this is to certify that|awarded to|presented to|name)[:\s]*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)',
            r'(?:mr\.|mrs\.|ms\.|dr\.)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)',
        ],
        'date': [
            r'(?:date|dated|issued on|valid from)[:\s]*(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})',
            r'(\d{1,2}(?:st|nd|rd|th)?\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4})',
            r'(\d{4}[-/]\d{2}[-/]\d{2})',
        ],
        'certificate_number': [
            r'(?:certificate\s*(?:no|number|#)|cert\.?\s*(?:no|#))[:\s]*([A-Z0-9-]+)',
            r'(?:registration\s*(?:no|number)|reg\.?\s*(?:no|#))[:\s]*([A-Z0-9-]+)',
        ],
        'institution': [
            r'(?:university|college|institute|school|academy)\s+of\s+([A-Za-z\s]+)',
            r'([A-Z][A-Za-z\s]+(?:University|College|Institute|School|Academy))',
        ],
        'degree': [
            r'(?:degree of|awarded the degree|bachelor|master|doctor|phd)[:\s]*([A-Za-z\s]+)',
            r'(Bachelor|Master|Doctor|PhD|B\.?[A-Z]+|M\.?[A-Z]+|Ph\.?D\.?)',
        ],
        'grade': [
            r'(?:grade|class|division|cgpa|gpa)[:\s]*([A-Za-z0-9.]+)',
            r'(?:first|second|third)\s+class',
        ],
    }
    
    def __init__(self, tesseract_path: Optional[str] = None):
        """
        Initialize the text extractor
        
        Args:
            tesseract_path: Optional path to Tesseract executable
        """
        if tesseract_path and TESSERACT_AVAILABLE:
            pytesseract.pytesseract.tesseract_cmd = tesseract_path
        
        self.confidence_threshold = 60
    
    def extract(self, filepath: str) -> Dict[str, Any]:
        """
        Extract text from a certificate image
        
        Args:
            filepath: Path to the certificate image/PDF
            
        Returns:
            Dictionary with extracted text and structured data
        """
        if not TESSERACT_AVAILABLE:
            return {
                'raw_text': '',
                'structured_data': {},
                'confidence': 0,
                'language': 'unknown',
                'error': 'Tesseract OCR is not installed'
            }
        
        try:
            # Load and preprocess image
            image = self._load_and_preprocess(filepath)
            
            # Perform OCR
            ocr_result = self._perform_ocr(image)
            
            # Extract structured data
            structured_data = self._extract_structured_data(ocr_result['text'])
            
            # Detect language
            language = self._detect_language(ocr_result['text'])
            
            return {
                'raw_text': ocr_result['text'],
                'structured_data': structured_data,
                'confidence': ocr_result['confidence'],
                'language': language,
                'word_count': len(ocr_result['text'].split()),
                'boxes': ocr_result.get('boxes', [])
            }
            
        except Exception as e:
            return {
                'raw_text': '',
                'structured_data': {},
                'confidence': 0,
                'language': 'unknown',
                'error': str(e)
            }
    
    def _load_and_preprocess(self, filepath: str) -> np.ndarray:
        """Load and preprocess image for OCR"""
        # Load image
        image = cv2.imread(filepath)
        
        if image is None:
            # Try with PIL for more format support
            pil_image = Image.open(filepath)
            image = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)
        
        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Apply preprocessing for better OCR
        # Noise reduction
        denoised = cv2.fastNlMeansDenoising(gray, None, 10, 7, 21)
        
        # Contrast enhancement
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(denoised)
        
        # Binarization using Otsu's method
        _, binary = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # Deskew if needed
        deskewed = self._deskew(binary)
        
        return deskewed
    
    def _deskew(self, image: np.ndarray) -> np.ndarray:
        """Deskew the image if it's rotated"""
        try:
            # Find contours
            coords = np.column_stack(np.where(image > 0))
            
            if len(coords) < 100:
                return image
            
            # Calculate rotation angle
            angle = cv2.minAreaRect(coords)[-1]
            
            if angle < -45:
                angle = 90 + angle
            elif angle > 45:
                angle = angle - 90
            
            # Only deskew if angle is significant
            if abs(angle) < 0.5:
                return image
            
            # Rotate image
            h, w = image.shape[:2]
            center = (w // 2, h // 2)
            M = cv2.getRotationMatrix2D(center, angle, 1.0)
            rotated = cv2.warpAffine(
                image, M, (w, h),
                flags=cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_REPLICATE
            )
            
            return rotated
            
        except Exception:
            return image
    
    def _perform_ocr(self, image: np.ndarray) -> Dict[str, Any]:
        """Perform OCR on preprocessed image"""
        # Get detailed OCR data
        ocr_data = pytesseract.image_to_data(
            image, output_type=pytesseract.Output.DICT
        )
        
        # Extract text with confidence filtering
        text_parts = []
        boxes = []
        confidences = []
        
        for i, conf in enumerate(ocr_data['conf']):
            if conf > self.confidence_threshold:
                text = ocr_data['text'][i].strip()
                if text:
                    text_parts.append(text)
                    confidences.append(conf)
                    boxes.append({
                        'text': text,
                        'x': ocr_data['left'][i],
                        'y': ocr_data['top'][i],
                        'width': ocr_data['width'][i],
                        'height': ocr_data['height'][i],
                        'confidence': conf
                    })
        
        # Also get full text
        full_text = pytesseract.image_to_string(image)
        
        # Calculate average confidence
        avg_confidence = np.mean(confidences) if confidences else 0
        
        return {
            'text': full_text,
            'text_parts': text_parts,
            'confidence': round(float(avg_confidence), 2),
            'boxes': boxes
        }
    
    def _extract_structured_data(self, text: str) -> Dict[str, Any]:
        """Extract structured data from OCR text"""
        structured = {}
        
        # Clean text for pattern matching
        clean_text = ' '.join(text.split())  # Normalize whitespace
        
        for field, patterns in self.FIELD_PATTERNS.items():
            for pattern in patterns:
                match = re.search(pattern, clean_text, re.IGNORECASE)
                if match:
                    value = match.group(1) if match.groups() else match.group(0)
                    structured[field] = value.strip()
                    break
        
        # Additional extraction
        structured['emails'] = self._extract_emails(text)
        structured['phone_numbers'] = self._extract_phone_numbers(text)
        structured['urls'] = self._extract_urls(text)
        
        return structured
    
    def _extract_emails(self, text: str) -> List[str]:
        """Extract email addresses from text"""
        pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
        return re.findall(pattern, text)
    
    def _extract_phone_numbers(self, text: str) -> List[str]:
        """Extract phone numbers from text"""
        patterns = [
            r'\+?\d{1,3}[-.\s]?\(?\d{2,3}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}',
            r'\(\d{3}\)\s*\d{3}[-.\s]?\d{4}',
        ]
        
        numbers = []
        for pattern in patterns:
            numbers.extend(re.findall(pattern, text))
        
        return list(set(numbers))
    
    def _extract_urls(self, text: str) -> List[str]:
        """Extract URLs from text"""
        pattern = r'https?://[^\s<>"{}|\\^`\[\]]+'
        return re.findall(pattern, text)
    
    def _detect_language(self, text: str) -> str:
        """Detect the primary language of the text"""
        try:
            # Simple heuristic based on character analysis
            # For production, use a proper language detection library
            
            # Count common English words
            english_words = ['the', 'is', 'to', 'of', 'and', 'a', 'in', 'that', 'this']
            text_lower = text.lower()
            english_count = sum(1 for word in english_words if f' {word} ' in text_lower)
            
            if english_count >= 3:
                return 'english'
            
            # Check for non-ASCII characters
            non_ascii_ratio = sum(1 for c in text if ord(c) > 127) / (len(text) + 1)
            
            if non_ascii_ratio > 0.3:
                return 'non-english'
            
            return 'english'
            
        except Exception:
            return 'unknown'
    
    def analyze_text_consistency(
        self, text: str, image: np.ndarray
    ) -> Dict[str, Any]:
        """
        Analyze text consistency for potential manipulation
        
        Args:
            text: Extracted OCR text
            image: Original image
            
        Returns:
            Analysis results
        """
        try:
            issues = []
            
            # Check for unusual character combinations
            unusual_chars = re.findall(r'[^\x00-\x7F]+', text)
            if unusual_chars:
                issues.append(f"Found {len(unusual_chars)} unusual character sequences")
            
            # Check for inconsistent spacing
            multiple_spaces = len(re.findall(r'\s{3,}', text))
            if multiple_spaces > 5:
                issues.append("Inconsistent spacing detected")
            
            # Check for mixed fonts (simplified check)
            # In production, this would involve font analysis
            
            is_consistent = len(issues) == 0
            
            return {
                'is_consistent': is_consistent,
                'issues': issues,
                'score': 1.0 - (len(issues) * 0.1)
            }
            
        except Exception as e:
            return {
                'is_consistent': True,
                'issues': [],
                'score': 1.0,
                'error': str(e)
            }
