const e = require('express');
const mongoose = require('mongoose');


const transactionSchema = new mongoose.Schema({
    fromAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true,"From account is required"],
        index: true
    },
    toAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true," to account is required"], 
        index: true
    },
    status:{
        type:String,
        enum:{
            values:['pending','completed','failed','reversed'],
            message:'Invalid transaction status'
        },
        default:'pending'
    },
    amount:{
        type:Number,
        required:[true,"Amount is required"],
        min:[1,"Amount must be greater than 0"]
    },
    idempotencyKey:{
        type:String,
        unique:true,
        required:[true,"Idempotency key is required"],
        index:true
    }
}, {
    timestamps:true
});

const transactionModel = mongoose.model('transaction', transactionSchema);
module.exports = transactionModel;