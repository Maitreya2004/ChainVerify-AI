"""
ChainVerify AI - Pattern Detector
Detects visual pattern anomalies in certificate images
"""

import cv2
import numpy as np
from typing import Dict, Any, List, Tuple
from skimage import feature


class PatternDetector:
    """
    Detects visual pattern anomalies that may indicate manipulation.
    
    Analyzes:
    - Texture consistency
    - Repeating patterns (copy-paste detection)
    - Gradient anomalies
    - Local Binary Patterns (LBP)
    """
    
    def __init__(self):
        """Initialize pattern detector"""
        self.lbp_radius = 3
        self.lbp_points = 8 * self.lbp_radius
    
    def analyze(self, image: np.ndarray) -> Dict[str, Any]:
        """
        Analyze image for pattern anomalies
        
        Args:
            image: OpenCV image (BGR format)
            
        Returns:
            Dictionary with pattern analysis results
        """
        try:
            # Convert to grayscale
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            
            # Analyze different pattern aspects
            texture_result = self._analyze_texture(gray)
            copy_move_result = self._detect_copy_move(gray)
            gradient_result = self._analyze_gradients(gray)
            lbp_result = self._analyze_lbp(gray)
            
            # Check for anomalies
            anomalies_detected = (
                not texture_result['is_consistent'] or
                copy_move_result['detected'] or
                not gradient_result['is_consistent'] or
                not lbp_result['is_consistent']
            )
            
            # Collect anomaly details
            anomaly_details = []
            if not texture_result['is_consistent']:
                anomaly_details.append("Texture inconsistencies detected")
            if copy_move_result['detected']:
                anomaly_details.append(f"Possible copy-move: {copy_move_result['regions_count']} similar regions")
            if not gradient_result['is_consistent']:
                anomaly_details.append("Gradient anomalies detected")
            if not lbp_result['is_consistent']:
                anomaly_details.append("Local pattern inconsistencies")
            
            # Calculate authenticity score
            authenticity_score = self._calculate_authenticity_score(
                texture_result, copy_move_result, gradient_result, lbp_result
            )
            
            return {
                'anomalies_detected': anomalies_detected,
                'authenticity_score': round(authenticity_score, 2),
                'texture_analysis': texture_result,
                'copy_move_detection': copy_move_result,
                'gradient_analysis': gradient_result,
                'lbp_analysis': lbp_result,
                'anomaly_details': anomaly_details
            }
            
        except Exception as e:
            return {
                'anomalies_detected': False,
                'authenticity_score': 1.0,
                'texture_analysis': {'is_consistent': True},
                'copy_move_detection': {'detected': False},
                'gradient_analysis': {'is_consistent': True},
                'lbp_analysis': {'is_consistent': True},
                'anomaly_details': [],
                'error': str(e)
            }
    
    def _analyze_texture(self, gray: np.ndarray) -> Dict[str, Any]:
        """Analyze texture consistency across the image"""
        try:
            h, w = gray.shape
            
            # Divide into regions
            regions = [
                gray[0:h//2, 0:w//2],
                gray[0:h//2, w//2:w],
                gray[h//2:h, 0:w//2],
                gray[h//2:h, w//2:w]
            ]
            
            # Calculate texture features for each region
            texture_scores = []
            for region in regions:
                # Calculate GLCM-like features using gradients
                gx = cv2.Sobel(region, cv2.CV_64F, 1, 0, ksize=3)
                gy = cv2.Sobel(region, cv2.CV_64F, 0, 1, ksize=3)
                
                gradient_magnitude = np.sqrt(gx**2 + gy**2)
                texture_scores.append({
                    'mean': float(np.mean(gradient_magnitude)),
                    'std': float(np.std(gradient_magnitude)),
                    'energy': float(np.sum(gradient_magnitude**2) / gradient_magnitude.size)
                })
            
            # Check consistency
            means = [t['mean'] for t in texture_scores]
            stds = [t['std'] for t in texture_scores]
            
            mean_variance = np.std(means) / (np.mean(means) + 1e-6)
            std_variance = np.std(stds) / (np.mean(stds) + 1e-6)
            
            is_consistent = mean_variance < 0.5 and std_variance < 0.5
            
            return {
                'is_consistent': is_consistent,
                'variance_score': round(float(mean_variance + std_variance) / 2, 3),
                'regional_scores': texture_scores
            }
            
        except Exception as e:
            return {'is_consistent': True, 'error': str(e)}
    
    def _detect_copy_move(self, gray: np.ndarray) -> Dict[str, Any]:
        """Detect copy-move forgery using block matching"""
        try:
            h, w = gray.shape
            
            # Skip if image is too small
            if h < 100 or w < 100:
                return {'detected': False, 'regions_count': 0}
            
            # Resize for faster processing
            scale = 0.5
            small = cv2.resize(gray, None, fx=scale, fy=scale)
            
            # Use ORB for feature detection
            orb = cv2.ORB_create(nfeatures=500)
            keypoints, descriptors = orb.detectAndCompute(small, None)
            
            if descriptors is None or len(keypoints) < 10:
                return {'detected': False, 'regions_count': 0}
            
            # Match features within the same image
            bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=False)
            matches = bf.knnMatch(descriptors, descriptors, k=3)
            
            # Find similar regions (excluding self-matches)
            similar_pairs = []
            for match_group in matches:
                for m in match_group[1:]:  # Skip first (self-match)
                    if m.distance < 30:  # Threshold for similarity
                        pt1 = keypoints[m.queryIdx].pt
                        pt2 = keypoints[m.trainIdx].pt
                        
                        # Check if points are far apart (not just noise)
                        dist = np.sqrt((pt1[0]-pt2[0])**2 + (pt1[1]-pt2[1])**2)
                        if dist > 20:  # Minimum distance between similar regions
                            similar_pairs.append((pt1, pt2, m.distance))
            
            # Cluster similar pairs to find copy-move regions
            detected = len(similar_pairs) > 10
            
            return {
                'detected': detected,
                'regions_count': len(similar_pairs),
                'confidence': min(len(similar_pairs) / 50, 1.0) if detected else 0
            }
            
        except Exception as e:
            return {'detected': False, 'regions_count': 0, 'error': str(e)}
    
    def _analyze_gradients(self, gray: np.ndarray) -> Dict[str, Any]:
        """Analyze gradient patterns for anomalies"""
        try:
            # Calculate gradients
            gx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
            gy = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
            
            magnitude = np.sqrt(gx**2 + gy**2)
            direction = np.arctan2(gy, gx)
            
            # Analyze gradient distribution
            h, w = gray.shape
            regions = [
                (magnitude[0:h//2, 0:w//2], direction[0:h//2, 0:w//2]),
                (magnitude[0:h//2, w//2:w], direction[0:h//2, w//2:w]),
                (magnitude[h//2:h, 0:w//2], direction[h//2:h, 0:w//2]),
                (magnitude[h//2:h, w//2:w], direction[h//2:h, w//2:w])
            ]
            
            # Calculate histogram of gradient directions for each region
            histograms = []
            for mag, dir in regions:
                hist, _ = np.histogram(dir.flatten(), bins=8, range=(-np.pi, np.pi), weights=mag.flatten())
                hist = hist / (np.sum(hist) + 1e-6)  # Normalize
                histograms.append(hist)
            
            # Compare histograms
            diffs = []
            for i in range(len(histograms)):
                for j in range(i+1, len(histograms)):
                    diff = np.sum(np.abs(histograms[i] - histograms[j]))
                    diffs.append(diff)
            
            avg_diff = np.mean(diffs) if diffs else 0
            is_consistent = avg_diff < 0.5
            
            return {
                'is_consistent': is_consistent,
                'gradient_variance': round(float(avg_diff), 3),
                'mean_magnitude': round(float(np.mean(magnitude)), 2)
            }
            
        except Exception as e:
            return {'is_consistent': True, 'error': str(e)}
    
    def _analyze_lbp(self, gray: np.ndarray) -> Dict[str, Any]:
        """Analyze Local Binary Patterns for consistency"""
        try:
            # Calculate LBP
            lbp = feature.local_binary_pattern(
                gray, self.lbp_points, self.lbp_radius, method='uniform'
            )
            
            # Divide into regions and compare LBP histograms
            h, w = lbp.shape
            regions = [
                lbp[0:h//2, 0:w//2],
                lbp[0:h//2, w//2:w],
                lbp[h//2:h, 0:w//2],
                lbp[h//2:h, w//2:w]
            ]
            
            # Calculate histogram for each region
            n_bins = self.lbp_points + 2
            histograms = []
            for region in regions:
                hist, _ = np.histogram(region.flatten(), bins=n_bins, range=(0, n_bins))
                hist = hist / (np.sum(hist) + 1e-6)
                histograms.append(hist)
            
            # Compare histograms using chi-square distance
            distances = []
            for i in range(len(histograms)):
                for j in range(i+1, len(histograms)):
                    chi_sq = np.sum((histograms[i] - histograms[j])**2 / (histograms[i] + histograms[j] + 1e-6))
                    distances.append(chi_sq)
            
            avg_distance = np.mean(distances) if distances else 0
            is_consistent = avg_distance < 0.3
            
            return {
                'is_consistent': is_consistent,
                'pattern_variance': round(float(avg_distance), 3)
            }
            
        except Exception as e:
            return {'is_consistent': True, 'error': str(e)}
    
    def _calculate_authenticity_score(
        self, texture: Dict, copy_move: Dict, gradient: Dict, lbp: Dict
    ) -> float:
        """Calculate overall pattern authenticity score"""
        score = 1.0
        
        if not texture.get('is_consistent', True):
            score -= 0.2
        
        if copy_move.get('detected', False):
            score -= 0.3 * copy_move.get('confidence', 0.5)
        
        if not gradient.get('is_consistent', True):
            score -= 0.15
        
        if not lbp.get('is_consistent', True):
            score -= 0.15
        
        return max(0, score)
