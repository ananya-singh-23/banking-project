require('dotenv').config();

const app = require('../src/app');
const connectToDB = require('../src/config/db');

connectToDB();

module.exports = app;
