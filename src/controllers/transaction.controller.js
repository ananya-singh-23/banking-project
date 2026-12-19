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
        _id: fromAccount,
        user: req.user._id
     });
     const touserAccount = await accountModel.findById(toAccount);


     console.log("fromuserAccount:", fromuserAccount);
     console.log("touserAccount:", touserAccount);
     console.log("req.user._id:", req.user._id);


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
    if (fromuserAccount._id.equals(touserAccount._id)) {
        return res.status(400).json({ message: "Cannot transfer to the same account", status: "failed" });
    }
    if (amount <= 0) {
        return res.status(400).json({ message: "Amount must be greater than 0", status: "failed" });
    }

    /**
     * step 4: derive sender balance from ledger
     */
    const senderBalance = await fromuserAccount.getBalance();

    if (senderBalance < amount) {
        return res.status(400).json({ message: `Insufficient balance, current balance is ${senderBalance}`, status: "failed" });
    }

    const session = await mongoose.startSession();
    let transaction;
    try {
        /**
         * step 5: create transaction document with status 'pending'.
         */
        session.startTransaction();

        [transaction] = await transactionModel.create([{
            fromAccount: fromuserAccount._id,
            toAccount: touserAccount._id,
            amount: amount,
            idempotencyKey: idempotencyKey,
            status: 'pending'
        }], { session });

        await ledgerModel.create([{
            account: fromuserAccount._id,
            type: 'debit',
            amount: amount,
            transaction: transaction._id
        }], { session });

        await ledgerModel.create([{
            account: touserAccount._id,
            type: 'credit',
            amount: amount,
            transaction: transaction._id
        }], { session });

        transaction.status = 'completed';
        await transaction.save({ session });
        await session.commitTransaction();
    } catch (error) {
        await session.abortTransaction();
        console.error(error);
        return res.status(500).json({ message: "Internal server error", status: "failed" });
    } finally {
        session.endSession();
    }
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

async function createInitialFundsTransaction(req, res) {
    const { toAccount, amount, idempotencyKey } = req.body;

    if (!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: "Missing required fields", status: "failed" });
    }

    // Implementation for creating initial funds transaction
    const touserAccount = await accountModel.findById(toAccount);
    if (!touserAccount) {
        return res.status(404).json({ message: "Account not found", status: "failed" });
    }
    if (amount <= 0) {
        return res.status(400).json({ message: "Amount must be greater than 0", status: "failed" });
    }
    //assuming the system user has sufficient funds to credit the user's account
    const fromuserAccount = await accountModel.findOne({ systemuser: true,
        user: req.user._id });
    
    if (!fromuserAccount) {
        return res.status(404).json({ message: "System account not found", status: "failed" });
    }

    const session = await mongoose.startSession();
    session.startTransaction(); 
    try{
    const [transaction] = await transactionModel.create([{
        fromAccount: fromuserAccount._id,
        toAccount: touserAccount._id,
        amount: amount,
        idempotencyKey: idempotencyKey,
        status: 'pending'
    }], { session });

     await ledgerModel.create([{
        account: fromuserAccount._id,
        type: 'debit',
        amount: amount,
        transaction: transaction._id
    }], { session });

    await ledgerModel.create([{
        account: touserAccount._id,
        type: 'credit',
        amount: amount,
        transaction: transaction._id
    }], { session });

    transaction.status = 'completed';
    await transaction.save({ session });
    await session.commitTransaction();
    
    return res.status(201).json({
        message: "Initial funds transaction completed successfully",
        status: "success",
        transaction: transaction
    });
     }
    catch(error){
        await session.abortTransaction();
        console.error(error);
        return res.status(500).json({ message: "Internal server error", status: "failed" });
    }
    finally {
        session.endSession();
    }
}   
module.exports = { createTransaction, createInitialFundsTransaction };