"""
ChainVerify AI - Metadata Analyzer
Analyzes file metadata for signs of tampering or editing
"""

import os
from datetime import datetime
from typing import Dict, Any, List, Optional
from PIL import Image
from PIL.ExifTags import TAGS
import json

try:
    import exifread
    EXIFREAD_AVAILABLE = True
except ImportError:
    EXIFREAD_AVAILABLE = False


class MetadataAnalyzer:
    """
    Analyzes file metadata to detect signs of image manipulation.
    
    Checks for:
    - Editing software signatures
    - Inconsistent timestamps
    - Modified EXIF data
    - Suspicious metadata patterns
    """
    
    # Known editing software identifiers
    EDITING_SOFTWARE = [
        'photoshop', 'gimp', 'paint.net', 'pixlr', 'canva',
        'illustrator', 'affinity', 'corel', 'paintshop',
        'lightroom', 'capture one', 'snapseed', 'vsco',
        'facetune', 'airbrush', 'picsart', 'fotor'
    ]
    
    # Suspicious metadata keys
    SUSPICIOUS_KEYS = [
        'history', 'photoshop', 'xmp', 'iptc',
        'creator tool', 'modify date', 'metadata date'
    ]
    
    def __init__(self):
        """Initialize the metadata analyzer"""
        self.warnings = []
    
    def analyze(self, filepath: str) -> Dict[str, Any]:
        """
        Analyze file metadata for signs of tampering
        
        Args:
            filepath: Path to the file
            
        Returns:
            Dictionary with metadata analysis results
        """
        self.warnings = []
        
        try:
            # Get basic file info
            file_info = self._get_file_info(filepath)
            
            # Get image metadata
            exif_data = self._get_exif_data(filepath)
            
            # Analyze for tampering signs
            software_check = self._check_editing_software(exif_data)
            timestamp_check = self._check_timestamps(exif_data, file_info)
            consistency_check = self._check_metadata_consistency(exif_data)
            
            # Determine overall cleanliness
            is_clean = (
                software_check['is_clean'] and
                timestamp_check['is_consistent'] and
                consistency_check['is_consistent']
            )
            
            return {
                'is_clean': is_clean,
                'file_info': file_info,
                'exif_data': self._sanitize_exif(exif_data),
                'software_analysis': software_check,
                'timestamp_analysis': timestamp_check,
                'consistency_analysis': consistency_check,
                'warnings': self.warnings,
                'score': self._calculate_score(software_check, timestamp_check, consistency_check)
            }
            
        except Exception as e:
            return {
                'is_clean': True,  # Assume clean if analysis fails
                'file_info': {},
                'exif_data': {},
                'software_analysis': {'is_clean': True},
                'timestamp_analysis': {'is_consistent': True},
                'consistency_analysis': {'is_consistent': True},
                'warnings': [f"Metadata analysis error: {str(e)}"],
                'score': 1.0
            }
    
    def _get_file_info(self, filepath: str) -> Dict[str, Any]:
        """Get basic file information"""
        stat = os.stat(filepath)
        
        return {
            'filename': os.path.basename(filepath),
            'extension': os.path.splitext(filepath)[1].lower(),
            'size_bytes': stat.st_size,
            'size_readable': self._format_size(stat.st_size),
            'created_time': datetime.fromtimestamp(stat.st_ctime).isoformat(),
            'modified_time': datetime.fromtimestamp(stat.st_mtime).isoformat(),
            'accessed_time': datetime.fromtimestamp(stat.st_atime).isoformat()
        }
    
    def _get_exif_data(self, filepath: str) -> Dict[str, Any]:
        """Extract EXIF data from image"""
        exif_data = {}
        
        try:
            # Try PIL first
            with Image.open(filepath) as img:
                if hasattr(img, '_getexif') and img._getexif():
                    raw_exif = img._getexif()
                    for tag_id, value in raw_exif.items():
                        tag = TAGS.get(tag_id, tag_id)
                        exif_data[str(tag)] = self._convert_exif_value(value)
                
                # Get image info
                exif_data['format'] = img.format
                exif_data['mode'] = img.mode
                exif_data['size'] = {'width': img.width, 'height': img.height}
            
            # Try exifread for more detailed data
            if EXIFREAD_AVAILABLE:
                with open(filepath, 'rb') as f:
                    tags = exifread.process_file(f, details=True)
                    for tag, value in tags.items():
                        if tag not in ('JPEGThumbnail', 'TIFFThumbnail'):
                            exif_data[str(tag)] = str(value)
        
        except Exception as e:
            exif_data['error'] = str(e)
        
        return exif_data
    
    def _check_editing_software(self, exif_data: Dict) -> Dict[str, Any]:
        """Check for signs of editing software"""
        detected_software = []
        is_clean = True
        
        # Keys that might contain software info
        software_keys = ['Software', 'ProcessingSoftware', 'CreatorTool', 
                        'Image Software', 'EXIF Software']
        
        for key in software_keys:
            if key in exif_data:
                value = str(exif_data[key]).lower()
                for software in self.EDITING_SOFTWARE:
                    if software in value:
                        detected_software.append(exif_data[key])
                        is_clean = False
                        self.warnings.append(f"Editing software detected: {exif_data[key]}")
        
        # Check for XMP/IPTC data (often present in edited images)
        for key in exif_data:
            key_lower = key.lower()
            if 'xmp' in key_lower or 'photoshop' in key_lower:
                if 'history' in key_lower:
                    is_clean = False
                    self.warnings.append("Edit history found in metadata")
        
        return {
            'is_clean': is_clean,
            'detected_software': detected_software,
            'has_edit_history': not is_clean
        }
    
    def _check_timestamps(
        self, exif_data: Dict, file_info: Dict
    ) -> Dict[str, Any]:
        """Check timestamp consistency"""
        timestamps = {}
        is_consistent = True
        
        # Collect various timestamps
        timestamp_keys = [
            'DateTimeOriginal', 'DateTimeDigitized', 'DateTime',
            'EXIF DateTimeOriginal', 'EXIF DateTimeDigitized',
            'Image DateTime', 'ModifyDate', 'CreateDate'
        ]
        
        for key in timestamp_keys:
            if key in exif_data:
                timestamps[key] = exif_data[key]
        
        # Check for inconsistencies
        if len(timestamps) > 1:
            unique_dates = set()
            for ts in timestamps.values():
                # Extract just the date part
                try:
                    date_part = str(ts).split()[0] if ts else ''
                    if date_part:
                        unique_dates.add(date_part)
                except Exception:
                    pass
            
            if len(unique_dates) > 1:
                is_consistent = False
                self.warnings.append("Inconsistent timestamps in metadata")
        
        # Check if modification date is before creation date
        try:
            created = datetime.fromisoformat(file_info.get('created_time', ''))
            modified = datetime.fromisoformat(file_info.get('modified_time', ''))
            if modified < created:
                is_consistent = False
                self.warnings.append("File modification date is before creation date")
        except Exception:
            pass
        
        return {
            'is_consistent': is_consistent,
            'timestamps_found': timestamps,
            'unique_dates_count': len(set(str(v).split()[0] for v in timestamps.values() if v))
        }
    
    def _check_metadata_consistency(self, exif_data: Dict) -> Dict[str, Any]:
        """Check overall metadata consistency"""
        issues = []
        is_consistent = True
        
        # Check for stripped metadata (suspicious)
        essential_keys = ['Make', 'Model', 'DateTimeOriginal', 'Software']
        found_essential = sum(1 for k in essential_keys if k in exif_data)
        
        # If image has some EXIF but missing expected fields, might be stripped
        if len(exif_data) > 5 and found_essential == 0:
            issues.append("Standard metadata fields appear to be stripped")
            is_consistent = False
        
        # Check for unusual resolution values
        if 'size' in exif_data:
            size = exif_data['size']
            if isinstance(size, dict):
                w, h = size.get('width', 0), size.get('height', 0)
                # Check for unusual dimensions
                if w > 0 and h > 0:
                    aspect = max(w, h) / min(w, h)
                    if aspect > 10:  # Extremely unusual aspect ratio
                        issues.append(f"Unusual aspect ratio: {aspect:.2f}")
        
        return {
            'is_consistent': is_consistent,
            'issues': issues,
            'essential_fields_present': found_essential,
            'total_metadata_fields': len(exif_data)
        }
    
    def _calculate_score(
        self, software: Dict, timestamps: Dict, consistency: Dict
    ) -> float:
        """Calculate overall metadata cleanliness score"""
        score = 1.0
        
        if not software['is_clean']:
            score -= 0.3
        
        if not timestamps['is_consistent']:
            score -= 0.2
        
        if not consistency['is_consistent']:
            score -= 0.2
        
        # Penalty for each warning
        score -= len(self.warnings) * 0.05
        
        return max(0, round(score, 2))
    
    def _convert_exif_value(self, value: Any) -> Any:
        """Convert EXIF value to JSON-serializable format"""
        if isinstance(value, bytes):
            try:
                return value.decode('utf-8', errors='ignore')
            except Exception:
                return str(value)
        elif isinstance(value, tuple):
            return [self._convert_exif_value(v) for v in value]
        elif hasattr(value, 'numerator') and hasattr(value, 'denominator'):
            # Handle rational numbers
            return float(value)
        else:
            return str(value) if not isinstance(value, (int, float, str, list, dict)) else value
    
    def _sanitize_exif(self, exif_data: Dict) -> Dict:
        """Sanitize EXIF data for JSON output"""
        sanitized = {}
        for key, value in exif_data.items():
            try:
                # Test JSON serialization
                json.dumps({key: value})
                sanitized[key] = value
            except (TypeError, ValueError):
                sanitized[key] = str(value)
        return sanitized
    
    def _format_size(self, size_bytes: int) -> str:
        """Format file size in human-readable form"""
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size_bytes < 1024:
                return f"{size_bytes:.2f} {unit}"
            size_bytes /= 1024
        return f"{size_bytes:.2f} TB"
