// src/routes/index.js
const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const petRoutes = require('./pet.routes');
const meddocRoutes = require('./meddoc.routes');


const providerRoutes = require('./provider.routes'); // new

const messageRoutes = require('./message.routes');
const serviceRequestRoutes = require('./serviceRequest.routes');
const feedbackRoutes = require('./feedback.routes');

// Activity
const activityRoutes = require('./activity.routes');

const mustBeRouter = (m, name) => {
  if (typeof m !== 'function') {
    const detail = m && typeof m === 'object' ? Object.keys(m) : String(m);
    throw new Error(`${name} is not a Router (got ${typeof m}: ${detail})`);
  }
  return m;
};

// Auth
router.use('/auth',        mustBeRouter(authRoutes, 'authRoutes'));


// Core resources
router.use('/users',        mustBeRouter(userRoutes, 'userRoutes'));
router.use('/pets',         mustBeRouter(petRoutes, 'petRoutes'));
router.use('/medical-docs', mustBeRouter(meddocRoutes, 'meddocRoutes'));

// Providers
router.use('/providers', mustBeRouter(providerRoutes, 'providerRoutes')); // mounted here

// Messaging
router.use('/messages', mustBeRouter(messageRoutes, 'messageRoutes'));

// Community marketplace
router.use('/service-requests', mustBeRouter(serviceRequestRoutes, 'serviceRequestRoutes'));
router.use('/feedback', mustBeRouter(feedbackRoutes, 'feedbackRoutes'));

// Activity
router.use('/activity', mustBeRouter(activityRoutes, 'activityRoutes'));

console.log('Routes mounted at /api: auth, users, pets, medical-docs, sitters, walkers, auth-sitter, auth-walker, messages, service-requests, feedback, activity');

module.exports = router;
