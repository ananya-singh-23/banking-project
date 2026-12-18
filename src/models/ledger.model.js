const mongoose = require('mongoose');

const ledgerSchema = new mongoose.Schema({

    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true, "Account is required"],
        index: true,
        immutable: true
    },
    amount: {
        type: Number,
        required: [true, "Amount is required"],
        immutable: true
    },
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'transaction',
        required: [true, "Transaction is required"],
        index: true,
        immutable: true
    },
    type: {
        type: String,
        enum: {values: ['credit', 'debit'], message: 'Invalid ledger type'},
        required: [true, "Ledger type is required"],
        immutable: true}

})

function preventLedgerModification(next) {
    throw new Error('Ledger entries cannot be modified or deleted');
}
ledgerSchema.pre('findOneAndUpdate', preventLedgerModification);
ledgerSchema.pre('findOneAndDelete', preventLedgerModification);
ledgerSchema.pre('updateOne', preventLedgerModification);
ledgerSchema.pre('deleteOne', preventLedgerModification);
ledgerSchema.pre('updateMany', preventLedgerModification);
ledgerSchema.pre('deleteMany', preventLedgerModification);
ledgerSchema.pre("findOneAndReplace", preventLedgerModification);

const ledgerModel = mongoose.model('ledger', ledgerSchema);
module.exports = ledgerModel;