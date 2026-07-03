import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ai-cart';

async function dropIndex() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to DB');
    
    // Drop the mobileNumber index if it exists
    await mongoose.connection.collection('users').dropIndex('mobileNumber_1');
    console.log('Successfully dropped mobileNumber_1 index');
  } catch (error: any) {
    if (error.codeName === 'IndexNotFound') {
      console.log('Index mobileNumber_1 does not exist, nothing to drop.');
    } else {
      console.error('Error dropping index:', error.message);
    }
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from DB');
  }
}

dropIndex();
