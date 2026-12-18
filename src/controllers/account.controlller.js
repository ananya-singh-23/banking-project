const accountmodel=require("../models/account.model")



async function createAccountcontroller(req,res){
    const user=req.user;
    const account=new accountmodel({user:user._id})
    await account.save()
    res.status(201).json({message:"account created successfully",account})
}

module.exports={createAccountcontroller}