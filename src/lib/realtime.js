export function getIO() {
  return globalThis.__rydoraIO || null;
}

function emit(room, event, payload) {
  const io = getIO();
  if (io) io.to(room).emit(event, payload);
}

export function emitToUser(userId, event, payload) {
  if (userId) emit(`user:${userId}`, event, payload);
}

export function emitToDriver(driverId, event, payload) {
  if (driverId) emit(`driver:${driverId}`, event, payload);
}

export function emitToAdmin(adminId, event, payload) {
  if (adminId) emit(`admin:${adminId}`, event, payload);
}

export function emitToAdmins(event, payload) {
  emit("admins", event, payload);
}

export function emitToRide(rideId, event, payload) {
  if (rideId) emit(`ride:${rideId}`, event, payload);
}

export function emitToDrivers(event, payload) {
  emit("drivers", event, payload);
}
