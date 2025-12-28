const { keccak256 } = require('ethers/lib/utils');

function hashData(data) {
  // If data is an object, stringify it securely (mock implementation)
  const stringData = typeof data === 'object' ? JSON.stringify(data) : data.toString();
  return keccak256(Buffer.from(stringData));
}

module.exports = {
  hashData,
  keccak256
};
