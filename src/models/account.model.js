const mongoose = require('mongoose');
const ledgerModel = require('./ledger.model');
const accountSchema = new mongoose.Schema({
    user:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    currency:{
        type: String,
        default: 'INR'
    },
  status: {
    type: String,
    enum: {
        values: ['active', 'inactive', 'closed'],
        message: 'Invalid account status'
    },
    default: 'active'
},
systemuser: {
    type: Boolean,
    default: false
}
},{
    timestamps: true
}
);
accountSchema.index({user:1,
    status:1
})  //compound index


accountSchema.methods.getBalance = async function() {
    const balanceData = await ledgerModel.aggregate([
        {
            $match: {
                account: this._id
            }
        },
        {
            $group: {
                _id: null,
                totaldebit: { $sum: { $cond: [{ $eq: ["$type", "debit"] }, "$amount", 0] } },
                totalcredit: { $sum: { $cond: [{ $eq: ["$type", "credit"] }, "$amount", 0] } }
            }
        },
        {
            $project: {
                _id: 0,
                balance: { $subtract: ["$totalcredit", "$totaldebit"] }
            }
        }
    ]);
    if (balanceData.length === 0) {
        return 0;
    }
    return balanceData.length ? balanceData[0].balance : 0;
}
    

const accountModel = mongoose.model("account",accountSchema)
module.exports = accountModel