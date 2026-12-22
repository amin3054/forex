# Forex Intelligence Cockpit local quote relay

The Node 22 ESM relay is a read-only localhost quote forwarder. It uses Node built-ins only, binds to `127.0.0.1`, and remains fail-closed until separate local EA and upstream Worker credentials plus an exact HTTPS hostname/URL are configured. It has no live endpoint configured in this repository.

The request JSON contract, Windows setup, security boundaries, broker-specific symbol mapping, reconnect/error behavior and unverified steps are documented in [the Persian setup guide](./README.fa.md). Run offline tests from this directory with `node --test`. The MQL5 EA source is under `../mt5/Experts/`.
