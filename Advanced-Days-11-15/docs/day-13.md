# Day 13 - Docker and GitHub Actions

Set TICKET_ACCOUNTS to a JSON object mapping names to distinct access tokens of at least 16 characters. Run docker compose up --build and visit http://127.0.0.1:3000. The named volume preserves tickets. Use docker compose logs support for troubleshooting.

The GitHub Actions workflow runs code checks and tests, builds the Docker image and checks the running Compose service. The container runs as user node, and the workflow only receives read access to repository contents.

For staging, publish the verified image to the approved registry and deploy by digest after an environment approval. Use a secret manager to inject access tokens and TLS at the reverse proxy. Keep dependencies versioned and revalidate base-image updates through CI before promotion. Store the previous image digest for rollback.
