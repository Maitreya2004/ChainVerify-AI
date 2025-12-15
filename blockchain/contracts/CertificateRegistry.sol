// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title CertificateRegistry
 * @dev Smart contract for storing and verifying certificate hashes on the blockchain
 * @author ChainVerify AI Team
 */
contract CertificateRegistry is Ownable, ReentrancyGuard {
    
    // ============ Structs ============
    
    struct Certificate {
        bytes32 certificateHash;      // SHA-256 hash of the certificate
        address issuer;               // Address of the issuer
        address holder;               // Address of the certificate holder
        uint256 issuedAt;             // Timestamp when issued
        uint256 expiresAt;            // Expiration timestamp (0 if no expiry)
        bool isRevoked;               // Revocation status
        string metadataURI;           // IPFS/Cloud URI for metadata
        CertificateType certType;     // Type of certificate
    }
    
    struct Issuer {
        string name;
        string organization;
        bool isVerified;
        bool isActive;
        uint256 registeredAt;
        uint256 certificatesIssued;
    }
    
    // ============ Enums ============
    
    enum CertificateType {
        ACADEMIC,
        PROFESSIONAL,
        IDENTITY,
        LICENSE,
        EXPERIENCE,
        OTHER
    }
    
    // ============ State Variables ============
    
    // Mapping from certificate ID to Certificate
    mapping(bytes32 => Certificate) public certificates;
    
    // Mapping from certificate hash to certificate ID (for verification)
    mapping(bytes32 => bytes32) public hashToCertificateId;
    
    // Mapping of registered issuers
    mapping(address => Issuer) public issuers;
    
    // Array of all certificate IDs
    bytes32[] public allCertificateIds;
    
    // Mapping from holder address to their certificate IDs
    mapping(address => bytes32[]) public holderCertificates;
    
    // Mapping from issuer address to their issued certificate IDs
    mapping(address => bytes32[]) public issuerCertificates;
    
    // Registration fee for issuers
    uint256 public issuerRegistrationFee;
    
    // Certificate issuance fee
    uint256 public issuanceFee;
    
    // ============ Events ============
    
    event CertificateIssued(
        bytes32 indexed certificateId,
        bytes32 indexed certificateHash,
        address indexed issuer,
        address holder,
        CertificateType certType,
        uint256 timestamp
    );
    
    event CertificateRevoked(
        bytes32 indexed certificateId,
        address indexed revokedBy,
        uint256 timestamp
    );
    
    event CertificateVerified(
        bytes32 indexed certificateHash,
        bool isValid,
        address verifiedBy,
        uint256 timestamp
    );
    
    event IssuerRegistered(
        address indexed issuerAddress,
        string name,
        string organization,
        uint256 timestamp
    );
    
    event IssuerVerified(
        address indexed issuerAddress,
        uint256 timestamp
    );
    
    event IssuerDeactivated(
        address indexed issuerAddress,
        uint256 timestamp
    );
    
    event FeesUpdated(
        uint256 newIssuerFee,
        uint256 newIssuanceFee,
        uint256 timestamp
    );
    
    // ============ Modifiers ============
    
    modifier onlyVerifiedIssuer() {
        require(issuers[msg.sender].isVerified, "Not a verified issuer");
        require(issuers[msg.sender].isActive, "Issuer is deactivated");
        _;
    }
    
    modifier onlyIssuerOrOwner(bytes32 certificateId) {
        require(
            certificates[certificateId].issuer == msg.sender || owner() == msg.sender,
            "Not authorized"
        );
        _;
    }
    
    modifier certificateExists(bytes32 certificateId) {
        require(certificates[certificateId].issuedAt != 0, "Certificate does not exist");
        _;
    }
    
    // ============ Constructor ============
    
    constructor(uint256 _issuerFee, uint256 _issuanceFee) Ownable(msg.sender) {
        issuerRegistrationFee = _issuerFee;
        issuanceFee = _issuanceFee;
    }
    
    // ============ External Functions ============
    
    /**
     * @dev Register as a certificate issuer
     * @param _name Name of the issuer
     * @param _organization Organization name
     */
    function registerIssuer(
        string calldata _name,
        string calldata _organization
    ) external payable nonReentrant {
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(bytes(_organization).length > 0, "Organization cannot be empty");
        require(!issuers[msg.sender].isActive, "Already registered");
        require(msg.value >= issuerRegistrationFee, "Insufficient registration fee");
        
        issuers[msg.sender] = Issuer({
            name: _name,
            organization: _organization,
            isVerified: false,
            isActive: true,
            registeredAt: block.timestamp,
            certificatesIssued: 0
        });
        
        emit IssuerRegistered(msg.sender, _name, _organization, block.timestamp);
    }
    
    /**
     * @dev Issue a new certificate
     * @param _certificateHash SHA-256 hash of the certificate
     * @param _holder Address of the certificate holder
     * @param _expiresAt Expiration timestamp (0 for no expiry)
     * @param _metadataURI URI for certificate metadata
     * @param _certType Type of certificate
     */
    function issueCertificate(
        bytes32 _certificateHash,
        address _holder,
        uint256 _expiresAt,
        string calldata _metadataURI,
        CertificateType _certType
    ) external payable onlyVerifiedIssuer nonReentrant returns (bytes32) {
        require(_certificateHash != bytes32(0), "Invalid hash");
        require(_holder != address(0), "Invalid holder address");
        require(hashToCertificateId[_certificateHash] == bytes32(0), "Certificate already exists");
        require(msg.value >= issuanceFee, "Insufficient issuance fee");
        
        // Generate unique certificate ID
        bytes32 certificateId = keccak256(
            abi.encodePacked(
                _certificateHash,
                msg.sender,
                _holder,
                block.timestamp,
                block.number
            )
        );
        
        // Store certificate
        certificates[certificateId] = Certificate({
            certificateHash: _certificateHash,
            issuer: msg.sender,
            holder: _holder,
            issuedAt: block.timestamp,
            expiresAt: _expiresAt,
            isRevoked: false,
            metadataURI: _metadataURI,
            certType: _certType
        });
        
        // Update mappings
        hashToCertificateId[_certificateHash] = certificateId;
        allCertificateIds.push(certificateId);
        holderCertificates[_holder].push(certificateId);
        issuerCertificates[msg.sender].push(certificateId);
        
        // Update issuer stats
        issuers[msg.sender].certificatesIssued++;
        
        emit CertificateIssued(
            certificateId,
            _certificateHash,
            msg.sender,
            _holder,
            _certType,
            block.timestamp
        );
        
        return certificateId;
    }
    
    /**
     * @dev Verify a certificate by its hash
     * @param _certificateHash Hash of the certificate to verify
     */
    function verifyCertificate(bytes32 _certificateHash) 
        external 
        returns (bool isValid, bytes32 certificateId, address issuer, address holder, bool isExpired, bool isRevoked) 
    {
        certificateId = hashToCertificateId[_certificateHash];
        
        if (certificateId == bytes32(0)) {
            emit CertificateVerified(_certificateHash, false, msg.sender, block.timestamp);
            return (false, bytes32(0), address(0), address(0), false, false);
        }
        
        Certificate storage cert = certificates[certificateId];
        
        isExpired = cert.expiresAt != 0 && block.timestamp > cert.expiresAt;
        isRevoked = cert.isRevoked;
        issuer = cert.issuer;
        holder = cert.holder;
        isValid = !isExpired && !isRevoked;
        
        emit CertificateVerified(_certificateHash, isValid, msg.sender, block.timestamp);
        
        return (isValid, certificateId, issuer, holder, isExpired, isRevoked);
    }
    
    /**
     * @dev Revoke a certificate
     * @param _certificateId ID of the certificate to revoke
     */
    function revokeCertificate(bytes32 _certificateId) 
        external 
        certificateExists(_certificateId)
        onlyIssuerOrOwner(_certificateId)
    {
        require(!certificates[_certificateId].isRevoked, "Already revoked");
        
        certificates[_certificateId].isRevoked = true;
        
        emit CertificateRevoked(_certificateId, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Verify an issuer (only owner)
     * @param _issuer Address of the issuer to verify
     */
    function verifyIssuer(address _issuer) external onlyOwner {
        require(issuers[_issuer].isActive, "Issuer not registered");
        require(!issuers[_issuer].isVerified, "Already verified");
        
        issuers[_issuer].isVerified = true;
        
        emit IssuerVerified(_issuer, block.timestamp);
    }
    
    /**
     * @dev Deactivate an issuer (only owner)
     * @param _issuer Address of the issuer to deactivate
     */
    function deactivateIssuer(address _issuer) external onlyOwner {
        require(issuers[_issuer].isActive, "Issuer not active");
        
        issuers[_issuer].isActive = false;
        
        emit IssuerDeactivated(_issuer, block.timestamp);
    }
    
    /**
     * @dev Update fees (only owner)
     * @param _issuerFee New issuer registration fee
     * @param _issuanceFee New certificate issuance fee
     */
    function updateFees(uint256 _issuerFee, uint256 _issuanceFee) external onlyOwner {
        issuerRegistrationFee = _issuerFee;
        issuanceFee = _issuanceFee;
        
        emit FeesUpdated(_issuerFee, _issuanceFee, block.timestamp);
    }
    
    /**
     * @dev Withdraw contract balance (only owner)
     */
    function withdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No balance to withdraw");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdrawal failed");
    }
    
    // ============ View Functions ============
    
    /**
     * @dev Get certificate details by ID
     */
    function getCertificate(bytes32 _certificateId) 
        external 
        view 
        certificateExists(_certificateId)
        returns (Certificate memory) 
    {
        return certificates[_certificateId];
    }
    
    /**
     * @dev Get certificate ID by hash
     */
    function getCertificateIdByHash(bytes32 _hash) external view returns (bytes32) {
        return hashToCertificateId[_hash];
    }
    
    /**
     * @dev Get all certificates for a holder
     */
    function getHolderCertificates(address _holder) external view returns (bytes32[] memory) {
        return holderCertificates[_holder];
    }
    
    /**
     * @dev Get all certificates issued by an issuer
     */
    function getIssuerCertificates(address _issuer) external view returns (bytes32[] memory) {
        return issuerCertificates[_issuer];
    }
    
    /**
     * @dev Get issuer details
     */
    function getIssuer(address _issuer) external view returns (Issuer memory) {
        return issuers[_issuer];
    }
    
    /**
     * @dev Get total number of certificates
     */
    function getTotalCertificates() external view returns (uint256) {
        return allCertificateIds.length;
    }
    
    /**
     * @dev Check if a certificate hash exists
     */
    function certificateHashExists(bytes32 _hash) external view returns (bool) {
        return hashToCertificateId[_hash] != bytes32(0);
    }
    
    /**
     * @dev Quick verification check (view only, no event)
     */
    function quickVerify(bytes32 _certificateHash) external view returns (bool isValid) {
        bytes32 certificateId = hashToCertificateId[_certificateHash];
        
        if (certificateId == bytes32(0)) {
            return false;
        }
        
        Certificate storage cert = certificates[certificateId];
        bool isExpired = cert.expiresAt != 0 && block.timestamp > cert.expiresAt;
        
        return !isExpired && !cert.isRevoked;
    }
}
