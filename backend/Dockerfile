FROM node:18

WORKDIR /app

COPY package*.json ./
RUN npm install --include=dev && npm install -g nodemon


COPY . .

EXPOSE 3000
