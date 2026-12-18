const transactionModel = require('../models/transaction.model');
const ledgerModel = require('../models/ledger.model');
const emailService = require('../services/email.services');
const accountModel = require('../models/account.model');
const mongoose = require('mongoose');
/**
 * Controller function to create a new transaction
 * the 10 steps of creating a transaction are as follows:
 * 1. Validate request 
 * 2.validate idempotency key 
 * 3.check account status 
 * 4.derive sender balance from ledger
 * 5.create transaction document with status 'pending'.
 * 6.create DEBIT ledger entry
 * 7.create CREDIT ledger entry
 * 8.update transaction status to 'completed'.
 * 9.commit MongoDB transaction to ensure that all changes are saved to the database.
 * 10.send email notification to both the sender and receiver of the transaction.
 */



/**
 * step 1: Validate request
 */
async function createTransaction(req, res) {

    const{fromAccount, toAccount, amount, idempotencyKey} = req.body;
    if(!fromAccount || !toAccount || !amount || !idempotencyKey){
        return res.status(400).json({message:"Missing required fields", status:"failed"});
    }

    const fromuserAccount = await accountModel.findOne({ 
        id: fromAccount
     });
     const touserAccount = await accountModel.findOne({
        id: toAccount
     });

     if (!fromuserAccount || !touserAccount) {
        return res.status(404).json({ message: "One or both accounts not found", status: "failed" });
    }

    /**
     * step 2: validate idempotency key
     */

    const existingTransaction = await transactionModel.findOne({ idempotencyKey: idempotencyKey });
    if (existingTransaction) {
        if (existingTransaction.status === 'completed') {
            return res.status(200).json({ message: "Transaction already processed", status: "success", transaction: existingTransaction });
        } else if (existingTransaction.status === 'pending') {
            return res.status(200).json({ message: "Transaction is still pending", status: "pending", transaction: existingTransaction });
        } else if (existingTransaction.status === 'failed') {
            return res.status(500).json({ message: "Transaction has failed", status: "failed", transaction: existingTransaction });
        } else if (existingTransaction.status === 'reversed') {
            return res.status(200).json({ message: "Transaction has been reversed", status: "reversed", transaction: existingTransaction });
        }
    }


    /**
     * step 3: check account status
     */
    if (fromuserAccount.status !== 'active' || touserAccount.status !== 'active') {
        return res.status(400).json({ message: "One or both accounts are not active", status: "failed" });
    }


    /**
     * step 4: derive sender balance from ledger
     */
    const senderBalance = await fromuserAccount.getBalance();

    if (senderBalance < amount) {
        return res.status(400).json({ message: `Insufficient balance, current balance is ${senderBalance}`, status: "failed" });
    }


    /**
     * step 5: create transaction document with status 'pending'.
     */
    const session = await mongoose.startSession();
    session.startTransaction();

    const transaction = await transactionModel.create({
        fromAccount: fromuserAccount._id,
        toAccount: touserAccount._id,
        amount: amount,
        idempotencyKey: idempotencyKey,
        status: 'pending'
    }, { session });

    const debitLedgerEntry = await ledgerModel.create({
        account: fromuserAccount._id,
        type: 'debit',
        amount: amount,
        transaction: transaction._id
    }, { session });

    const creditLedgerEntry = await ledgerModel.create({
        account: touserAccount._id,
        type: 'credit',
        amount: amount,
        transaction: transaction._id
    }, { session });

    transaction.status = 'completed';
    await transaction.save({ session });
    await session.commitTransaction();
    session.endSession();

    /**
     * step 10: send email notification to both the sender and receiver of the transaction.
     */
    await emailService.sendTransactionEmail(req.user.email, req.user.Name, amount, fromuserAccount._id, amount, touserAccount._id);

    return res.status(201).json({
        message: "Transaction completed successfully",
        status: "success",
        transaction: transaction
    });
}

module.exports = { createTransaction };