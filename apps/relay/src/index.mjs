import { createRelayServer } from './server.mjs';

const { server, configured } = createRelayServer();
let stopping = false;

server.on('error', () => {
  console.error('Relay listener failed; no quote data was logged.');
  process.exitCode = 1;
});

server.listen(Number(process.env.RELAY_PORT || 8765), '127.0.0.1', () => {
  console.log(`Local quote relay listening on 127.0.0.1:${server.address().port}; configuration ${configured ? 'present' : 'incomplete'}.`);
});

function stop() {
  if (stopping) return;
  stopping = true;
  server.close(() => process.exit());
  const timeout = setTimeout(() => process.exit(1), 10_000);
  timeout.unref();
}

process.on('SIGTERM', stop);
process.on('SIGINT', stop);
