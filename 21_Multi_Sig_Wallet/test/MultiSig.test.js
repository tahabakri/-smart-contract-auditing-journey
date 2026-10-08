const { assert } = require('chai');

describe('MultiSig', function () {
    let contract;
    let signers;
    let accounts;
    let _required = 2;

    describe('Fallback Tests', function () {
        beforeEach(async () => {
            signers = await ethers.getSigners();
            accounts = signers.map(s => s.address);
            const MultiSig = await ethers.getContractFactory("MultiSig");
            contract = await MultiSig.deploy(accounts.slice(0, 3), _required);
            await contract.waitForDeployment();
        });

        it('should accept funds', async function () {
            const value = ethers.parseEther("1");
            const contractAddress = await contract.getAddress();
            await signers[1].sendTransaction({ to: contractAddress, value });
            const balance = await ethers.provider.getBalance(contractAddress);
            assert.equal(balance.toString(), value.toString());
        });
    });
});