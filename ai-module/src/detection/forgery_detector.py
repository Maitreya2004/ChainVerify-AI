"""
ChainVerify AI - Forgery Detection Module
Main detector class that orchestrates all forgery detection algorithms
"""

import os
import cv2
import numpy as np
from PIL import Image
from typing import Dict, Any, List, Optional
import imagehash
from skimage import feature, filters
import json

from .ela_detector import ELADetector
from .metadata_analyzer import MetadataAnalyzer
from .pattern_detector import PatternDetector
from ..utils.image_processor import ImageProcessor


class ForgeryDetector:
    """
    Main forgery detection class that combines multiple detection techniques
    to analyze certificates for signs of manipulation or tampering.
    """
    
    def __init__(self, model_path: Optional[str] = None):
        """
        Initialize the forgery detector with all sub-modules
        
        Args:
            model_path: Optional path to pre-trained ML model
        """
        self.ela_detector = ELADetector()
        self.metadata_analyzer = MetadataAnalyzer()
        self.pattern_detector = PatternDetector()
        self.image_processor = ImageProcessor()
        
        # Thresholds for detection
        self.thresholds = {
            'ela_score': 0.3,
            'noise_variance': 0.2,
            'edge_consistency': 0.7,
            'color_consistency': 0.8
        }
        
        # Weights for overall score calculation
        self.weights = {
            'metadata': 0.15,
            'ela': 0.25,
            'noise': 0.15,
            'pattern': 0.20,
            'edge': 0.15,
            'color': 0.10
        }
    
    def analyze(self, filepath: str, file_type: str = 'image') -> Dict[str, Any]:
        """
        Perform comprehensive forgery analysis on a certificate
        
        Args:
            filepath: Path to the certificate file
            file_type: Type of file ('image' or 'pdf')
            
        Returns:
            Dictionary containing analysis results
        """
        try:
            # Load and preprocess image
            if file_type == 'pdf':
                images = self.image_processor.pdf_to_images(filepath)
                if not images:
                    return self._create_error_result("Failed to extract images from PDF")
                image = images[0]  # Analyze first page
            else:
                image = self.image_processor.load_image(filepath)
            
            if image is None:
                return self._create_error_result("Failed to load image")
            
            # Perform various analyses
            metadata_result = self._analyze_metadata(filepath)
            ela_result = self._perform_ela_analysis(image, filepath)
            noise_result = self._analyze_noise_patterns(image)
            edge_result = self._analyze_edge_consistency(image)
            pattern_result = self._analyze_visual_patterns(image)
            color_result = self._analyze_color_consistency(image)
            
            # Calculate manipulation indicators
            manipulation_indicators = self._identify_manipulation_indicators(
                metadata_result, ela_result, noise_result, 
                edge_result, pattern_result, color_result
            )
            
            # Calculate overall confidence score
            confidence_score, is_authentic, risk_level = self._calculate_overall_score(
                metadata_result, ela_result, noise_result,
                edge_result, pattern_result, color_result
            )
            
            # Generate recommendations
            recommendations = self._generate_recommendations(
                manipulation_indicators, risk_level
            )
            
            return {
                'is_authentic': is_authentic,
                'confidence_score': round(confidence_score * 100, 2),
                'overall_risk': risk_level,
                'metadata_analysis': metadata_result,
                'image_integrity': {
                    'ela_analysis': ela_result,
                    'noise_analysis': noise_result
                },
                'text_consistency': {
                    'edge_analysis': edge_result
                },
                'pattern_analysis': pattern_result,
                'color_analysis': color_result,
                'manipulation_indicators': manipulation_indicators,
                'recommendations': recommendations
            }
            
        except Exception as e:
            return self._create_error_result(str(e))
    
    def compare(self, original_path: str, compare_path: str) -> Dict[str, Any]:
        """
        Compare two certificates for similarity
        
        Args:
            original_path: Path to the original certificate
            compare_path: Path to the certificate to compare
            
        Returns:
            Comparison results
        """
        try:
            # Load images
            original = self.image_processor.load_image(original_path)
            compare = self.image_processor.load_image(compare_path)
            
            if original is None or compare is None:
                return {
                    'are_similar': False,
                    'similarity_score': 0,
                    'hash_match': False,
                    'differences': ['Failed to load one or both images']
                }
            
            # Calculate perceptual hashes
            original_pil = Image.open(original_path)
            compare_pil = Image.open(compare_path)
            
            # Different hash algorithms
            ahash_orig = imagehash.average_hash(original_pil)
            ahash_comp = imagehash.average_hash(compare_pil)
            
            phash_orig = imagehash.phash(original_pil)
            phash_comp = imagehash.phash(compare_pil)
            
            dhash_orig = imagehash.dhash(original_pil)
            dhash_comp = imagehash.dhash(compare_pil)
            
            # Calculate hash differences
            ahash_diff = ahash_orig - ahash_comp
            phash_diff = phash_orig - phash_comp
            dhash_diff = dhash_orig - dhash_comp
            
            # Structural similarity
            structural_similarity = self._calculate_structural_similarity(original, compare)
            
            # Calculate overall similarity
            hash_similarity = 1 - (ahash_diff + phash_diff + dhash_diff) / (64 * 3)
            overall_similarity = (hash_similarity * 0.6 + structural_similarity * 0.4)
            
            # Identify differences
            differences = self._find_visual_differences(original, compare)
            
            return {
                'are_similar': overall_similarity > 0.85,
                'similarity_score': round(overall_similarity * 100, 2),
                'hash_match': ahash_diff == 0 and phash_diff == 0,
                'structural_similarity': round(structural_similarity * 100, 2),
                'hash_differences': {
                    'average_hash': int(ahash_diff),
                    'perceptual_hash': int(phash_diff),
                    'difference_hash': int(dhash_diff)
                },
                'differences': differences
            }
            
        except Exception as e:
            return {
                'are_similar': False,
                'similarity_score': 0,
                'hash_match': False,
                'differences': [str(e)]
            }
    
    def _analyze_metadata(self, filepath: str) -> Dict[str, Any]:
        """Analyze file metadata for tampering signs"""
        return self.metadata_analyzer.analyze(filepath)
    
    def _perform_ela_analysis(self, image: np.ndarray, filepath: str) -> Dict[str, Any]:
        """Perform Error Level Analysis"""
        return self.ela_detector.analyze(image, filepath)
    
    def _analyze_noise_patterns(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze noise patterns for inconsistencies"""
        try:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            
            # Calculate noise variance in different regions
            h, w = gray.shape
            regions = [
                gray[0:h//2, 0:w//2],
                gray[0:h//2, w//2:w],
                gray[h//2:h, 0:w//2],
                gray[h//2:h, w//2:w]
            ]
            
            noise_levels = []
            for region in regions:
                # Estimate noise using Laplacian variance
                laplacian = cv2.Laplacian(region, cv2.CV_64F)
                noise_levels.append(laplacian.var())
            
            # Check for inconsistent noise levels
            noise_variance = np.std(noise_levels) / (np.mean(noise_levels) + 1e-6)
            is_consistent = noise_variance < self.thresholds['noise_variance']
            
            return {
                'is_consistent': is_consistent,
                'noise_variance': round(float(noise_variance), 4),
                'regional_noise_levels': [round(float(n), 2) for n in noise_levels],
                'score': round(1 - min(noise_variance, 1), 2)
            }
            
        except Exception as e:
            return {
                'is_consistent': True,
                'noise_variance': 0,
                'regional_noise_levels': [],
                'score': 1.0,
                'error': str(e)
            }
    
    def _analyze_edge_consistency(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze edge consistency throughout the image"""
        try:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            
            # Detect edges using Canny
            edges = cv2.Canny(gray, 50, 150)
            
            # Analyze edge density in different regions
            h, w = edges.shape
            regions = [
                edges[0:h//2, 0:w//2],
                edges[0:h//2, w//2:w],
                edges[h//2:h, 0:w//2],
                edges[h//2:h, w//2:w]
            ]
            
            edge_densities = [np.sum(r > 0) / r.size for r in regions]
            
            # Check for unnatural edge patterns
            avg_density = np.mean(edge_densities)
            density_variance = np.std(edge_densities)
            
            # Score based on consistency
            consistency_score = 1 - min(density_variance / (avg_density + 1e-6), 1)
            
            return {
                'is_consistent': consistency_score > self.thresholds['edge_consistency'],
                'consistency_score': round(float(consistency_score), 2),
                'average_edge_density': round(float(avg_density), 4),
                'regional_densities': [round(float(d), 4) for d in edge_densities]
            }
            
        except Exception as e:
            return {
                'is_consistent': True,
                'consistency_score': 1.0,
                'average_edge_density': 0,
                'regional_densities': [],
                'error': str(e)
            }
    
    def _analyze_visual_patterns(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze visual patterns using pattern detector"""
        return self.pattern_detector.analyze(image)
    
    def _analyze_color_consistency(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze color consistency throughout the image"""
        try:
            # Convert to LAB color space for better color analysis
            lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
            
            # Analyze color distribution in regions
            h, w = lab.shape[:2]
            regions = [
                lab[0:h//2, 0:w//2],
                lab[0:h//2, w//2:w],
                lab[h//2:h, 0:w//2],
                lab[h//2:h, w//2:w]
            ]
            
            # Calculate mean colors per region
            mean_colors = [np.mean(r, axis=(0, 1)) for r in regions]
            
            # Check color consistency
            color_variance = np.std([mc[0] for mc in mean_colors])  # L channel variance
            
            is_consistent = color_variance < 20  # Threshold for luminance variance
            score = 1 - min(color_variance / 50, 1)
            
            return {
                'is_consistent': is_consistent,
                'score': round(float(score), 2),
                'color_variance': round(float(color_variance), 2)
            }
            
        except Exception as e:
            return {
                'is_consistent': True,
                'score': 1.0,
                'color_variance': 0,
                'error': str(e)
            }
    
    def _identify_manipulation_indicators(
        self, metadata: Dict, ela: Dict, noise: Dict,
        edge: Dict, pattern: Dict, color: Dict
    ) -> List[Dict[str, Any]]:
        """Identify specific manipulation indicators"""
        indicators = []
        
        # Check metadata
        if not metadata.get('is_clean', True):
            indicators.append({
                'type': 'metadata',
                'severity': 'medium',
                'description': 'Suspicious metadata detected',
                'details': metadata.get('warnings', [])
            })
        
        # Check ELA
        if ela.get('has_manipulation', False):
            indicators.append({
                'type': 'ela',
                'severity': 'high',
                'description': 'Error Level Analysis detected potential manipulation',
                'details': ela.get('suspicious_regions', [])
            })
        
        # Check noise
        if not noise.get('is_consistent', True):
            indicators.append({
                'type': 'noise',
                'severity': 'medium',
                'description': 'Inconsistent noise patterns detected',
                'details': f"Noise variance: {noise.get('noise_variance', 0)}"
            })
        
        # Check edges
        if not edge.get('is_consistent', True):
            indicators.append({
                'type': 'edge',
                'severity': 'medium',
                'description': 'Edge inconsistencies detected',
                'details': f"Consistency score: {edge.get('consistency_score', 0)}"
            })
        
        # Check patterns
        if pattern.get('anomalies_detected', False):
            indicators.append({
                'type': 'pattern',
                'severity': 'high',
                'description': 'Visual pattern anomalies detected',
                'details': pattern.get('anomaly_details', [])
            })
        
        # Check colors
        if not color.get('is_consistent', True):
            indicators.append({
                'type': 'color',
                'severity': 'low',
                'description': 'Color inconsistencies detected',
                'details': f"Color variance: {color.get('color_variance', 0)}"
            })
        
        return indicators
    
    def _calculate_overall_score(
        self, metadata: Dict, ela: Dict, noise: Dict,
        edge: Dict, pattern: Dict, color: Dict
    ) -> tuple:
        """Calculate overall authenticity score"""
        scores = {
            'metadata': 1.0 if metadata.get('is_clean', True) else 0.5,
            'ela': 1 - ela.get('manipulation_probability', 0),
            'noise': noise.get('score', 1.0),
            'edge': edge.get('consistency_score', 1.0),
            'pattern': pattern.get('authenticity_score', 1.0),
            'color': color.get('score', 1.0)
        }
        
        # Weighted average
        total_score = sum(scores[k] * self.weights[k] for k in scores)
        
        # Determine authenticity and risk level
        if total_score >= 0.85:
            is_authentic = True
            risk_level = 'low'
        elif total_score >= 0.65:
            is_authentic = True
            risk_level = 'medium'
        elif total_score >= 0.45:
            is_authentic = False
            risk_level = 'high'
        else:
            is_authentic = False
            risk_level = 'critical'
        
        return total_score, is_authentic, risk_level
    
    def _generate_recommendations(
        self, indicators: List[Dict], risk_level: str
    ) -> List[str]:
        """Generate recommendations based on analysis"""
        recommendations = []
        
        if risk_level == 'low':
            recommendations.append("Certificate appears authentic. Safe to proceed with blockchain verification.")
        elif risk_level == 'medium':
            recommendations.append("Minor inconsistencies detected. Consider additional verification.")
            recommendations.append("Request original document from issuing authority if possible.")
        elif risk_level == 'high':
            recommendations.append("Significant manipulation indicators detected.")
            recommendations.append("Do not trust this certificate without independent verification.")
            recommendations.append("Contact the issuing authority directly to verify authenticity.")
        else:  # critical
            recommendations.append("High probability of document manipulation detected.")
            recommendations.append("This certificate should NOT be trusted.")
            recommendations.append("Report this document to relevant authorities if appropriate.")
        
        # Add specific recommendations based on indicators
        for indicator in indicators:
            if indicator['type'] == 'metadata' and indicator['severity'] != 'low':
                recommendations.append("Metadata suggests document may have been edited with image editing software.")
            if indicator['type'] == 'ela' and indicator['severity'] == 'high':
                recommendations.append("Image regions show different compression levels, indicating possible splicing.")
        
        return list(set(recommendations))  # Remove duplicates
    
    def _calculate_structural_similarity(
        self, img1: np.ndarray, img2: np.ndarray
    ) -> float:
        """Calculate structural similarity between two images"""
        try:
            # Resize to same dimensions
            h1, w1 = img1.shape[:2]
            h2, w2 = img2.shape[:2]
            
            target_h = min(h1, h2)
            target_w = min(w1, w2)
            
            img1_resized = cv2.resize(img1, (target_w, target_h))
            img2_resized = cv2.resize(img2, (target_w, target_h))
            
            # Convert to grayscale
            gray1 = cv2.cvtColor(img1_resized, cv2.COLOR_BGR2GRAY)
            gray2 = cv2.cvtColor(img2_resized, cv2.COLOR_BGR2GRAY)
            
            # Calculate SSIM
            from skimage.metrics import structural_similarity
            ssim = structural_similarity(gray1, gray2)
            
            return ssim
            
        except Exception:
            return 0.0
    
    def _find_visual_differences(
        self, img1: np.ndarray, img2: np.ndarray
    ) -> List[str]:
        """Find and describe visual differences between two images"""
        differences = []
        
        try:
            # Resize to same dimensions
            h1, w1 = img1.shape[:2]
            h2, w2 = img2.shape[:2]
            
            if h1 != h2 or w1 != w2:
                differences.append(f"Image dimensions differ: {w1}x{h1} vs {w2}x{h2}")
            
            target_h = min(h1, h2)
            target_w = min(w1, w2)
            
            img1_resized = cv2.resize(img1, (target_w, target_h))
            img2_resized = cv2.resize(img2, (target_w, target_h))
            
            # Calculate absolute difference
            diff = cv2.absdiff(img1_resized, img2_resized)
            diff_gray = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)
            
            # Find significant differences
            _, thresh = cv2.threshold(diff_gray, 30, 255, cv2.THRESH_BINARY)
            contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            if len(contours) > 0:
                differences.append(f"Found {len(contours)} regions with visual differences")
                
                # Describe locations of major differences
                for i, contour in enumerate(contours[:5]):  # Top 5 differences
                    x, y, w, h = cv2.boundingRect(contour)
                    if w * h > 100:  # Only significant regions
                        location = self._describe_location(x, y, target_w, target_h)
                        differences.append(f"Difference region {i+1}: {location}")
            
        except Exception as e:
            differences.append(f"Error analyzing differences: {str(e)}")
        
        return differences if differences else ["No significant visual differences detected"]
    
    def _describe_location(self, x: int, y: int, w: int, h: int) -> str:
        """Describe the location of a region in human-readable terms"""
        horizontal = "left" if x < w / 3 else "right" if x > 2 * w / 3 else "center"
        vertical = "top" if y < h / 3 else "bottom" if y > 2 * h / 3 else "middle"
        return f"{vertical}-{horizontal}"
    
    def _create_error_result(self, error_message: str) -> Dict[str, Any]:
        """Create an error result dictionary"""
        return {
            'is_authentic': False,
            'confidence_score': 0,
            'overall_risk': 'unknown',
            'metadata_analysis': {},
            'image_integrity': {},
            'text_consistency': {},
            'pattern_analysis': {},
            'manipulation_indicators': [],
            'recommendations': [f"Analysis failed: {error_message}"],
            'error': error_message
        }
