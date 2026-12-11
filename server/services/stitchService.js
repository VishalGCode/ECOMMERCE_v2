/**
 * MongoDB Stitch / Realm Web Service
 * Provides real-time data synchronization and serverless functions
 */

class StitchService {
  constructor() {
    this.app = null;
    this.isConnected = false;
  }

  async initialize() {
    try {
      // In production, initialize Realm Web SDK
      // For now, we simulate the Stitch service
      if (process.env.MONGODB_STITCH_APP_ID && process.env.MONGODB_STITCH_APP_ID !== 'your_stitch_app_id') {
        const Realm = require('realm-web');
        this.app = new Realm.App({ id: process.env.MONGODB_STITCH_APP_ID });
        console.log('✅ MongoDB Stitch/Realm connected');
        this.isConnected = true;
      } else {
        console.log('ℹ️  MongoDB Stitch not configured - running without real-time sync');
        this.isConnected = false;
      }
    } catch (error) {
      console.error('⚠️  Stitch initialization failed:', error.message);
      this.isConnected = false;
    }
  }

  // Watch for changes on a collection (real-time)
  async watchCollection(collectionName, callback) {
    if (!this.isConnected || !this.app) {
      console.log(`ℹ️  Stitch watch not available for ${collectionName}`);
      return null;
    }

    try {
      const user = this.app.currentUser || (await this.app.logIn(Realm.Credentials.apiKey(process.env.MONGODB_STITCH_API_KEY)));
      const mongo = user.mongoClient('mongodb-atlas');
      const collection = mongo.db('ecommerce').collection(collectionName);

      const changeStream = collection.watch();
      for await (const change of changeStream) {
        callback(change);
      }
    } catch (error) {
      console.error(`Stitch watch error for ${collectionName}:`, error.message);
    }
  }

  // Execute a Stitch function
  async callFunction(functionName, ...args) {
    if (!this.isConnected || !this.app) {
      console.log(`ℹ️  Stitch function ${functionName} not available`);
      return null;
    }

    try {
      const user = this.app.currentUser;
      return await user.callFunction(functionName, ...args);
    } catch (error) {
      console.error(`Stitch function error (${functionName}):`, error.message);
      return null;
    }
  }

  // Trigger inventory update notification
  async notifyInventoryChange(productId, newQuantity) {
    if (this.isConnected) {
      await this.callFunction('onInventoryChange', { productId, quantity: newQuantity });
    }
  }

  // Trigger order status update
  async notifyOrderStatusChange(orderId, newStatus) {
    if (this.isConnected) {
      await this.callFunction('onOrderStatusChange', { orderId, status: newStatus });
    }
  }
}

module.exports = new StitchService();
