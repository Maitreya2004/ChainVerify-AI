"""
ChainVerify AI - File Handler Utility
Handles file operations and validations
"""

import os
from typing import Set, Optional, List
import mimetypes


def allowed_file(filename: str, allowed_extensions: Set[str]) -> bool:
    """
    Check if a file has an allowed extension
    
    Args:
        filename: Name of the file
        allowed_extensions: Set of allowed extensions
        
    Returns:
        True if file extension is allowed
    """
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in allowed_extensions


def get_file_type(filename: str) -> str:
    """
    Determine if file is an image or PDF
    
    Args:
        filename: Name of the file
        
    Returns:
        'pdf' for PDF files, 'image' for image files
    """
    extension = filename.rsplit('.', 1)[1].lower() if '.' in filename else ''
    
    if extension == 'pdf':
        return 'pdf'
    return 'image'


def get_mime_type(filepath: str) -> str:
    """
    Get the MIME type of a file
    
    Args:
        filepath: Path to the file
        
    Returns:
        MIME type string
    """
    mime_type, _ = mimetypes.guess_type(filepath)
    return mime_type or 'application/octet-stream'


def get_file_size(filepath: str) -> int:
    """
    Get file size in bytes
    
    Args:
        filepath: Path to the file
        
    Returns:
        File size in bytes
    """
    return os.path.getsize(filepath)


def format_file_size(size_bytes: int) -> str:
    """
    Format file size in human-readable form
    
    Args:
        size_bytes: Size in bytes
        
    Returns:
        Formatted size string
    """
    for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
        if size_bytes < 1024:
            return f"{size_bytes:.2f} {unit}"
        size_bytes /= 1024
    return f"{size_bytes:.2f} PB"


def ensure_directory(directory: str) -> None:
    """
    Ensure a directory exists, create if it doesn't
    
    Args:
        directory: Path to the directory
    """
    if not os.path.exists(directory):
        os.makedirs(directory)


def get_file_extension(filepath: str) -> str:
    """
    Get the file extension
    
    Args:
        filepath: Path to the file
        
    Returns:
        File extension (without dot)
    """
    _, ext = os.path.splitext(filepath)
    return ext.lstrip('.').lower()


def list_files_in_directory(
    directory: str,
    extensions: Optional[List[str]] = None
) -> List[str]:
    """
    List all files in a directory
    
    Args:
        directory: Path to the directory
        extensions: Optional list of extensions to filter by
        
    Returns:
        List of file paths
    """
    files = []
    
    for filename in os.listdir(directory):
        filepath = os.path.join(directory, filename)
        
        if os.path.isfile(filepath):
            if extensions is None:
                files.append(filepath)
            elif get_file_extension(filepath) in extensions:
                files.append(filepath)
    
    return files


def is_valid_certificate_file(filepath: str) -> tuple:
    """
    Validate if a file is a valid certificate file
    
    Args:
        filepath: Path to the file
        
    Returns:
        Tuple of (is_valid, error_message)
    """
    # Check file exists
    if not os.path.exists(filepath):
        return False, "File does not exist"
    
    # Check file size
    size = get_file_size(filepath)
    if size == 0:
        return False, "File is empty"
    
    if size > 50 * 1024 * 1024:  # 50MB limit
        return False, "File too large (max 50MB)"
    
    # Check extension
    valid_extensions = {'pdf', 'png', 'jpg', 'jpeg', 'tiff', 'bmp', 'gif'}
    extension = get_file_extension(filepath)
    
    if extension not in valid_extensions:
        return False, f"Invalid file type: {extension}"
    
    return True, None
