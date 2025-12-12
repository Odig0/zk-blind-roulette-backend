const functions = require('firebase-functions');
const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const { joinRaffle, createRaffle, getRaffle, verifyRaffleCode, getRaffleTimeRemaining } = require('./raffleController');

// Inicializar Firebase Admin
admin.initializeApp();
const db = admin.firestore();

// Crear app de Express
const app = express();

// Configurar CORS
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'https://zk-blind-roulette.vercel.app',
      /\.vercel\.app$/,  // Permite cualquier dominio de Vercel
      /^https:\/\/zk-blind-roulette.*\.vercel\.app$/
    ];
    
    // Permitir requests sin origin (como Postman, curl, etc)
    if (!origin) return callback(null, true);
    
    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed instanceof RegExp) {
        return allowed.test(origin);
      }
      return allowed === origin;
    });
    
    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());

// Rutas
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API funcionando correctamente' });
});

// Rutas de Rifas
app.post('/raffles/create', createRaffle);
app.post('/raffles/join', joinRaffle);
app.get('/raffles/verify/:raffleCode', verifyRaffleCode);
app.get('/raffles/time/:raffleCode', getRaffleTimeRemaining);
app.get('/raffles/:raffleId', getRaffle);

// Exportar como Cloud Function
exports.api = functions.https.onRequest(app);
