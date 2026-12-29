import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { roleManagesHospitalWide, PERMISSIONS } from './config/permissions.ts';
import { tokenFromCookieHeader } from './middleware/auth.ts';
import { isAllowedOrigin } from './middleware/sameOrigin.ts';
import { getSessionUser } from './services/authService.ts';

const DESK_ROOM = 'desk';
const QUEUE_ROOM = 'queue';
let io: Server | null = null;

/**
 * Messages carry ids only, never patient details: clients refetch through the API, which checks
 * access again.
 */
export function startRealtime(server: HttpServer) {
  io = new Server(server, {
    serveClient: false,
    maxHttpBufferSize: 10_000,
    allowRequest: (req, callback) => callback(null, isAllowedOrigin(req.headers.origin, req.headers.host)),
  });

  io.use(async (socket, next) => {
    try {
      // Visitors may connect too; they can only watch slot availability.
      socket.data.user = await getSessionUser(tokenFromCookieHeader(socket.request.headers.cookie));
      next();
    } catch (err) {
      next(err as Error);
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    if (user) {
      void socket.join(`user:${user.id}`);
      if (roleManagesHospitalWide(user.role, PERMISSIONS.APPOINTMENTS_MANAGE)) void socket.join(DESK_ROOM);
    }
    // Public queue screens. The message is empty: watchers refetch the anonymous counts.
    socket.on('queue:watch', () => void socket.join(QUEUE_ROOM));
    socket.on('slots:watch', (doctorId: unknown) => {
      for (const room of socket.rooms) if (room.startsWith('slots:')) void socket.leave(room);
      if (typeof doctorId === 'string' && /^[a-f\d]{24}$/i.test(doctorId)) void socket.join(`slots:${doctorId}`);
    });
  });
  return io;
}

export function emitSlotsChanged(doctorId: string) {
  io?.to(`slots:${doctorId}`).emit('slots:changed', { doctorId });
  // Bookings, check-ins, leave and new hours all pass through here.
  io?.to(QUEUE_ROOM).emit('queue:changed');
}

export function emitAppointmentChanged(id: string, userIds: string[]) {
  io?.to([DESK_ROOM, ...userIds.map((u) => `user:${u}`)]).emit('appointment:changed', { id });
}

export function emitNotification(userIds: string[], type: string) {
  if (userIds.length) io?.to(userIds.map((u) => `user:${u}`)).emit('notification', { type });
}

/** Forces a fresh access check, e.g. after sign-out or a role change. */
export function disconnectUser(userId: string) {
  io?.in(`user:${userId}`).disconnectSockets(true);
}
