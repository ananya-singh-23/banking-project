const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');




const userSchema = mongoose.Schema({
   email: {
    type: String,
    required:[true,"Email is required"],
    unique: [true,"Email already exists"],
    trim: true,
    lowercase: true,
    match: [/\S+@\S+\.\S+/, 'Please use a valid email address']
  },
   Name: {
    type: String,
    required: [true, "Name is required"]
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters long"],
    select: false // Exclude password from query results by default
  },
  systemuser: {
    type: Boolean,
    default: false,
    immutable: true,// Prevent updates to this field after creation
    select: false // Exclude systemuser from query results by default
  }
},{
    timestamps: true
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return
  }
  const hash = await bcrypt.hash(this.password, 10);
  this.password = hash;
});

userSchema.methods.comparePassword = async function(password) {
    return await bcrypt.compare(password, this.password);
}

const userModel = mongoose.model('User', userSchema);
module.exports = userModel;
 