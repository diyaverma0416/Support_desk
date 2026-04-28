import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import ticketService from './ticketService'
import { extractErrorMessage } from '../../utils'

const initialState = {
  tickets: [],
  ticket: null,
  pagination: null,
}

export const createTicket = createAsyncThunk(
  'tickets/create',
  async (ticketData, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await ticketService.createTicket(ticketData, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

export const getTickets = createAsyncThunk(
  'tickets/getAll',
  async (params = {}, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await ticketService.getTickets(params, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

export const getTicket = createAsyncThunk(
  'tickets/get',
  async (ticketId, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await ticketService.getTicket(ticketId, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

export const updateTicket = createAsyncThunk(
  'tickets/update',
  async ({ ticketId, ticketData }, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await ticketService.updateTicket(ticketId, ticketData, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

export const assignTicket = createAsyncThunk(
  'tickets/assign',
  async ({ ticketId, assignedTo, status }, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await ticketService.assignTicket(ticketId, assignedTo, status, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

export const escalateTicket = createAsyncThunk(
  'tickets/escalate',
  async ({ ticketId, reason }, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await ticketService.escalateTicket(ticketId, reason, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

export const rateTicket = createAsyncThunk(
  'tickets/rate',
  async ({ ticketId, rating }, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await ticketService.rateTicket(ticketId, rating, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

const mergeUpdatedTicket = (state, updatedTicket) => {
  state.ticket = updatedTicket
  state.tickets = state.tickets.map((ticket) =>
    ticket._id === updatedTicket._id ? updatedTicket : ticket
  )
}

export const ticketSlice = createSlice({
  name: 'ticket',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getTickets.pending, (state) => {
        state.ticket = null
      })
      .addCase(getTickets.fulfilled, (state, action) => {
        state.tickets = action.payload.tickets
        state.pagination = action.payload.pagination
      })
      .addCase(getTicket.fulfilled, (state, action) => {
        state.ticket = action.payload
      })
      .addCase(createTicket.fulfilled, (state, action) => {
        state.ticket = action.payload
        state.tickets = [action.payload, ...state.tickets]
      })
      .addCase(updateTicket.fulfilled, (state, action) => {
        mergeUpdatedTicket(state, action.payload)
      })
      .addCase(assignTicket.fulfilled, (state, action) => {
        mergeUpdatedTicket(state, action.payload)
      })
      .addCase(escalateTicket.fulfilled, (state, action) => {
        mergeUpdatedTicket(state, action.payload)
      })
      .addCase(rateTicket.fulfilled, (state, action) => {
        mergeUpdatedTicket(state, action.payload)
      })
  },
})

export default ticketSlice.reducer
