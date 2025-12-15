"""
ChainVerify AI - Error Level Analysis (ELA) Detector
Detects image manipulation by analyzing JPEG compression artifacts
"""

import cv2
import numpy as np
from PIL import Image
import tempfile
import os
from typing import Dict, Any, List, Tuple


class ELADetector:
    """
    Error Level Analysis detector for identifying image manipulation.
    
    ELA works by re-saving an image at a known quality level and comparing
    the differences. Manipulated regions often show different error levels
    than the rest of the image.
    """
    
    def __init__(self, quality: int = 95, scale: int = 15):
        """
        Initialize ELA detector
        
        Args:
            quality: JPEG quality level for resaving (default: 95)
            scale: Scale factor for error visualization (default: 15)
        """
        self.quality = quality
        self.scale = scale
        self.threshold = 0.15  # Threshold for detecting manipulation
    
    def analyze(self, image: np.ndarray, filepath: str) -> Dict[str, Any]:
        """
        Perform Error Level Analysis on an image
        
        Args:
            image: OpenCV image (BGR format)
            filepath: Original file path
            
        Returns:
            Dictionary with ELA analysis results
        """
        try:
            # Convert to PIL Image
            image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            pil_image = Image.fromarray(image_rgb)
            
            # Save at specified quality
            temp_path = tempfile.mktemp(suffix='.jpg')
            pil_image.save(temp_path, 'JPEG', quality=self.quality)
            
            # Load resaved image
            resaved = Image.open(temp_path)
            resaved_np = np.array(resaved)
            
            # Clean up temp file
            os.remove(temp_path)
            
            # Calculate ELA
            ela = self._calculate_ela(image_rgb, resaved_np)
            
            # Analyze ELA for manipulation
            analysis = self._analyze_ela(ela)
            
            # Find suspicious regions
            suspicious_regions = self._find_suspicious_regions(ela)
            
            return {
                'has_manipulation': analysis['has_manipulation'],
                'manipulation_probability': round(analysis['probability'], 3),
                'mean_error_level': round(analysis['mean_error'], 3),
                'max_error_level': round(analysis['max_error'], 3),
                'error_variance': round(analysis['error_variance'], 3),
                'suspicious_regions': suspicious_regions,
                'score': round(1 - analysis['probability'], 2)
            }
            
        except Exception as e:
            return {
                'has_manipulation': False,
                'manipulation_probability': 0,
                'mean_error_level': 0,
                'max_error_level': 0,
                'error_variance': 0,
                'suspicious_regions': [],
                'score': 1.0,
                'error': str(e)
            }
    
    def _calculate_ela(
        self, original: np.ndarray, resaved: np.ndarray
    ) -> np.ndarray:
        """
        Calculate the Error Level Analysis image
        
        Args:
            original: Original image array
            resaved: Resaved image array
            
        Returns:
            ELA difference image
        """
        # Ensure same size
        if original.shape != resaved.shape:
            resaved = cv2.resize(resaved, (original.shape[1], original.shape[0]))
        
        # Calculate absolute difference
        diff = np.abs(original.astype(np.float32) - resaved.astype(np.float32))
        
        # Scale the difference
        ela = diff * self.scale
        ela = np.clip(ela, 0, 255).astype(np.uint8)
        
        return ela
    
    def _analyze_ela(self, ela: np.ndarray) -> Dict[str, Any]:
        """
        Analyze ELA image for signs of manipulation
        
        Args:
            ela: ELA difference image
            
        Returns:
            Analysis results
        """
        # Convert to grayscale for analysis
        if len(ela.shape) == 3:
            ela_gray = cv2.cvtColor(ela, cv2.COLOR_RGB2GRAY)
        else:
            ela_gray = ela
        
        # Normalize values
        ela_normalized = ela_gray.astype(np.float32) / 255.0
        
        # Calculate statistics
        mean_error = np.mean(ela_normalized)
        max_error = np.max(ela_normalized)
        error_variance = np.var(ela_normalized)
        
        # Calculate probability of manipulation
        # Higher variance in error levels suggests manipulation
        probability = self._calculate_manipulation_probability(
            mean_error, max_error, error_variance
        )
        
        has_manipulation = probability > self.threshold
        
        return {
            'has_manipulation': has_manipulation,
            'probability': probability,
            'mean_error': float(mean_error),
            'max_error': float(max_error),
            'error_variance': float(error_variance)
        }
    
    def _calculate_manipulation_probability(
        self, mean_error: float, max_error: float, variance: float
    ) -> float:
        """
        Calculate the probability of manipulation based on ELA metrics
        
        Args:
            mean_error: Mean error level
            max_error: Maximum error level
            variance: Variance of error levels
            
        Returns:
            Probability score (0-1)
        """
        # Factors that suggest manipulation:
        # 1. High variance (different regions have different compression histories)
        # 2. High max error (some regions significantly different)
        # 3. Unusual distribution of error levels
        
        # Weighted combination of factors
        variance_factor = min(variance * 50, 1.0)  # Scale variance
        max_factor = max_error
        contrast_factor = max_error - mean_error
        
        probability = (
            variance_factor * 0.4 +
            max_factor * 0.3 +
            contrast_factor * 0.3
        )
        
        return min(probability, 1.0)
    
    def _find_suspicious_regions(
        self, ela: np.ndarray, min_area: int = 500
    ) -> List[Dict[str, Any]]:
        """
        Find and describe suspicious regions in the ELA image
        
        Args:
            ela: ELA difference image
            min_area: Minimum area for a region to be considered
            
        Returns:
            List of suspicious regions with descriptions
        """
        regions = []
        
        try:
            # Convert to grayscale
            if len(ela.shape) == 3:
                ela_gray = cv2.cvtColor(ela, cv2.COLOR_RGB2GRAY)
            else:
                ela_gray = ela
            
            # Threshold to find high-error regions
            _, thresh = cv2.threshold(ela_gray, 50, 255, cv2.THRESH_BINARY)
            
            # Find contours
            contours, _ = cv2.findContours(
                thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
            )
            
            h, w = ela_gray.shape
            
            for i, contour in enumerate(contours):
                area = cv2.contourArea(contour)
                if area < min_area:
                    continue
                
                # Get bounding rectangle
                x, y, cw, ch = cv2.boundingRect(contour)
                
                # Calculate region error level
                region = ela_gray[y:y+ch, x:x+cw]
                region_error = np.mean(region) / 255.0
                
                # Describe location
                location = self._describe_location(x, y, w, h)
                
                regions.append({
                    'id': i + 1,
                    'location': location,
                    'coordinates': {'x': int(x), 'y': int(y), 'width': int(cw), 'height': int(ch)},
                    'area': int(area),
                    'error_level': round(region_error, 3),
                    'severity': 'high' if region_error > 0.5 else 'medium' if region_error > 0.3 else 'low'
                })
            
            # Sort by error level
            regions.sort(key=lambda r: r['error_level'], reverse=True)
            
            # Return top 10 most suspicious
            return regions[:10]
            
        except Exception:
            return []
    
    def _describe_location(self, x: int, y: int, w: int, h: int) -> str:
        """Describe the location of a region"""
        horizontal = "left" if x < w / 3 else "right" if x > 2 * w / 3 else "center"
        vertical = "top" if y < h / 3 else "bottom" if y > 2 * h / 3 else "middle"
        return f"{vertical}-{horizontal}"
    
    def get_ela_image(self, image: np.ndarray) -> np.ndarray:
        """
        Get the ELA visualization image
        
        Args:
            image: OpenCV image (BGR format)
            
        Returns:
            ELA visualization image
        """
        try:
            # Convert to PIL Image
            image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            pil_image = Image.fromarray(image_rgb)
            
            # Save at specified quality
            temp_path = tempfile.mktemp(suffix='.jpg')
            pil_image.save(temp_path, 'JPEG', quality=self.quality)
            
            # Load resaved image
            resaved = Image.open(temp_path)
            resaved_np = np.array(resaved)
            
            # Clean up temp file
            os.remove(temp_path)
            
            # Calculate ELA
            ela = self._calculate_ela(image_rgb, resaved_np)
            
            return cv2.cvtColor(ela, cv2.COLOR_RGB2BGR)
            
        except Exception:
            return image
