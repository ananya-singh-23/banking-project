require('dotenv').config();

const app = require('./src/app');
const connectToDB = require('./src/config/db');

connectToDB();

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
  });
}

module.exports = app;