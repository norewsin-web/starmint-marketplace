FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DB_PATH=/data/starmint.sqlite
RUN mkdir /data && chown node:node /data && chmod 700 /data
COPY server.mjs package.json LICENSE ./
COPY lib ./lib
COPY public ./public
COPY licenses ./licenses
USER node
EXPOSE 3000
HEALTHCHECK --interval=20s --timeout=5s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>r.json()).then(x=>process.exit(x.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.mjs"]
