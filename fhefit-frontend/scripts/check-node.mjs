import { execSync } from "child_process";

const line = "\n===================================================================\n";

try {
  // Try to connect to local Hardhat node
  const result = execSync('curl -s -X POST http://localhost:8545 -H "Content-Type: application/json" --data \'{"jsonrpc":"2.0","method":"web3_clientVersion","params":[],"id":1}\'', {
    encoding: 'utf-8',
    timeout: 5000
  });

  const response = JSON.parse(result);
  
  if (!response.result || !response.result.toLowerCase().includes('hardhat')) {
    console.error(
      `${line}Local node is running but it's not a Hardhat node.\n\nPlease start a Hardhat node:\n\ncd ../fhevm-hardhat-template\nnpx hardhat node${line}`
    );
    process.exit(1);
  }

  console.log('✅ Hardhat node is running');
} catch (error) {
  console.error(
    `${line}Unable to connect to local Hardhat node at http://localhost:8545\n\nPlease start a Hardhat node in another terminal:\n\ncd ../fhevm-hardhat-template\nnpx hardhat node${line}`
  );
  process.exit(1);
}


