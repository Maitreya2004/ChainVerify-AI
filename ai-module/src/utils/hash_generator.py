"""
ChainVerify AI - Hash Generator Utility
Generates SHA-256 hashes for certificate files
"""

import hashlib
from typing import Optional
import os


def generate_certificate_hash(
    filepath: str,
    algorithm: str = 'sha256'
) -> str:
    """
    Generate a cryptographic hash of a certificate file
    
    Args:
        filepath: Path to the certificate file
        algorithm: Hash algorithm to use (default: sha256)
        
    Returns:
        Hexadecimal hash string
    """
    hash_func = hashlib.new(algorithm)
    
    with open(filepath, 'rb') as f:
        # Read file in chunks to handle large files
        for chunk in iter(lambda: f.read(8192), b''):
            hash_func.update(chunk)
    
    return hash_func.hexdigest()


def generate_hash_from_bytes(
    data: bytes,
    algorithm: str = 'sha256'
) -> str:
    """
    Generate a cryptographic hash from bytes
    
    Args:
        data: Bytes to hash
        algorithm: Hash algorithm to use (default: sha256)
        
    Returns:
        Hexadecimal hash string
    """
    hash_func = hashlib.new(algorithm)
    hash_func.update(data)
    return hash_func.hexdigest()


def generate_hash_from_string(
    text: str,
    algorithm: str = 'sha256'
) -> str:
    """
    Generate a cryptographic hash from a string
    
    Args:
        text: String to hash
        algorithm: Hash algorithm to use (default: sha256)
        
    Returns:
        Hexadecimal hash string
    """
    return generate_hash_from_bytes(text.encode('utf-8'), algorithm)


def verify_hash(
    filepath: str,
    expected_hash: str,
    algorithm: str = 'sha256'
) -> bool:
    """
    Verify if a file matches an expected hash
    
    Args:
        filepath: Path to the file
        expected_hash: Expected hash value
        algorithm: Hash algorithm used (default: sha256)
        
    Returns:
        True if hash matches, False otherwise
    """
    actual_hash = generate_certificate_hash(filepath, algorithm)
    return actual_hash.lower() == expected_hash.lower()


def get_file_checksums(filepath: str) -> dict:
    """
    Get multiple checksums for a file
    
    Args:
        filepath: Path to the file
        
    Returns:
        Dictionary with multiple hash values
    """
    algorithms = ['md5', 'sha1', 'sha256', 'sha512']
    checksums = {}
    
    # Read file once and compute all hashes
    hash_funcs = {alg: hashlib.new(alg) for alg in algorithms}
    
    with open(filepath, 'rb') as f:
        for chunk in iter(lambda: f.read(8192), b''):
            for hash_func in hash_funcs.values():
                hash_func.update(chunk)
    
    for alg, hash_func in hash_funcs.items():
        checksums[alg] = hash_func.hexdigest()
    
    return checksums


def format_hash_for_blockchain(hash_hex: str) -> str:
    """
    Format a hash string for blockchain storage (bytes32)
    
    Args:
        hash_hex: Hexadecimal hash string
        
    Returns:
        Formatted hash with 0x prefix
    """
    # Remove any existing prefix
    clean_hash = hash_hex.lower().replace('0x', '')
    
    # Ensure it's 64 characters (32 bytes)
    if len(clean_hash) < 64:
        clean_hash = clean_hash.zfill(64)
    elif len(clean_hash) > 64:
        clean_hash = clean_hash[:64]
    
    return f'0x{clean_hash}'
