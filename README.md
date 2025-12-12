# Backend Ruleta - Firebase Functions

API para gestionar rifas con Firebase Functions y Express.

## 🌐 URL Base

```
https://us-central1-raffero-58001.cloudfunctions.net/api
```

---

## 📚 Endpoints

### 1. Health Check
Verifica que la API esté funcionando.

**Endpoint:**
```
GET /health a
```

**Respuesta:**
```json
{
  "status": "ok",
  "message": "API funcionando correctamente"
}
```

---

### 2. Crear Rifa
Crea una nueva rifa y genera un código único de 6 dígitos.

**Endpoint:**
```
POST /raffles/create
```

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "ticketPrice": 0.001,
  "initialPrize": 0.01,
  "maxParticipants": 4,
  "duration": 3600
}
```

**Parámetros:**
- `ticketPrice` (number, requerido): Precio del ticket en ETH
- `initialPrize` (number, requerido): Premio inicial en ETH
- `maxParticipants` (number, requerido): Número máximo de participantes (mínimo 2)
- `duration` (number, requerido): Duración en segundos

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "raffleId": "wnIlKQ9dH8aIBgDosI",
  "raffleCode": "796230",
  "message": "Rifa creada exitosamente"
}
```

**Errores:**
```json
// 400 - Datos faltantes
{
  "error": "Faltan datos requeridos: ticketPrice, initialPrize, maxParticipants, duration"
}

// 400 - Validación mínima
{
  "error": "El número mínimo de participantes es 2"
}
```

---

### 3. Verificar Código de Rifa
Verifica si un código de rifa es válido y si hay espacios disponibles.

**Endpoint:**
```
GET /raffles/verify/:raffleCode
```

**Ejemplo:**
```
GET /raffles/verify/796230
```

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "valid": true,
  "canJoin": true,
  "raffle": {
    "id": "wnIlKQ9dH8aIBgDosI",
    "raffleCode": "796230",
    "ticketPrice": 0.001,
    "initialPrize": 0.01,
    "maxParticipants": 4,
    "currentParticipants": 2,
    "spotsAvailable": 2,
    "duration": 3600,
    "status": "active",
    "createdAt": "2025-12-11T10:00:00.000Z"
  }
}
```

**Errores:**
```json
// 404 - Código no encontrado
{
  "success": false,
  "error": "Código de rifa no encontrado"
}
```

---

### 4. Unirse a Rifa
Permite a un usuario unirse a una rifa usando su wallet address.

**Endpoint:**
```
POST /raffles/join
```

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "raffleCode": "796230",
  "walletAddress": "0x1234567890abcdef1234567890abcdef12345678"
}
```

**Parámetros:**
- `raffleCode` (string, requerido): Código de 6 dígitos de la rifa
- `walletAddress` (string, requerido): Dirección de la wallet del participante

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "participantCode": "A3F9K2",
  "raffleId": "wnIlKQ9dH8aIBgDosI",
  "currentParticipants": 3,
  "maxParticipants": 4,
  "ticketPrice": 0.001,
  "message": "Te has unido a la rifa exitosamente"
}
```

**Errores:**
```json
// 400 - Datos faltantes
{
  "error": "Faltan datos requeridos: raffleCode, walletAddress"
}

// 404 - Código inválido
{
  "error": "Código de rifa inválido o rifa no activa"
}

// 400 - Rifa llena
{
  "error": "La rifa está llena"
}

// 400 - Wallet duplicada
{
  "error": "Esta wallet ya está participando en esta rifa"
}
```

---

### 5. Obtener Tiempo Restante
Calcula el tiempo restante de una rifa en horas, minutos y segundos.

**Endpoint:**
```
GET /raffles/time/:raffleCode
```

**Ejemplo:**
```
GET /raffles/time/796230
```

**Respuesta exitosa (200) - Rifa activa:**
```json
{
  "success": true,
  "raffleCode": "796230",
  "status": "active",
  "timeRemaining": {
    "hours": 0,
    "minutes": 45,
    "seconds": 23,
    "totalSeconds": 2723
  },
  "startTime": "2025-12-11T10:00:00.000Z",
  "endTime": "2025-12-11T11:00:00.000Z",
  "currentParticipants": 3,
  "maxParticipants": 4
}
```

**Respuesta (200) - Rifa finalizada:**
```json
{
  "success": true,
  "raffleCode": "796230",
  "status": "finished",
  "timeRemaining": {
    "hours": 0,
    "minutes": 0,
    "seconds": 0,
    "totalSeconds": 0
  },
  "message": "La rifa ha finalizado"
}
```

**Errores:**
```json
// 404 - Código no encontrado
{
  "error": "Código de rifa no encontrado"
}
```

---

### 6. Obtener Información de Rifa por ID
Obtiene los detalles de una rifa específica usando su ID.

**Endpoint:**
```
GET /raffles/:raffleId
```

**Ejemplo:**
```
GET /raffles/wnIlKQ9dH8aIBgDosI
```

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "raffle": {
    "id": "wnIlKQ9dH8aIBgDosI",
    "name": "Rifa de Navidad",
    "prize": "1000 USDC",
    "maxParticipants": 4,
    "participants": 3,
    "status": "active",
    "createdAt": "2025-12-11T10:00:00.000Z"
  }
}
```

**Errores:**
```json
// 404 - Rifa no encontrada
{
  "error": "Rifa no encontrada"
}
```

---

## 🔧 Configuración Local

1. **Instalar Firebase CLI:**
   ```bash
   npm install -g firebase-tools
   ```

2. **Iniciar sesión:**
   ```bash
   firebase login
   ```

3. **Probar localmente:**
   ```bash
   npm run serve
   ```

4. **Desplegar:**
   ```bash
   npm run deploy
   ```

---

## 🌍 CORS

Orígenes permitidos:
- `http://localhost:3000`
- `http://localhost:3001`
- `https://zk-blind-roulette.vercel.app`
- Cualquier subdominio `*.vercel.app`

---

## 📊 Estructura de Datos en Firestore

### Colección: `raffles`

```javascript
{
  raffleCode: "796230",              // Código único de 6 dígitos
  ticketPrice: 0.001,                // Precio del ticket
  initialPrize: 0.01,                // Premio inicial
  maxParticipants: 4,                // Máximo de participantes
  duration: 3600,                    // Duración en segundos
  participants: 3,                   // Contador actual
  status: "active",                  // Estado: active | finished
  createdAt: Timestamp,              // Fecha de creación
  endTime: Timestamp,                // Fecha de finalización
  participantsList: {
    "A3F9K2": {
      walletAddress: "0x1234...",
      joinedAt: Timestamp
    },
    "B7H2M8": {
      walletAddress: "0x5678...",
      joinedAt: Timestamp
    }
  }
}
```

---

## 🧪 Ejemplos de Uso

### JavaScript/TypeScript (Frontend)

```javascript
const API_URL = "https://us-central1-raffero-58001.cloudfunctions.net/api";

// Crear rifa
async function createRaffle() {
  const response = await fetch(`${API_URL}/raffles/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ticketPrice: 0.001,
      initialPrize: 0.01,
      maxParticipants: 4,
      duration: 3600
    })
  });
  
  const data = await response.json();
  console.log('Código de rifa:', data.raffleCode);
  return data;
}

// Verificar código
async function verifyRaffle(raffleCode) {
  const response = await fetch(`${API_URL}/raffles/verify/${raffleCode}`);
  const data = await response.json();
  return data;
}

// Unirse a rifa
async function joinRaffle(raffleCode, walletAddress) {
  const response = await fetch(`${API_URL}/raffles/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raffleCode,
      walletAddress
    })
  });
  
  const data = await response.json();
  return data;
}

// Obtener tiempo restante
async function getRaffleTime(raffleCode) {
  const response = await fetch(`${API_URL}/raffles/time/${raffleCode}`);
  const data = await response.json();
  
  console.log(`Tiempo restante: ${data.timeRemaining.hours}h ${data.timeRemaining.minutes}m ${data.timeRemaining.seconds}s`);
  return data;
}
```

### cURL

```bash
# Crear rifa
curl -X POST https://us-central1-raffero-58001.cloudfunctions.net/api/raffles/create \
  -H "Content-Type: application/json" \
  -d '{
    "ticketPrice": 0.001,
    "initialPrize": 0.01,
    "maxParticipants": 4,
    "duration": 3600
  }'

# Verificar código
curl https://us-central1-raffero-58001.cloudfunctions.net/api/raffles/verify/796230

# Unirse a rifa
curl -X POST https://us-central1-raffero-58001.cloudfunctions.net/api/raffles/join \
  -H "Content-Type: application/json" \
  -d '{
    "raffleCode": "796230",
    "walletAddress": "0x1234567890abcdef1234567890abcdef12345678"
  }'

# Obtener tiempo restante
curl https://us-central1-raffero-58001.cloudfunctions.net/api/raffles/time/796230
```

---

## 📝 Notas

- Los códigos de rifa son numéricos de 6 dígitos (ej: 796230)
- Los códigos de participante son alfanuméricos de 6 caracteres (ej: A3F9K2)
- El contador de participantes se incrementa automáticamente
- Las wallets se almacenan en minúsculas para evitar duplicados
- No se permiten participantes duplicados por wallet address
- Mínimo 2 participantes por rifa
