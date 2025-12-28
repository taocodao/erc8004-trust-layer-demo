const { keccak256 } = require('ethers/lib/utils');
console.log('Ethers loaded:', !!keccak256);
const { MerkleTree } = require('merkletreejs');
console.log('MerkleTree loaded:', !!MerkleTree);
console.log("Hello from test");
