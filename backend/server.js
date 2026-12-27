require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n🚀 Streamlytics AI Backend berjalan di port ${PORT}`);
  console.log(`   Mode      : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   ML Service: ${process.env.ML_SERVICE_URL || 'http://localhost:8000'}`);
  console.log(`   Docs      : http://localhost:${PORT}/api\n`);
});

