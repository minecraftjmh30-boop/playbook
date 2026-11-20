const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the URI from the environment.
 * Logs only the connection host (never the full URI).
 * @returns {Promise<mongoose.Connection>} The active connection.
 */
function connect() {
    mongoose.set('sanitizeFilter', true);
    mongoose.set('strictQuery', true);

    const uri = process.env.MONGODB_URI;
    return mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000
    }).then((mongoose) => {
        const host = mongoose.connection.host;
        console.log(`Connected to MongoDB at ${host}`);
        return mongoose.connection;
    });
}

/**
 * Disconnect from MongoDB. Used by scripts (seed, checkDb) to exit cleanly.
 * @returns {Promise<void>}
 */
function disconnect() {
    return mongoose.disconnect();
}

module.exports = { connect, disconnect };
