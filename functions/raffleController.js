const admin = require('firebase-admin');

/**
 * Genera un código aleatorio único de 6 dígitos numéricos
 */
function generateRaffleCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Genera un código de participante aleatorio
 */
function generateParticipantCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

/**
 * Unirse a una rifa usando el código de 6 dígitos
 * POST /raffles/join
 * Body: { raffleCode: string, walletAddress: string }
 */
async function joinRaffle(req, res) {
  try {
    const { raffleCode, walletAddress } = req.body;

    // Validar datos
    if (!raffleCode || !walletAddress) {
      return res.status(400).json({ 
        error: 'Faltan datos requeridos: raffleCode, walletAddress' 
      });
    }

    const db = admin.firestore();
    
    // Buscar la rifa por código
    const raffleQuery = await db.collection('raffles')
      .where('raffleCode', '==', raffleCode)
      .where('status', '==', 'active')
      .limit(1)
      .get();

    if (raffleQuery.empty) {
      return res.status(404).json({ 
        error: 'Código de rifa inválido o rifa no activa' 
      });
    }

    const raffleDoc = raffleQuery.docs[0];
    const raffleRef = raffleDoc.ref;

    // Usar una transacción para evitar condiciones de carrera
    const result = await db.runTransaction(async (transaction) => {
      const raffleSnapshot = await transaction.get(raffleRef);
      const raffleData = raffleSnapshot.data();
      
      const currentParticipants = raffleData.participants || 0;
      const maxParticipants = raffleData.maxParticipants;

      // Verificar si hay espacio
      if (currentParticipants >= maxParticipants) {
        throw new Error('La rifa está llena');
      }

      // Verificar si la wallet ya está en la rifa
      const participantsList = raffleData.participantsList || {};
      const alreadyJoined = Object.values(participantsList).find(
        p => p.walletAddress.toLowerCase() === walletAddress.toLowerCase()
      );

      if (alreadyJoined) {
        throw new Error('Esta wallet ya está participando en esta rifa');
      }

      // Generar código único de participante
      const participantCode = generateParticipantCode();

      // Actualizar rifa: incrementar contador y guardar participante
      transaction.update(raffleRef, {
        participants: admin.firestore.FieldValue.increment(1),
        [`participantsList.${participantCode}`]: {
          walletAddress: walletAddress.toLowerCase(),
          joinedAt: admin.firestore.FieldValue.serverTimestamp()
        }
      });

      return { 
        participantCode, 
        currentParticipants: currentParticipants + 1,
        raffleId: raffleSnapshot.id,
        ticketPrice: raffleData.ticketPrice,
        maxParticipants: raffleData.maxParticipants
      };
    });

    res.json({
      success: true,
      participantCode: result.participantCode,
      raffleId: result.raffleId,
      currentParticipants: result.currentParticipants,
      maxParticipants: result.maxParticipants,
      ticketPrice: result.ticketPrice,
      message: 'Te has unido a la rifa exitosamente'
    });

  } catch (error) {
    console.error('Error al unirse a la rifa:', error);
    res.status(400).json({ 
      error: error.message || 'Error al unirse a la rifa' 
    });
  }
}

/**
 * Verificar código de rifa
 * GET /raffles/verify/:raffleCode
 */
async function verifyRaffleCode(req, res) {
  try {
    const { raffleCode } = req.params;

    const db = admin.firestore();
    
    // Buscar la rifa por código
    const raffleQuery = await db.collection('raffles')
      .where('raffleCode', '==', raffleCode)
      .limit(1)
      .get();

    if (raffleQuery.empty) {
      return res.status(404).json({ 
        success: false,
        error: 'Código de rifa no encontrado' 
      });
    }

    const raffleDoc = raffleQuery.docs[0];
    const data = raffleDoc.data();

    // Verificar si hay espacios disponibles
    const spotsAvailable = data.maxParticipants - (data.participants || 0);
    const canJoin = data.status === 'active' && spotsAvailable > 0;

    res.json({
      success: true,
      valid: true,
      canJoin,
      raffle: {
        id: raffleDoc.id,
        raffleCode: data.raffleCode,
        ticketPrice: data.ticketPrice,
        initialPrize: data.initialPrize,
        maxParticipants: data.maxParticipants,
        currentParticipants: data.participants || 0,
        spotsAvailable,
        duration: data.duration,
        status: data.status,
        createdAt: data.createdAt
      }
    });

  } catch (error) {
    console.error('Error al verificar código:', error);
    res.status(500).json({ 
      success: false,
      error: 'Error al verificar el código' 
    });
  }
}

/**
 * Crear una nueva rifa
 * POST /raffles/create
 * Body: { ticketPrice: number, initialPrize: number, maxParticipants: number, duration: number }
 */
async function createRaffle(req, res) {
  try {
    const { ticketPrice, initialPrize, maxParticipants, duration } = req.body;

    // Validar datos requeridos
    if (!ticketPrice || !initialPrize || !maxParticipants || !duration) {
      return res.status(400).json({ 
        error: 'Faltan datos requeridos: ticketPrice, initialPrize, maxParticipants, duration' 
      });
    }

    // Validar que maxParticipants sea mínimo 2
    if (maxParticipants < 2) {
      return res.status(400).json({ 
        error: 'El número mínimo de participantes es 2' 
      });
    }

    // Generar código único de 6 dígitos para la rifa
    const raffleCode = generateRaffleCode();

    const db = admin.firestore();
    
    // Verificar que el código no exista (muy poco probable pero por seguridad)
    const existingRaffle = await db.collection('raffles')
      .where('raffleCode', '==', raffleCode)
      .limit(1)
      .get();

    if (!existingRaffle.empty) {
      // Si existe, generar otro código
      return createRaffle(req, res);
    }

    const raffleRef = await db.collection('raffles').add({
      raffleCode,
      ticketPrice: parseFloat(ticketPrice),
      initialPrize: parseFloat(initialPrize),
      maxParticipants: parseInt(maxParticipants),
      duration: parseInt(duration),
      participants: 0,
      participantsList: {},
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      status: 'active',
      endTime: admin.firestore.Timestamp.fromMillis(Date.now() + (duration * 1000))
    });

    res.json({
      success: true,
      raffleId: raffleRef.id,
      raffleCode: raffleCode,
      message: 'Rifa creada exitosamente'
    });

  } catch (error) {
    console.error('Error al crear rifa:', error);
    res.status(500).json({ 
      error: 'Error al crear la rifa' 
    });
  }
}

/**
 * Obtener tiempo restante de una rifa
 * GET /raffles/time/:raffleCode
 */
async function getRaffleTimeRemaining(req, res) {
  try {
    const { raffleCode } = req.params;

    const db = admin.firestore();
    
    // Buscar la rifa por código
    const raffleQuery = await db.collection('raffles')
      .where('raffleCode', '==', raffleCode)
      .limit(1)
      .get();

    if (raffleQuery.empty) {
      return res.status(404).json({ 
        error: 'Código de rifa no encontrado' 
      });
    }

    const raffleDoc = raffleQuery.docs[0];
    const data = raffleDoc.data();

    // Obtener tiempo actual
    const now = Date.now();
    const endTime = data.endTime.toMillis();
    const startTime = data.createdAt.toMillis();

    // Calcular tiempo restante en milisegundos
    const timeRemainingMs = endTime - now;

    if (timeRemainingMs <= 0) {
      // La rifa ya terminó
      return res.json({
        success: true,
        raffleCode: data.raffleCode,
        status: 'finished',
        timeRemaining: {
          hours: 0,
          minutes: 0,
          seconds: 0,
          totalSeconds: 0
        },
        message: 'La rifa ha finalizado'
      });
    }

    // Convertir a horas, minutos y segundos
    const totalSeconds = Math.floor(timeRemainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    res.json({
      success: true,
      raffleCode: data.raffleCode,
      status: data.status,
      timeRemaining: {
        hours,
        minutes,
        seconds,
        totalSeconds
      },
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      currentParticipants: data.participants || 0,
      maxParticipants: data.maxParticipants
    });

  } catch (error) {
    console.error('Error al obtener tiempo restante:', error);
    res.status(500).json({ 
      error: 'Error al obtener el tiempo restante' 
    });
  }
}

/**
 * Obtener información de una rifa
 * GET /raffles/:raffleId
 */
async function getRaffle(req, res) {
  try {
    const { raffleId } = req.params;
    const db = admin.firestore();
    
    const raffleDoc = await db.collection('raffles').doc(raffleId).get();

    if (!raffleDoc.exists) {
      return res.status(404).json({ error: 'Rifa no encontrada' });
    }

    const data = raffleDoc.data();
    
    res.json({
      success: true,
      raffle: {
        id: raffleDoc.id,
        name: data.name,
        prize: data.prize,
        maxParticipants: data.maxParticipants,
        participants: data.participants,
        status: data.status,
        createdAt: data.createdAt
      }
    });

  } catch (error) {
    console.error('Error al obtener rifa:', error);
    res.status(500).json({ error: 'Error al obtener la rifa' });
  }
}

module.exports = {
  joinRaffle,
  createRaffle,
  getRaffle,
  verifyRaffleCode,
  getRaffleTimeRemaining,
  generateRaffleCode,
  generateParticipantCode
};
