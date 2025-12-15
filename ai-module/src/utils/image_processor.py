"""
ChainVerify AI - Image Processor Utility
Handles image loading, conversion, and preprocessing
"""

import cv2
import numpy as np
from PIL import Image
from typing import List, Optional, Tuple
import os

try:
    import fitz  # PyMuPDF
    PYMUPDF_AVAILABLE = True
except ImportError:
    PYMUPDF_AVAILABLE = False

try:
    from pdf2image import convert_from_path
    PDF2IMAGE_AVAILABLE = True
except ImportError:
    PDF2IMAGE_AVAILABLE = False


class ImageProcessor:
    """
    Utility class for image processing operations
    """
    
    def __init__(self, dpi: int = 300):
        """
        Initialize image processor
        
        Args:
            dpi: DPI for PDF conversion (default: 300)
        """
        self.dpi = dpi
    
    def load_image(self, filepath: str) -> Optional[np.ndarray]:
        """
        Load an image file
        
        Args:
            filepath: Path to the image file
            
        Returns:
            OpenCV image (BGR format) or None if failed
        """
        try:
            # Try OpenCV first
            image = cv2.imread(filepath)
            
            if image is not None:
                return image
            
            # Fall back to PIL
            pil_image = Image.open(filepath)
            
            # Convert to RGB if necessary
            if pil_image.mode != 'RGB':
                pil_image = pil_image.convert('RGB')
            
            # Convert to OpenCV format (BGR)
            image = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)
            
            return image
            
        except Exception as e:
            print(f"Error loading image: {e}")
            return None
    
    def pdf_to_images(
        self, filepath: str, pages: Optional[List[int]] = None
    ) -> List[np.ndarray]:
        """
        Convert PDF pages to images
        
        Args:
            filepath: Path to the PDF file
            pages: Optional list of page numbers to convert (0-indexed)
            
        Returns:
            List of OpenCV images
        """
        images = []
        
        try:
            if PYMUPDF_AVAILABLE:
                images = self._pdf_to_images_pymupdf(filepath, pages)
            elif PDF2IMAGE_AVAILABLE:
                images = self._pdf_to_images_pdf2image(filepath, pages)
            else:
                print("No PDF library available. Install PyMuPDF or pdf2image.")
                
        except Exception as e:
            print(f"Error converting PDF: {e}")
        
        return images
    
    def _pdf_to_images_pymupdf(
        self, filepath: str, pages: Optional[List[int]] = None
    ) -> List[np.ndarray]:
        """Convert PDF using PyMuPDF"""
        images = []
        
        doc = fitz.open(filepath)
        
        page_nums = pages if pages else range(len(doc))
        
        for page_num in page_nums:
            if page_num < 0 or page_num >= len(doc):
                continue
                
            page = doc[page_num]
            
            # Render page to image
            zoom = self.dpi / 72  # 72 is the default PDF resolution
            matrix = fitz.Matrix(zoom, zoom)
            pix = page.get_pixmap(matrix=matrix)
            
            # Convert to numpy array
            img_data = np.frombuffer(pix.samples, dtype=np.uint8)
            img_data = img_data.reshape(pix.height, pix.width, pix.n)
            
            # Convert to BGR if necessary
            if pix.n == 4:  # RGBA
                image = cv2.cvtColor(img_data, cv2.COLOR_RGBA2BGR)
            elif pix.n == 3:  # RGB
                image = cv2.cvtColor(img_data, cv2.COLOR_RGB2BGR)
            else:  # Grayscale
                image = cv2.cvtColor(img_data, cv2.COLOR_GRAY2BGR)
            
            images.append(image)
        
        doc.close()
        return images
    
    def _pdf_to_images_pdf2image(
        self, filepath: str, pages: Optional[List[int]] = None
    ) -> List[np.ndarray]:
        """Convert PDF using pdf2image"""
        images = []
        
        if pages:
            # pdf2image uses 1-indexed pages
            first_page = min(pages) + 1
            last_page = max(pages) + 1
        else:
            first_page = None
            last_page = None
        
        pil_images = convert_from_path(
            filepath,
            dpi=self.dpi,
            first_page=first_page,
            last_page=last_page
        )
        
        for pil_image in pil_images:
            image = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)
            images.append(image)
        
        return images
    
    def resize_image(
        self,
        image: np.ndarray,
        width: Optional[int] = None,
        height: Optional[int] = None,
        max_dimension: Optional[int] = None
    ) -> np.ndarray:
        """
        Resize an image
        
        Args:
            image: OpenCV image
            width: Target width (optional)
            height: Target height (optional)
            max_dimension: Maximum dimension (optional)
            
        Returns:
            Resized image
        """
        h, w = image.shape[:2]
        
        if max_dimension:
            if max(h, w) > max_dimension:
                scale = max_dimension / max(h, w)
                width = int(w * scale)
                height = int(h * scale)
            else:
                return image
        
        if width and not height:
            scale = width / w
            height = int(h * scale)
        elif height and not width:
            scale = height / h
            width = int(w * scale)
        elif not width and not height:
            return image
        
        return cv2.resize(image, (width, height), interpolation=cv2.INTER_AREA)
    
    def convert_to_grayscale(self, image: np.ndarray) -> np.ndarray:
        """Convert image to grayscale"""
        if len(image.shape) == 2:
            return image
        return cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    def enhance_contrast(
        self,
        image: np.ndarray,
        clip_limit: float = 2.0,
        grid_size: Tuple[int, int] = (8, 8)
    ) -> np.ndarray:
        """
        Enhance image contrast using CLAHE
        
        Args:
            image: OpenCV image
            clip_limit: CLAHE clip limit
            grid_size: CLAHE grid size
            
        Returns:
            Enhanced image
        """
        if len(image.shape) == 3:
            # Convert to LAB color space
            lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
            l_channel, a_channel, b_channel = cv2.split(lab)
            
            # Apply CLAHE to L channel
            clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=grid_size)
            l_enhanced = clahe.apply(l_channel)
            
            # Merge channels
            enhanced_lab = cv2.merge([l_enhanced, a_channel, b_channel])
            enhanced = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)
        else:
            clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=grid_size)
            enhanced = clahe.apply(image)
        
        return enhanced
    
    def denoise(
        self,
        image: np.ndarray,
        strength: int = 10
    ) -> np.ndarray:
        """
        Denoise an image
        
        Args:
            image: OpenCV image
            strength: Denoising strength
            
        Returns:
            Denoised image
        """
        if len(image.shape) == 3:
            return cv2.fastNlMeansDenoisingColored(image, None, strength, strength, 7, 21)
        return cv2.fastNlMeansDenoising(image, None, strength, 7, 21)
    
    def binarize(
        self,
        image: np.ndarray,
        method: str = 'otsu'
    ) -> np.ndarray:
        """
        Binarize an image
        
        Args:
            image: OpenCV image
            method: 'otsu' or 'adaptive'
            
        Returns:
            Binary image
        """
        gray = self.convert_to_grayscale(image)
        
        if method == 'otsu':
            _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        else:  # adaptive
            binary = cv2.adaptiveThreshold(
                gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY, 11, 2
            )
        
        return binary
    
    def save_image(
        self,
        image: np.ndarray,
        filepath: str,
        quality: int = 95
    ) -> bool:
        """
        Save an image to file
        
        Args:
            image: OpenCV image
            filepath: Output file path
            quality: JPEG quality (0-100)
            
        Returns:
            True if successful
        """
        try:
            extension = os.path.splitext(filepath)[1].lower()
            
            if extension in ['.jpg', '.jpeg']:
                params = [cv2.IMWRITE_JPEG_QUALITY, quality]
            elif extension == '.png':
                params = [cv2.IMWRITE_PNG_COMPRESSION, 9 - quality // 10]
            else:
                params = []
            
            return cv2.imwrite(filepath, image, params)
            
        except Exception as e:
            print(f"Error saving image: {e}")
            return False
