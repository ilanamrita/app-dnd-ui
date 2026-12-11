import { createServer } from 'node:http'
import { MongoClient } from 'mongodb'
import { createAuth } from './auth.mjs'
import { createRegistrationMailer } from './mailer.mjs'

try {
  process.loadEnvFile('.env.server')
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017'
const port = Number(process.env.API_PORT || 3001)
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 2500 })

const handleAuth = createAuth(client.db('dnd').collection('login'), createRegistrationMailer(process.env))

function send(response, code, body) {
  response.writeHead(code).end(JSON.stringify(body))
}

const server = createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json')
  response.setHeader('Cache-Control', 'no-store')

  if (request.url !== '/api/health') {
    await handleAuth(request, response, send)
    return
  }
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' }).end(JSON.stringify({ status: 'method_not_allowed' }))
    return
  }

  try {
    await client.db('admin').command({ ping: 1 })
    response.writeHead(200).end(JSON.stringify({ status: 'ok', mongodb: 'connected' }))
  } catch {
    response.writeHead(503).end(JSON.stringify({ status: 'unavailable', mongodb: 'disconnected' }))
  }
})

server.listen(port, '127.0.0.1', () => {
  console.log(`API listening on http://127.0.0.1:${port}`)
})

function shutdown() {
  server.close(() => { void client.close() })
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
