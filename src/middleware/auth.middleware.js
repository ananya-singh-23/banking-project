const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const blacklistmodel= require("../models/blacklist.model")

async function authMiddleware(req, res, next) {
        const token = req.headers.authorization?.split(" ")[1]|| req.cookies?.token;
        if (!token) {
            return res.status(401).json({ message: "Unauthorized access token is missing" });
        }

        try{
            const isblacklisted = await blacklistmodel.findOne({ token });
            if (isblacklisted) {
                return res.status(401).json({ message: "Unauthorized access token is invalid" });
            }
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await userModel.findById(decoded.id).select('+systemuser');
            if (!user) {
                return res.status(401).json({ message: "Unauthorized access user not found" });
            }
            req.user = user;
           next();
        }
        catch (error) {
            return res.status(401).json({ message: "Unauthorized access token is invalid" });
        }
}


async function systemAuthMiddleware(req, res, next) {
    const token = req.headers.authorization?.split(" ")[1] || req.cookies?.token;
    if (!token) {
        return res.status(401).json({ message: "Unauthorized access token is missing" });
    
}
    const isblacklisted= await blacklistmodel.findOne({token})
    
    if (isblacklisted){
        return res.status(401).json({
            message:"unauthorized access,token is invalid"
        })
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await userModel.findById(decoded.id).select('+systemuser');
        if (!user || !user.systemuser) {
            return res.status(401).json({ message: "Unauthorized access user is not a system user" });
        }
        req.user = user;
        return next();
    } catch (error) {
        return res.status(401).json({ message: "Unauthorized access token is invalid" });
    }
}

module.exports = {authMiddleware, systemAuthMiddleware}