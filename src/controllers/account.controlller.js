const accountmodel=require("../models/account.model")
const ledgerModel=require("../models/ledger.model")
const transactionModel=require("../models/transaction.model")



async function createAccountcontroller(req,res){
    const user=req.user;
    const account=new accountmodel({user:user._id})
    await account.save()
    res.status(201).json({message:"account created successfully",account})
}

async function getAllAccountsController(req, res) {
    const user = req.user;
    const accounts = await accountmodel.find({ user: user._id, status: { $ne: 'closed' } });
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

async function getAllAccountsForSystemController(req, res) {
    const accounts = await accountmodel.find({ status: { $ne: 'closed' } }).populate('user', 'Name email');
    const accountsWithBalances = await Promise.all(accounts.map(async (account) => ({
        ...account.toObject(),
        balance: await account.getBalance()
    })));
    res.status(200).json({ message: "All accounts retrieved successfully", accounts: accountsWithBalances });
}

async function hardDeleteAccount(account, res) {
    const balance = await account.getBalance();
    if (Number(balance) !== 0) {
        return res.status(400).json({ message: "Account balance must be zero before deletion" });
    }

    const [ledgerEntry, transaction] = await Promise.all([
        ledgerModel.findOne({ account: account._id }).select('_id').lean(),
        transactionModel.findOne({ $or: [{ fromAccount: account._id }, { toAccount: account._id }] }).select('_id').lean()
    ]);

    if (ledgerEntry || transaction) {
        return res.status(409).json({
            message: "Account cannot be physically deleted because it has financial history"
        });
    }

    await accountmodel.deleteOne({ _id: account._id });
    return res.status(200).json({ message: "Account deleted permanently from the database", account });
}

async function deleteAccountController(req, res) {
    const account = await accountmodel.findOne({ _id: req.params.id, user: req.user._id });
    if (!account) {
        return res.status(404).json({ message: "Account not found" });
    }
    return hardDeleteAccount(account, res);
}

async function deleteAccountForSystemController(req, res) {
    const account = await accountmodel.findById(req.params.id);
    if (!account) {
        return res.status(404).json({ message: "Account not found" });
    }
    return hardDeleteAccount(account, res);
}

module.exports={createAccountcontroller, getAllAccountsController, getAccountBalanceController, getAllAccountsForSystemController, deleteAccountController, deleteAccountForSystemController}