import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AppShell from '../components/AppShell'
import Spinner from '../components/Spinner'
import {
  assignTicket,
  escalateTicket,
  getTickets,
  updateTicket,
} from '../features/tickets/ticketSlice'

function Tickets() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { tickets, pagination } = useSelector((state) => state.tickets)
  const [staffList, setStaffList] = useState([])
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    category: '',
    page: 1,
  })
  const [assignmentDrafts, setAssignmentDrafts] = useState({})

  useEffect(() => {
    dispatch(getTickets(filters))
  }, [dispatch, filters])

  useEffect(() => {
    if (user.role !== 'admin') {
      return
    }

    axios
      .get('/api/users', {
        headers: { Authorization: `Bearer ${user.token}` },
      })
      .then((response) => {
        setStaffList(response.data.filter((entry) => entry.role === 'it_staff'))
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    if (!tickets.length || user.role !== 'admin') {
      return
    }

    setAssignmentDrafts((current) => {
      const next = { ...current }
      tickets.forEach((ticket) => {
        if (!next[ticket._id]) {
          next[ticket._id] = {
            assignedTo: ticket.assignedTo?._id || '',
            status: ticket.status === 'escalated' ? 'escalated' : 'in-progress',
          }
        }
      })
      return next
    })
  }, [tickets, user.role])

  const onFilterChange = (event) => {
    setFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value,
      page: 1,
    }))
  }

  const onStart = (ticketId) => {
    dispatch(updateTicket({ ticketId, ticketData: { status: 'in-progress' } }))
      .unwrap()
      .then(() => toast.success('Ticket moved to in-progress'))
      .catch(toast.error)
  }

  const onResolve = (ticketId) => {
    dispatch(updateTicket({ ticketId, ticketData: { status: 'resolved' } }))
      .unwrap()
      .then(() => toast.success('Ticket resolved'))
      .catch(toast.error)
  }

  const onClose = (ticketId) => {
    dispatch(updateTicket({ ticketId, ticketData: { status: 'closed' } }))
      .unwrap()
      .then(() => toast.success('Ticket closed'))
      .catch(toast.error)
  }

  const onEscalate = (ticketId) => {
    dispatch(escalateTicket({ ticketId, reason: 'Escalated from staff workflow' }))
      .unwrap()
      .then(() => toast.success('Ticket escalated'))
      .catch(toast.error)
  }

  const updateAssignmentDraft = (ticketId, field, value) => {
    setAssignmentDrafts((current) => ({
      ...current,
      [ticketId]: {
        ...(current[ticketId] || {}),
        [field]: value,
      },
    }))
  }

  const onAssignSubmit = (ticketId) => {
    const draft = assignmentDrafts[ticketId]

    if (!draft?.assignedTo) {
      toast.error('Select an IT staff member first')
      return
    }

    dispatch(
      assignTicket({
        ticketId,
        assignedTo: draft.assignedTo,
        status: draft.status || 'in-progress',
      })
    )
      .unwrap()
      .then(() =>
        toast.success(
          draft.status === 'escalated' ? 'Ticket escalated to selected staff' : 'Ticket reassigned'
        )
      )
      .catch(toast.error)
  }

  const tableSubtitle = useMemo(() => {
    if (user.role === 'it_staff') {
      return 'All assigned, escalated, and reassigned tickets stay visible here across every status.'
    }

    return 'Filter the queue, manage workflow, and keep support moving.'
  }, [user.role])

  if (!tickets) {
    return (
      <AppShell title='Tickets' subtitle='Track, search, and act on ticket workflow.'>
        <Spinner />
      </AppShell>
    )
  }

  return (
    <AppShell
      title='Tickets'
      subtitle={tableSubtitle}
      actions={
        user.role === 'employee' ? <Link to='/new-ticket' className='btn'>Create Ticket</Link> : null
      }
    >
      <section className='filters-panel'>
        <input
          name='search'
          value={filters.search}
          onChange={onFilterChange}
          placeholder='Search title, description, or asset'
        />
        <select name='status' value={filters.status} onChange={onFilterChange}>
          <option value=''>All statuses</option>
          <option value='open'>Open</option>
          <option value='in-progress'>In Progress</option>
          <option value='resolved'>Resolved</option>
          <option value='closed'>Closed</option>
          <option value='escalated'>Escalated</option>
        </select>
        <select name='priority' value={filters.priority} onChange={onFilterChange}>
          <option value=''>All priorities</option>
          <option value='low'>Low</option>
          <option value='medium'>Medium</option>
          <option value='high'>High</option>
        </select>
        <select name='category' value={filters.category} onChange={onFilterChange}>
          <option value=''>All categories</option>
          <option value='Laptop'>Laptop</option>
          <option value='ERP'>ERP</option>
          <option value='Software'>Software</option>
          <option value='Network'>Network</option>
        </select>
      </section>

      <section className='table-panel'>
        <div className='table-head ticket-table wide'>
          <span>Title</span>
          <span>Priority</span>
          <span>Status</span>
          <span>Asset</span>
          <span>Assigned</span>
          <span>Escalation</span>
          <span>Actions</span>
        </div>
        {tickets.map((ticket) => (
          <div key={ticket._id} className='table-row ticket-table wide'>
            <span>
              <strong>{ticket.title}</strong>
              <small>{ticket.category}</small>
            </span>
            <span className='priority-text'>{ticket.priority}</span>
            <span className={`status status-${ticket.status}`}>{ticket.status}</span>
            <span>{ticket.asset?.assetId || ticket.assetId || 'None'}</span>
            <span>{ticket.assignedTo?.name || 'Unassigned'}</span>
            <span>{ticket.escalatedTo?.name || '—'}</span>
            <span className='row-actions'>
              <Link className='btn btn-sm btn-reverse' to={`/ticket/${ticket._id}`}>
                View
              </Link>
              {user.role === 'it_staff' && ticket.status === 'open' && (
                <button className='btn btn-sm' onClick={() => onStart(ticket._id)}>
                  Start
                </button>
              )}
              {user.role === 'it_staff' && ['in-progress', 'escalated'].includes(ticket.status) && (
                <button className='btn btn-sm' onClick={() => onResolve(ticket._id)}>
                  Resolve
                </button>
              )}
              {user.role === 'it_staff' && !['resolved', 'closed', 'escalated'].includes(ticket.status) && (
                <button className='btn btn-sm btn-reverse' onClick={() => onEscalate(ticket._id)}>
                  Escalate
                </button>
              )}
              {user.role === 'admin' && ticket.status === 'resolved' && (
                <button className='btn btn-sm' onClick={() => onClose(ticket._id)}>
                  Close
                </button>
              )}
              {user.role === 'admin' && (
                <div className='assignment-inline'>
                  <select
                    className='mini-select'
                    value={assignmentDrafts[ticket._id]?.assignedTo || ''}
                    onChange={(event) =>
                      updateAssignmentDraft(ticket._id, 'assignedTo', event.target.value)
                    }
                  >
                    <option value=''>Select Staff</option>
                    {staffList.map((staff) => (
                      <option key={staff._id} value={staff._id}>
                        {staff.name}
                      </option>
                    ))}
                  </select>
                  <select
                    className='mini-select'
                    value={assignmentDrafts[ticket._id]?.status || 'in-progress'}
                    onChange={(event) =>
                      updateAssignmentDraft(ticket._id, 'status', event.target.value)
                    }
                  >
                    <option value='in-progress'>Reassign</option>
                    <option value='escalated'>Escalate</option>
                  </select>
                  <button className='btn btn-sm' onClick={() => onAssignSubmit(ticket._id)}>
                    Submit
                  </button>
                </div>
              )}
            </span>
          </div>
        ))}
      </section>

      {pagination && pagination.pages > 1 && (
        <section className='pagination-bar'>
          {Array.from({ length: pagination.pages }).map((_, index) => (
            <button
              key={`page-${index + 1}`}
              className={filters.page === index + 1 ? 'btn btn-sm' : 'btn btn-reverse btn-sm'}
              onClick={() =>
                setFilters((current) => ({ ...current, page: index + 1 }))
              }
            >
              {index + 1}
            </button>
          ))}
        </section>
      )}
    </AppShell>
  )
}

export default Tickets
