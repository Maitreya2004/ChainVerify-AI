const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Deploying CertificateRegistry contract...\n");

  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH\n");

  // Set fees (in wei)
  const issuerRegistrationFee = ethers.parseEther("0.01"); // 0.01 ETH
  const certificateIssuanceFee = ethers.parseEther("0.001"); // 0.001 ETH

  console.log("Configuration:");
  console.log("- Issuer Registration Fee:", ethers.formatEther(issuerRegistrationFee), "ETH");
  console.log("- Certificate Issuance Fee:", ethers.formatEther(certificateIssuanceFee), "ETH\n");

  // Deploy the contract
  const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
  const registry = await CertificateRegistry.deploy(
    issuerRegistrationFee,
    certificateIssuanceFee
  );

  await registry.waitForDeployment();
  
  const contractAddress = await registry.getAddress();
  
  console.log("✅ CertificateRegistry deployed successfully!");
  console.log("📍 Contract Address:", contractAddress);
  console.log("\n-------------------------------------------");
  console.log("Save this address in your .env file:");
  console.log(`CONTRACT_ADDRESS=${contractAddress}`);
  console.log("-------------------------------------------\n");

  // Verify deployment
  const totalCertificates = await registry.getTotalCertificates();
  console.log("Initial certificate count:", totalCertificates.toString());

  return contractAddress;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
