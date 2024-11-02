"use strict";

const mongoose = require('mongoose');

/**
 * Create a Mongoose Schema for SchemaInfo.
 */
const schemaInfo = new mongoose.Schema({
    version: { type: String, required: true }, // Version is now required for consistency
    load_date_time: { type: Date, default: Date.now } // Timestamp for schema load time
});

/**
 * Create a Mongoose Model.
 */
const SchemaInfo = mongoose.model('SchemaInfo', schemaInfo);

/**
 * Make this available to our application.
 */
module.exports = SchemaInfo;
