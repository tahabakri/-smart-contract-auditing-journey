# 99 — Multi-Sig Check if Confirmed

## What I Did

- Continued the Alchemy University Multi-Sig Wallet challenge.
- Created a new `isConfirmed()` function.
- Used my existing `getConfirmationsCount()` helper function.
- Compared the number of confirmations against the required threshold.
- Learned why we use `>=` instead of `==`.
- Tested the function using Hardhat.

**Result: 2 tests passed.**

---

## What I Expected

I expected `isConfirmed()` to return:

- `true` when enough owners have confirmed a transaction.
- `false` when there are not enough confirmations.

For example, if the wallet has three owners and requires two confirmations:

| Confirmations | Expected result |
|---|---|
| 0 | `false` |
| 1 | `false` |
| 2 | `true` |
| 3 | `true` |

I expected the function to check the confirmation status without changing contract state.

---

## What Actually Happened

I added this function to `MultiSig.sol`:

```solidity
function isConfirmed(uint256 transactionId) public view returns (bool) {
    uint256 count = getConfirmationsCount(transactionId);
    return count >= required;
}
```

Then I ran:

```bash
npx hardhat test
```

Hardhat output:

```text
MultiSig
  Confirmed Tests
    ✔ should return true if the required threshold is met for a transaction
    ✔ should return false if the required threshold is not met for a transaction

2 passing (3s)
```

Both tests passed.

The first test submitted a transaction and added another owner's confirmation, reaching the threshold of two.

The second test submitted a transaction with only one confirmation, which was below the required threshold.

---

## What Confused Me

At first, when asked which helper function counts confirmations, I answered:

```solidity
confirmations
```

But I was confusing the mapping with the helper function.

I learned the difference:

```solidity
confirmations[transactionId][owner]
```

This mapping tells me whether a specific address has confirmed a specific transaction.

```solidity
getConfirmationsCount(transactionId)
```

This function counts the confirmations recorded for owners in the array.

I also needed to think about whether to use `==` or `>=`.

I correctly identified that `>=` is necessary because having more approvals than required should still count as confirmed.

---

## What I Think I Understand Now

### 1. The `isConfirmed()` function

```solidity
function isConfirmed(uint256 transactionId) public view returns (bool)
```

Breaking it down:

- `isConfirmed` — function name.
- `uint256 transactionId` — identifies the transaction being checked.
- `public` — callable from inside and outside the contract.
- `view` — reads contract state without modifying it.
- `returns (bool)` — returns either `true` or `false`.

### 2. Reusing the helper function

```solidity
uint256 count = getConfirmationsCount(transactionId);
```

This calls the function we built earlier.

It gets the number of owner confirmations for the transaction and stores the result in `count`.

Example:

```text
Transaction ID = 0

Alice confirmed   → true
Bob confirmed     → true
Charlie confirmed → false

getConfirmationsCount(0) → 2

count = 2
```

### 3. Comparing against the required threshold

```solidity
return count >= required;
```

This means:

> Return true if the number of confirmations is greater than or equal to the required number.

Example:

```text
count = 3
required = 2

3 >= 2 → true
```

The expression itself produces a boolean, so I do not need to write a separate `if/else` statement.

### 4. The complete flow

```text
isConfirmed(transactionId)
            ↓
getConfirmationsCount(transactionId)
            ↓
Count confirmations from owners
            ↓
Compare count >= required
            ↓
Return true or false
```

---

## Security Thoughts

### 1. Confirmation threshold

The wallet should not execute a payment until the required number of owners has approved it.

The `isConfirmed()` function helps determine whether that condition has been satisfied.

However, **this function only checks the condition**.

It does not automatically prevent execution.

The future execution function must enforce the check before transferring ETH.

**Auditor question:**

> Can someone execute a payment without meeting the required confirmation threshold?

### 2. Duplicate owner addresses

I noticed an important issue from earlier lessons.

Our constructor currently does not prevent duplicate addresses in the owners array.

For example:

```text
owners = [Alice, Alice, Bob]
required = 2
```

If Alice confirms a transaction once, the mapping stores:

```solidity
confirmations[transactionId][Alice] = true;
```

But `getConfirmationsCount()` loops through the owners array.

Since Alice appears twice, the function can count her confirmation twice.

```text
owners[0] = Alice → count + 1
owners[1] = Alice → count + 1
owners[2] = Bob   → no confirmation

Final count = 2
```

Now `isConfirmed()` could return `true` even though only one unique owner approved the transaction.

This is a potential authorization vulnerability if duplicate owners are allowed during deployment.

### 3. Invalid transaction IDs

The current `isConfirmed()` function does not explicitly verify that the transaction ID exists.

It only asks how many confirmations are recorded for that ID.

This is another validation issue to investigate when building transaction execution.

### 4. Gas considerations

`getConfirmationsCount()` loops through the entire `owners` array.

The more owners there are, the more work the contract performs.

Because `isConfirmed()` calls this helper, its execution cost also depends on the number of owners.

This could become relevant when the check runs inside a state-changing execution transaction.

---

## What I Need to Remember Later

```solidity
function isConfirmed(uint256 transactionId) public view returns (bool) {
    uint256 count = getConfirmationsCount(transactionId);
    return count >= required;
}
```

- `getConfirmationsCount()` → counts owner confirmations.
- `required` → minimum number of confirmations needed.
- `>=` → greater than or equal to.
- `returns (bool)` → returns `true` or `false`.
- `view` → does not modify contract state.
- `isConfirmed()` → checks approval status, not payment execution.

**Main memory trick:**

```text
COUNT APPROVALS
      ↓
COMPARE WITH REQUIRED
      ↓
RETURN TRUE OR FALSE
```

---

## Questions I Still Have

1. How do we use `isConfirmed()` inside the transaction execution function?
2. How do we reject duplicate owner addresses?
3. Should `isConfirmed()` revert for nonexistent transaction IDs?
4. How can we prevent the same transaction from executing twice?
5. Could the owner-counting loop become too expensive for a large wallet?

---

## Git Commit

```bash
git add .
git commit -m "learn multisig confirmation threshold checks"
```

---

## My Main Takeaway

I learned how to reuse an existing helper function to determine whether a Multi-Sig transaction has enough approvals.

I also understand why we use `>=` instead of `==`.

The most important security lesson is that **checking whether a transaction is approved is not the same as enforcing that approval before execution**.

As an auditor, I need to verify that the execution logic actually uses the confirmation threshold correctly.
