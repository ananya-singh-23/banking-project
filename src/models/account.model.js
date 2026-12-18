const mongoose = require('mongoose');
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
}},{
    timestamps: true
}
);
accountSchema.index({user:1,
    status:1
})  //compound index


const accountModel = mongoose.model("account",accountSchema)
module.exports = accountModel