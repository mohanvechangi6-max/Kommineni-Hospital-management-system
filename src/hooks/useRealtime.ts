import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { io } from 'socket.io-client';
import { useToast } from '../components/Toast';
import { useAuth } from './useAuth';

const socket = io({ autoConnect: false });

const APPOINTMENT_KEYS = [['my-appointments'], ['admin', 'appointments'], ['doctor', 'appointments']];
const SLOT_KEYS = [['slots'], ['calendar']];

/** Keeps open screens up to date. Messages carry ids only; the data itself is refetched. */
export function useRealtime() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const toast = useToast();
  const { user, isLoading } = useAuth();
  const userId = user?.id ?? null;
  const connectedAs = useRef<string | null>(null);

  useEffect(() => {
    const refresh = (keys: string[][]) => keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
    let retry: ReturnType<typeof setTimeout>;
    let hasConnected = false;

    const onConnect = () => {
      // After a dropped connection, catch up on anything missed.
      if (hasConnected) refresh([...APPOINTMENT_KEYS, ...SLOT_KEYS, ['notifications']]);
      hasConnected = true;
    };
    const onAppointment = () => refresh(APPOINTMENT_KEYS);
    const onSlots = () => refresh(SLOT_KEYS);
    const onNotification = ({ type }: { type: string }) => {
      refresh(type === 'document' ? [['notifications'], ['my-documents']] : [['notifications']]);
      toast(t(`notifications.types.${type}`), 'info');
    };
    const onDisconnect = (reason: string) => {
      // The server closes the connection when someone signs out or their role changes.
      if (reason !== 'io server disconnect') return;
      refresh([['auth', 'me']]);
      retry = setTimeout(() => socket.connect(), 2000);
    };

    socket.on('connect', onConnect);
    socket.on('appointment:changed', onAppointment);
    socket.on('slots:changed', onSlots);
    socket.on('notification', onNotification);
    socket.on('disconnect', onDisconnect);
    return () => {
      clearTimeout(retry);
      socket.off('connect', onConnect);
      socket.off('appointment:changed', onAppointment);
      socket.off('slots:changed', onSlots);
      socket.off('notification', onNotification);
      socket.off('disconnect', onDisconnect);
    };
  }, [queryClient, t, toast]);

  useEffect(() => {
    if (isLoading) return;
    // The server identifies the person when connecting, so a new sign-in needs a new connection.
    if (connectedAs.current !== userId) socket.disconnect();
    connectedAs.current = userId;
    if (userId) socket.connect();
  }, [userId, isLoading]);
}

/** Reports slot changes for one doctor while a time is being chosen. */
export function useWatchSlots(doctorId: string) {
  useEffect(() => {
    const watch = () => socket.emit('slots:watch', doctorId);
    socket.on('connect', watch);
    if (socket.connected) watch();
    else socket.connect();
    return () => {
      socket.off('connect', watch);
      if (socket.connected) socket.emit('slots:watch', null);
    };
  }, [doctorId]);
}

/** Refreshes the public OPD queue whenever the hospital desk or a doctor changes it. */
export function useWatchQueue() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ['queue'] });
    const watch = () => {
      socket.emit('queue:watch');
      refresh();
    };
    socket.on('connect', watch);
    socket.on('queue:changed', refresh);
    if (socket.connected) watch();
    else socket.connect();
    return () => {
      socket.off('connect', watch);
      socket.off('queue:changed', refresh);
    };
  }, [queryClient]);
}
