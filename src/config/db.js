const mongoose = require('mongoose');

let connection = null;

async function connectToDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!connection) {
    connection = mongoose
      .connect(process.env.MONGO_URI)
      .then(() => console.log('Connected to MongoDB'))
      .catch((error) => {
        connection = null;
        console.log('Error connecting to MongoDB:', error);
      });
  }
  await connection;
}

module.exports = connectToDB;