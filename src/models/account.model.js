const mongoose = require('mongoose');
const accountSchema = new mongoose.Schema({
    user:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    accountNumber: {
        type: String,
        unique: true
    },
    currency:{
        type: String,
        default: 'INR'
    },
  status: {
    enum: ['active', 'inactive','closed'],
    message: '{VALUE} is not supported',
}},{
    timestamps: true
}
);

const accountModel = mongoose.model("account",accountSchema)
module.exports = accountModel