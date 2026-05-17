import client from './client';

export const getCurrentTournament = () =>
  client.get('/tournament/current');
