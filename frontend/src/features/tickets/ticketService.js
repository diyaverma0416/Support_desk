import axios from 'axios'

const API_URL = '/api/tickets/'

const authConfig = (token) => ({
  headers: {
    Authorization: `Bearer ${token}`,
  },
})

const createTicket = async (ticketData, token) => {
  const response = await axios.post(API_URL, ticketData, authConfig(token))
  return response.data
}

const getTickets = async (params, token) => {
  const response = await axios.get(API_URL, {
    ...authConfig(token),
    params,
  })
  return response.data
}

const getTicket = async (ticketId, token) => {
  const response = await axios.get(API_URL + ticketId, authConfig(token))
  return response.data
}

const updateTicket = async (ticketId, ticketData, token) => {
  const response = await axios.put(API_URL + ticketId, ticketData, authConfig(token))
  return response.data
}

const assignTicket = async (ticketId, assignedTo, status, token) => {
  const response = await axios.put(
    API_URL + ticketId + '/assign',
    { assignedTo, status },
    authConfig(token)
  )
  return response.data
}

const escalateTicket = async (ticketId, reason, token) => {
  const response = await axios.put(
    API_URL + ticketId + '/escalate',
    { reason },
    authConfig(token)
  )
  return response.data
}

const rateTicket = async (ticketId, rating, token) => {
  const response = await axios.put(
    API_URL + ticketId + '/rate',
    { rating },
    authConfig(token)
  )
  return response.data
}

const ticketService = {
  createTicket,
  getTickets,
  getTicket,
  updateTicket,
  assignTicket,
  escalateTicket,
  rateTicket,
}

export default ticketService
