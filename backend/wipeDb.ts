import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ai-cart';

async function wipeDatabase() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to DB');
    
    await mongoose.connection.collection('users').deleteMany({});
    console.log('Users wiped');
    
    await mongoose.connection.collection('products').deleteMany({});
    console.log('Products wiped');
    
    await mongoose.connection.collection('orders').deleteMany({});
    console.log('Orders wiped');
    
    console.log('Database successfully wiped.');
  } catch (error: any) {
    console.error('Error wiping db:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from DB');
  }
}

wipeDatabase();
