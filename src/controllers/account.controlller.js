const accountmodel=require("../models/account.model")



async function createAccountcontroller(req,res){
    const user=req.user;
    const account=new accountmodel({user:user._id})
    await account.save()
    res.status(201).json({message:"account created successfully",account})
}

async function getAllAccountsController(req, res) {
    const user = req.user;
    const accounts = await accountmodel.find({ user: user._id });
    res.status(200).json({ message: "Accounts retrieved successfully", accounts });
}

async function getAccountBalanceController(req, res) {
    const user = req.user;
    const accountId = req.params.id;

    const account = await accountmodel.findOne({ _id: accountId, user: user._id });

    if (!account) {
        return res.status(404).json({ message: "Account not found" });
    }
    const balance = await account.getBalance(); // Assuming you have a method to calculate the balance
    res.status(200).json({ message: "Account balance retrieved successfully", balance });
}

module.exports={createAccountcontroller, getAllAccountsController, getAccountBalanceController}