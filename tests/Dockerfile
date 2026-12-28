FROM cypress/base:26.15.1

RUN corepack enable && adduser --disabled-password --gecos '' jahians

USER jahians
WORKDIR /home/jahians
ENV CI=true COREPACK_ENABLE_DOWNLOAD_PROMPT=0

COPY --chown=jahians:jahians package.json yarn.lock .yarnrc.yml ./
RUN yarn install --immutable && yarn cypress install

COPY --chown=jahians:jahians . .
RUN mkdir -p results

CMD ["./env.run.sh"]
