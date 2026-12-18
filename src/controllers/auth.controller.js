const usermodel= require('../models/user.model');
const jwt= require('jsonwebtoken');
const emailService= require('../services/email.services');
/** 
* - userRegisterController
* - POST /api/auth/register
*/
async function userRegisterController(req,res){
    try{
    const {email,password,Name}= req.body;
    
    const isExists = await usermodel.findOne({email})

    if(isExists){
        return res.status(400).json({message:"Email already exists",
        status :"failed"
    })
   }

   const user = await usermodel.create({email,Name,password});
   const token = jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:"3d"});
   res.cookie("token",token)
   res.status(201).json({
    user:{id:user._id, email:user.email, Name:user.Name}, message:"User registered successfully", status:"success", token});

    await emailService.sendRegistertionEmail(user.email, user.Name);
}

catch(error){
    console.error(error);
    res.status(400).json({message:"Internal server error", status:"failed"});
}
}

/**
 * - userLoginController
 * - POST /api/auth/login
 */

async function userLoginController(req,res){
    try{
        const {email,password}= req.body;
        const user = await usermodel.findOne({email}).select("+password");
        if(!user){
            return res.status(400).json({message:"Invalid credentials", status:"failed"});
        }
        const isMatch = await user.comparePassword(password);
        if(!isMatch){
            return res.status(400).json({message:"Invalid credentials", status:"failed"});
        }
        const token = jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:"3d"});
        res.cookie("token",token)
        res.status(200).json({
            user:{id:user._id, email:user.email, Name:user.Name}, message:"User logged in successfully", status:"success", token});
    }
    catch(error){
        console.error(error);
        res.status(400).json({message:"Internal server error", status:"failed"});
    }
}
module.exports= {userRegisterController, userLoginController};