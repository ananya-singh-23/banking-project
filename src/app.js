const express= require('express');
const authrouter= require('./routes/auth.routes');
const cookieParser= require('cookie-parser');
const app= express();


// Middleware to parse JSON request bodies
app.use(express.json());
app.use(cookieParser());


app.use("/api/auth",authrouter);
module.exports= app;