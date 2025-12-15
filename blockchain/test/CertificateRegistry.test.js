const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CertificateRegistry", function () {
  let registry;
  let owner;
  let issuer;
  let holder;
  let verifier;
  
  const issuerFee = ethers.parseEther("0.01");
  const issuanceFee = ethers.parseEther("0.001");
  
  beforeEach(async function () {
    [owner, issuer, holder, verifier] = await ethers.getSigners();
    
    const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
    registry = await CertificateRegistry.deploy(issuerFee, issuanceFee);
    await registry.waitForDeployment();
  });
  
  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await registry.owner()).to.equal(owner.address);
    });
    
    it("Should set correct fees", async function () {
      expect(await registry.issuerRegistrationFee()).to.equal(issuerFee);
      expect(await registry.issuanceFee()).to.equal(issuanceFee);
    });
    
    it("Should start with zero certificates", async function () {
      expect(await registry.getTotalCertificates()).to.equal(0);
    });
  });
  
  describe("Issuer Registration", function () {
    it("Should allow issuer registration with correct fee", async function () {
      await expect(
        registry.connect(issuer).registerIssuer("Test Issuer", "Test University", {
          value: issuerFee
        })
      ).to.emit(registry, "IssuerRegistered");
      
      const issuerData = await registry.getIssuer(issuer.address);
      expect(issuerData.name).to.equal("Test Issuer");
      expect(issuerData.organization).to.equal("Test University");
      expect(issuerData.isActive).to.be.true;
      expect(issuerData.isVerified).to.be.false;
    });
    
    it("Should reject registration without sufficient fee", async function () {
      await expect(
        registry.connect(issuer).registerIssuer("Test Issuer", "Test University", {
          value: ethers.parseEther("0.001")
        })
      ).to.be.revertedWith("Insufficient registration fee");
    });
    
    it("Should reject empty name or organization", async function () {
      await expect(
        registry.connect(issuer).registerIssuer("", "Test University", {
          value: issuerFee
        })
      ).to.be.revertedWith("Name cannot be empty");
      
      await expect(
        registry.connect(issuer).registerIssuer("Test Issuer", "", {
          value: issuerFee
        })
      ).to.be.revertedWith("Organization cannot be empty");
    });
  });
  
  describe("Issuer Verification", function () {
    beforeEach(async function () {
      await registry.connect(issuer).registerIssuer("Test Issuer", "Test University", {
        value: issuerFee
      });
    });
    
    it("Should allow owner to verify issuer", async function () {
      await expect(registry.connect(owner).verifyIssuer(issuer.address))
        .to.emit(registry, "IssuerVerified");
      
      const issuerData = await registry.getIssuer(issuer.address);
      expect(issuerData.isVerified).to.be.true;
    });
    
    it("Should reject non-owner verification attempt", async function () {
      await expect(
        registry.connect(verifier).verifyIssuer(issuer.address)
      ).to.be.revertedWithCustomError(registry, "OwnableUnauthorizedAccount");
    });
  });
  
  describe("Certificate Issuance", function () {
    const certificateHash = ethers.keccak256(ethers.toUtf8Bytes("test-certificate-content"));
    const metadataURI = "ipfs://QmTestHash";
    
    beforeEach(async function () {
      // Register and verify issuer
      await registry.connect(issuer).registerIssuer("Test Issuer", "Test University", {
        value: issuerFee
      });
      await registry.connect(owner).verifyIssuer(issuer.address);
    });
    
    it("Should allow verified issuer to issue certificate", async function () {
      const tx = await registry.connect(issuer).issueCertificate(
        certificateHash,
        holder.address,
        0, // No expiry
        metadataURI,
        0, // ACADEMIC type
        { value: issuanceFee }
      );
      
      await expect(tx).to.emit(registry, "CertificateIssued");
      
      expect(await registry.getTotalCertificates()).to.equal(1);
      expect(await registry.certificateHashExists(certificateHash)).to.be.true;
    });
    
    it("Should reject certificate issuance from unverified issuer", async function () {
      const [, , , unverifiedIssuer] = await ethers.getSigners();
      
      await expect(
        registry.connect(unverifiedIssuer).issueCertificate(
          certificateHash,
          holder.address,
          0,
          metadataURI,
          0,
          { value: issuanceFee }
        )
      ).to.be.revertedWith("Not a verified issuer");
    });
    
    it("Should reject duplicate certificate hash", async function () {
      await registry.connect(issuer).issueCertificate(
        certificateHash,
        holder.address,
        0,
        metadataURI,
        0,
        { value: issuanceFee }
      );
      
      await expect(
        registry.connect(issuer).issueCertificate(
          certificateHash,
          holder.address,
          0,
          metadataURI,
          0,
          { value: issuanceFee }
        )
      ).to.be.revertedWith("Certificate already exists");
    });
  });
  
  describe("Certificate Verification", function () {
    const certificateHash = ethers.keccak256(ethers.toUtf8Bytes("test-certificate-for-verification"));
    let certificateId;
    
    beforeEach(async function () {
      // Setup issuer and issue certificate
      await registry.connect(issuer).registerIssuer("Test Issuer", "Test University", {
        value: issuerFee
      });
      await registry.connect(owner).verifyIssuer(issuer.address);
      
      const tx = await registry.connect(issuer).issueCertificate(
        certificateHash,
        holder.address,
        0,
        "ipfs://QmTestHash",
        0,
        { value: issuanceFee }
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return registry.interface.parseLog(log)?.name === "CertificateIssued";
        } catch {
          return false;
        }
      });
      certificateId = registry.interface.parseLog(event).args.certificateId;
    });
    
    it("Should verify valid certificate", async function () {
      const isValid = await registry.quickVerify(certificateHash);
      expect(isValid).to.be.true;
    });
    
    it("Should return false for non-existent certificate", async function () {
      const fakeHash = ethers.keccak256(ethers.toUtf8Bytes("fake-certificate"));
      const isValid = await registry.quickVerify(fakeHash);
      expect(isValid).to.be.false;
    });
    
    it("Should return false for revoked certificate", async function () {
      await registry.connect(issuer).revokeCertificate(certificateId);
      
      const isValid = await registry.quickVerify(certificateHash);
      expect(isValid).to.be.false;
    });
  });
  
  describe("Certificate Revocation", function () {
    const certificateHash = ethers.keccak256(ethers.toUtf8Bytes("test-certificate-for-revocation"));
    let certificateId;
    
    beforeEach(async function () {
      await registry.connect(issuer).registerIssuer("Test Issuer", "Test University", {
        value: issuerFee
      });
      await registry.connect(owner).verifyIssuer(issuer.address);
      
      const tx = await registry.connect(issuer).issueCertificate(
        certificateHash,
        holder.address,
        0,
        "ipfs://QmTestHash",
        0,
        { value: issuanceFee }
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return registry.interface.parseLog(log)?.name === "CertificateIssued";
        } catch {
          return false;
        }
      });
      certificateId = registry.interface.parseLog(event).args.certificateId;
    });
    
    it("Should allow issuer to revoke certificate", async function () {
      await expect(registry.connect(issuer).revokeCertificate(certificateId))
        .to.emit(registry, "CertificateRevoked");
      
      const cert = await registry.getCertificate(certificateId);
      expect(cert.isRevoked).to.be.true;
    });
    
    it("Should allow owner to revoke certificate", async function () {
      await expect(registry.connect(owner).revokeCertificate(certificateId))
        .to.emit(registry, "CertificateRevoked");
    });
    
    it("Should reject revocation from unauthorized address", async function () {
      await expect(
        registry.connect(verifier).revokeCertificate(certificateId)
      ).to.be.revertedWith("Not authorized");
    });
  });
  
  describe("Fee Management", function () {
    it("Should allow owner to update fees", async function () {
      const newIssuerFee = ethers.parseEther("0.02");
      const newIssuanceFee = ethers.parseEther("0.002");
      
      await expect(registry.connect(owner).updateFees(newIssuerFee, newIssuanceFee))
        .to.emit(registry, "FeesUpdated");
      
      expect(await registry.issuerRegistrationFee()).to.equal(newIssuerFee);
      expect(await registry.issuanceFee()).to.equal(newIssuanceFee);
    });
    
    it("Should allow owner to withdraw funds", async function () {
      // Register an issuer to add funds to contract
      await registry.connect(issuer).registerIssuer("Test Issuer", "Test University", {
        value: issuerFee
      });
      
      const initialBalance = await ethers.provider.getBalance(owner.address);
      
      await registry.connect(owner).withdraw();
      
      const finalBalance = await ethers.provider.getBalance(owner.address);
      expect(finalBalance).to.be.gt(initialBalance);
    });
  });
});
