FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node package.json server.js tickets.js ./
COPY --chown=node:node public ./public
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV HOST=0.0.0.0 PORT=3000 DATABASE_PATH=/app/data/tickets.sqlite
EXPOSE 3000
CMD ["node", "server.js"]
