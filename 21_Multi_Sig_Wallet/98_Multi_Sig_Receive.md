# 98 — Multi-Sig Receive

## What I Did

- Continued the Alchemy University Multi-Sig Wallet challenge.
- Learned how a Solidity contract receives ETH.
- Added a `receive()` function to my `MultiSig.sol` contract.
- Used the `external` and `payable` keywords.
- Tested the contract using Hardhat.
- Practiced thinking about how ETH enters and leaves a smart contract.

**Result: 1 test passed.**

---

## What I Expected

I expected the MultiSig wallet to accept ETH sent directly to its contract address.

For example:

```text
Alice's Wallet
     |
     | Sends 1 ETH
     v
MultiSig Contract
     |
     v
Contract balance = 1 ETH
```

I expected the ETH to remain in the contract until a function transfers it somewhere else.

---

## What Actually Happened

I added this function:

```solidity
receive() external payable {

}
```

Then I ran:

```bash
npx hardhat test
```

Hardhat output:

```text
MultiSig
  Fallback Tests
    ✔ should accept funds

1 passing (845ms)
```

The test sent 1 ETH to the MultiSig contract and checked its balance.

The balance matched the amount sent, so the test passed.

---

## What Confused Me

I initially thought that because ETH exists inside the contract, the owners would automatically be able to withdraw it.

But I learned that **receiving ETH and sending ETH are two different operations**.

Our contract currently has functions to:

- Receive ETH.
- Create payment proposals.
- Confirm payment proposals.

However, we have not implemented the function that actually executes payments.

This means the contract can hold ETH, but it cannot currently send that ETH out using the functions we built.

---

## What I Think I Understand Now

### 1. What `receive()` does

```solidity
receive() external payable {

}
```

This special Solidity function allows a contract to accept direct ETH transfers with empty calldata.

It does not need a normal function name or parameters.

### 2. What `external` means

```solidity
external
```

The function can be triggered from outside the contract.

For example, another wallet can send ETH directly to the contract address.

### 3. What `payable` means

```solidity
payable
```

This allows the function to receive ETH.

Without `payable`, the function cannot accept ETH transfers.

### 4. Why the function body is empty

```solidity
{

}
```

We do not need to write code to manually increase the contract's ETH balance.

When a transfer succeeds, the EVM handles the balance change automatically.

### 5. Where the ETH is stored

ETH is held in the **contract's ETH balance**, not inside the `transactions` array.

The `transactions` array stores information about proposed payments.

I can think about these as two separate things:

```text
Contract balance
→ Actual ETH owned by the contract

transactions[]
→ Records of proposed payments
```

---

## Security Thoughts

### 1. Locked Funds

This was the most important security lesson.

Imagine our MultiSig contract receives 5 ETH.

```text
Alice sends 5 ETH
        ↓
MultiSig receives 5 ETH
        ↓
Contract balance = 5 ETH
```

But our current functions cannot transfer that ETH out.

I initially thought the owners could withdraw because the ETH was already there.

After thinking about it, I understood that the contract needs explicit payment execution logic.

I correctly identified the security problem as:

**Locked funds.**

### 2. Follow the Money

When reviewing a contract, I should ask:

**Where does the ETH go, and can it come back out?**

I should check both directions:

```text
ETH IN
→ Who can deposit?
→ Which function accepts ETH?
→ Where is it held?

ETH OUT
→ Which function transfers ETH?
→ Who can trigger it?
→ What conditions must be satisfied?
→ What happens if the transfer fails?
```

### 3. Receiving ETH Does Not Require Ownership

The `receive()` function does not check whether `msg.sender` is an owner.

This is intentional for our current wallet design.

External people or organizations may need to send ETH to the MultiSig wallet without being owners.

Ownership checks are more important when deciding who can authorize outgoing payments.

### 4. Future Security Questions

When we eventually implement transaction execution, I should investigate:

- Can the wallet send more ETH than its balance?
- Can someone execute a transaction without enough confirmations?
- Can the same transaction execute twice?
- What happens if the receiving address rejects ETH?
- Could the execution function introduce reentrancy risks?

These are questions for future lessons, not issues confirmed by the current test.

---

## What I Need to Remember Later

```solidity
receive() external payable {

}
```

- `receive()` → special function for receiving direct ETH transfers with empty calldata.
- `external` → callable from outside the contract.
- `payable` → allows ETH to be received.
- `{}` → empty body; no additional logic is required for a simple transfer.
- `address(this).balance` → the current ETH balance of the contract.
- `msg.value` → the amount of ETH sent with the current call, measured in wei.

**Main memory trick:**

```text
receive()          → ETH comes IN
submitTransaction() → Payment is PROPOSED
confirmTransaction() → Payment is APPROVED
executeTransaction() → ETH may go OUT (not built yet)
```

A proposal or approval does not automatically move ETH.

---

## Questions I Still Have

1. How do we execute a transaction after enough owners approve it?
2. What happens if a contract receives ETH but has no `receive()` or payable fallback function?
3. What is the difference between `receive()` and `fallback()`?
4. What happens if someone sends ETH with calldata?
5. How do we safely transfer ETH out of the MultiSig wallet?

---

## Git Commit

```bash
git add .
git commit -m "learn multisig receive function and ETH deposits"
```

---

## My Main Takeaway

I learned that a smart contract needs to be able to accept ETH before it can act as a wallet.

More importantly, I learned that **holding ETH does not mean the contract has a way to withdraw it**.

As a future auditor, I need to trace the complete money flow, not just check whether deposits work.

**Always ask: Where does the ETH go, and can it come back out?**
